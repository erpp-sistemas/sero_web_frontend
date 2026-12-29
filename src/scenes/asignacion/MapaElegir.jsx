// S15-d: elegir cuentas en el mapa. De lejos, un círculo por colonia (se toca y entra completa); de cerca, solo las cuentas del pedazo que se ve,
// juntas por zona si son muchas. "Dibujar un área" se hace rodeando con el mouse o el dedo. Mismo cuidado con WebGL que los demás mapas.
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import GestureOutlinedIcon from '@mui/icons-material/GestureOutlined'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { mapaRequest } from '../../api/asignacionBeta'
import { AvisoMapa } from '../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../components/mapa/controles'
import { MAPBOX_TOKEN } from '../../config/mapbox'
import { colores, esquinas, letra } from '../../tema/nombres'
import useColores from '../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../utils/mapaSeguro'
import { ORDEN_SEMAFORO, SEMAFORO, colorDominante, numero, plural } from '../tableros/gerente/comun'
import { Punto } from '../tableros/gerente/piezas'
import { cuentaTomada } from './grupo'

const ALTO = { xs: 380, md: 520 }
const ACERCAMIENTO = 13.5 // desde aquí se ven cuentas en lugar de colonias
const PASO_TRAZO = 4 // pixeles entre dos puntos del área
const camaras = new Map() // dónde estaba el mapa, para volver igual

const punto = (lon, lat, properties) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties })
const coleccion = (features) => ({ type: 'FeatureCollection', features })
const VACIO = coleccion([])
const cerrar = (a) => [...a, a[0]]

const frase = (c) => ORDEN_SEMAFORO.filter((k) => c[k]).map((k) => `${numero(c[k])} ${SEMAFORO[k].frase}`).join(', ')
const deColonias = (colonias, elegidas) => {
	const lista = colonias.filter((c) => c.lat && c.lon)
	const mayor = Math.max(1, ...lista.map((c) => c.cuentas))
	return coleccion(lista.map((c) => punto(c.lon, c.lat, { colonia: c.colonia, titulo: `${c.colonia}, ${plural(c.cuentas, 'cuenta', 'cuentas')}`, texto: `${frase(c)}.${c.con_gestor ? ` ${plural(c.con_gestor, 'ya tiene', 'ya tienen')} gestor.` : ''}`, radio: 5 + 25 * Math.sqrt(c.cuentas / mayor), relleno: SEMAFORO[colorDominante(c)].hex, elegida: elegidas.includes(c.colonia) ? 1 : 0 })))
}
const deCuentas = (d, seleccion) => {
	if (!d) return VACIO
	if (d.agrupado) {
		return coleccion(d.grupos.map(([lat, lon, ...n]) => {
			const c = Object.fromEntries(ORDEN_SEMAFORO.map((k, i) => [k, n[i]]))
			const total = n.reduce((s, x) => s + x, 0)
			const k = colorDominante(c)
			return punto(lon, lat, { titulo: plural(total, 'cuenta', 'cuentas'), texto: `${frase(c)}. Acércate para verlas una por una.`, n: total, radio: total === 1 ? 6 : 9 + 11 * Math.min(1, Math.sqrt(total / 150)), relleno: SEMAFORO[k].hex, tinta: SEMAFORO[k].tinta, tomada: 0, palida: 0 })
		}))
	}
	return coleccion(d.puntos.map(([lat, lon, i, cuenta, gestor, sinAdeudo, k]) => {
		const p = { cuenta, colonia: d.colonias[k], lat, lon, color: ORDEN_SEMAFORO[i], con_gestor: Boolean(gestor), sin_adeudo: Boolean(sinAdeudo) }
		const tomada = cuentaTomada(p, seleccion)
		return punto(lon, lat, { ...p, titulo: cuenta, texto: `${SEMAFORO[p.color].texto}.${p.con_gestor ? ' Ya tiene gestor.' : ''}${p.sin_adeudo ? ' No tiene adeudo del mes: no se puede asignar.' : ''}`, n: 1, radio: tomada ? 7 : 6, relleno: SEMAFORO[p.color].hex, tinta: SEMAFORO[p.color].tinta, tomada: tomada ? 1 : 0, palida: !tomada && (p.con_gestor || p.sin_adeudo) ? 1 : 0 })
	}))
}
const deAreas = (areas) => coleccion(areas.map((a, i) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [cerrar(a)] }, properties: { nombre: `Área ${i + 1}` } })))
const encuadrar = (mapa, colonias) => {
	// Del 2 % al 98 %: una colonia con posición mal capturada no debe alejar el mapa.
	const lista = colonias.filter((c) => c.lat && c.lon)
	if (!lista.length) return
	const q = (k, p) => { const l = lista.map((c) => c[k]).sort((a, b) => a - b); return l[Math.min(l.length - 1, Math.floor(l.length * p))] }
	mapa.fitBounds([[q('lon', 0.02), q('lat', 0.02)], [q('lon', 0.98), q('lat', 0.98)]], { padding: 30, maxZoom: ACERCAMIENTO - 0.5, duration: 0 })
}

const MapaElegir = ({ ctx, dias, colonias, seleccion, onColonia, onCuenta, onArea }) => {
	const c = useColores()
	const clave = `${ctx.idPlaza}|${ctx.idServicio}`
	const caja = useRef(null)
	const mapa = useRef(null)
	const [listo, setListo] = useState(false)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	const [vista, setVista] = useState(null) // { cerca, d, error, cargando }: lo que mandó el servidor de este pedazo
	const [dibujando, setDibujando] = useState(false)
	const [aviso, setAviso] = useState('')
	const trazo = useRef([])
	const linea = useRef(null)
	const { grupo } = seleccion
	const datosColonias = useMemo(() => deColonias(colonias, grupo.colonias), [colonias, grupo.colonias])
	const datosCuentas = useMemo(() => deCuentas(vista?.d, seleccion), [vista, seleccion])
	const datosAreas = useMemo(() => deAreas(grupo.areas), [grupo.areas])
	const ahora = useRef({})
	ahora.current = { onColonia, onCuenta, dibujando, datosColonias, datosCuentas, datosAreas }

	useEffect(() => {
		if (!MAPBOX_TOKEN || !caja.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const antes = camaras.get(clave)
		const m = crearMapa({ container: caja.current, style: c.mapa, center: antes?.center ?? [-101.19, 19.7], zoom: antes?.zoom ?? 11, cooperativeGestures: true, locale: TEXTOS_MAPA }, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		const globo = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 8 })
		let pedido = null
		let espera = null
		let ultimo = null // lo ya pedido: si el mapa se mueve dentro de eso, no se vuelve a pedir
		const traer = () => {
			const zoom = m.getZoom()
			camaras.set(clave, { center: m.getCenter(), zoom })
			if (zoom < ACERCAMIENTO) { pedido?.abort(); setVista((v) => (v?.cerca ? { cerca: false, d: v.d } : v ?? { cerca: false })); return }
			const b = m.getBounds()
			const v = { oeste: b.getWest(), este: b.getEast(), sur: b.getSouth(), norte: b.getNorth() }
			if (ultimo && v.oeste >= ultimo.oeste && v.este <= ultimo.este && v.sur >= ultimo.sur && v.norte <= ultimo.norte && (!ultimo.agrupado || Math.abs(zoom - ultimo.zoom) < 0.5)) { setVista((x) => ({ ...x, cerca: true })); return }
			const [ax, ay] = [(v.este - v.oeste) * 0.2, (v.norte - v.sur) * 0.2] // un poco más de lo que se ve
			const pide = { oeste: v.oeste - ax, este: v.este + ax, sur: v.sur - ay, norte: v.norte + ay }
			pedido?.abort()
			pedido = new AbortController()
			const este = pedido
			setVista((x) => ({ ...x, cerca: true, cargando: true, error: false }))
			mapaRequest(ctx, dias, pide, este.signal)
				.then(({ data }) => { if (este.signal.aborted) return; ultimo = { ...pide, zoom, agrupado: data.agrupado }; setVista({ cerca: true, d: data }) })
				.catch(() => { if (!este.signal.aborted) setVista((x) => ({ ...x, cargando: false, error: true })) })
		}
		const alMover = () => { clearTimeout(espera); espera = setTimeout(traer, 200) }
		m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
		m.on('error', (e) => { if ([401, 403].includes(e?.error?.status)) setFalla('token') })
		m.on('load', () => {
			m.addSource('areas', { type: 'geojson', data: ahora.current.datosAreas })
			m.addSource('colonias', { type: 'geojson', data: ahora.current.datosColonias })
			m.addSource('cuentas', { type: 'geojson', data: ahora.current.datosCuentas })
			m.addLayer({ id: 'areas', type: 'fill', source: 'areas', paint: { 'fill-color': c.accion, 'fill-opacity': 0.14 } })
			m.addLayer({
				id: 'colonias', type: 'circle', source: 'colonias', maxzoom: ACERCAMIENTO, layout: { 'circle-sort-key': ['-', 0, ['get', 'radio']] },
				paint: { 'circle-radius': ['get', 'radio'], 'circle-color': ['get', 'relleno'], 'circle-opacity': 0.8, 'circle-stroke-color': ['case', ['==', ['get', 'elegida'], 1], c.accion, c.aroSemaforo], 'circle-stroke-width': ['case', ['==', ['get', 'elegida'], 1], 4, 1] },
			})
			m.addLayer({
				id: 'cuentas', type: 'circle', source: 'cuentas', minzoom: ACERCAMIENTO, layout: { 'circle-sort-key': ['get', 'tomada'] },
				paint: {
					'circle-radius': ['get', 'radio'], 'circle-color': ['get', 'relleno'], 'circle-opacity': ['case', ['==', ['get', 'palida'], 1], 0.35, 0.9],
					'circle-stroke-color': ['case', ['==', ['get', 'tomada'], 1], c.accion, c.aroSemaforo], 'circle-stroke-width': ['case', ['==', ['get', 'tomada'], 1], 3, 1], 'circle-stroke-opacity': ['case', ['==', ['get', 'palida'], 1], 0.4, 1],
				},
			})
			m.addLayer({ id: 'cuentas-n', type: 'symbol', source: 'cuentas', minzoom: ACERCAMIENTO, filter: ['>', ['get', 'n'], 1], layout: { 'text-field': ['to-string', ['get', 'n']], 'text-size': c.letra.nota, 'text-allow-overlap': true }, paint: { 'text-color': ['get', 'tinta'] } })
			m.addLayer({ id: 'areas-orilla', type: 'line', source: 'areas', paint: { 'line-color': c.accion, 'line-width': 3 } })
			for (const capa of ['colonias', 'cuentas']) {
				m.on('mousemove', capa, (e) => {
					const p = e.features?.[0]?.properties
					if (!p || ahora.current.dibujando) return
					m.getCanvas().style.cursor = 'pointer'
					const nodo = document.createElement('div')
					nodo.style.cssText = `font: ${c.letra.apoyo}px ${c.fuente}; color: ${c.tinta}`
					const nombre = document.createElement('strong')
					nombre.style.fontWeight = '500'
					nombre.textContent = p.titulo
					const detalle = document.createElement('div')
					detalle.style.color = c.texto2
					detalle.textContent = p.texto
					nodo.append(nombre, detalle)
					globo.setLngLat(e.features[0].geometry.coordinates).setDOMContent(nodo).addTo(m)
				})
				m.on('mouseleave', capa, () => { m.getCanvas().style.cursor = ''; globo.remove() })
			}
			m.on('click', 'colonias', (e) => { const p = e.features?.[0]?.properties; if (p) ahora.current.onColonia(p.colonia) })
			m.on('click', 'cuentas', (e) => {
				const f = e.features?.[0]
				if (!f) return
				if (f.properties.cuenta) ahora.current.onCuenta(f.properties)
				else m.easeTo({ center: f.geometry.coordinates, zoom: Math.min(m.getZoom() + 1.5, 18) })
			})
			m.on('moveend', alMover)
			if (!antes) encuadrar(m, colonias)
			traer()
			setListo(true)
		})
		return () => {
			clearTimeout(espera)
			pedido?.abort()
			setListo(false)
			setVista(null)
			quitarMapa(m)
			mapa.current = null
		}
	}, [intento, c, dias, clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { if (listo) mapa.current?.getSource('colonias')?.setData(datosColonias) }, [listo, datosColonias])
	useEffect(() => { if (listo) mapa.current?.getSource('cuentas')?.setData(datosCuentas) }, [listo, datosCuentas])
	useEffect(() => { if (listo) mapa.current?.getSource('areas')?.setData(datosAreas) }, [listo, datosAreas])
	useEffect(() => {
		if (!dibujando) return undefined
		const tecla = (e) => { if (e.key === 'Escape') setDibujando(false) }
		window.addEventListener('keydown', tecla)
		return () => window.removeEventListener('keydown', tecla)
	}, [dibujando])

	// El trazo se dibuja encima del mapa: así un dedo rodea sin mover el mapa.
	const lugar = (e) => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
	const pintar = () => linea.current?.setAttribute('points', trazo.current.map((p) => p.join(',')).join(' '))
	const empezar = (e) => { e.currentTarget.setPointerCapture(e.pointerId); trazo.current = [lugar(e)]; setAviso(''); pintar() }
	const seguir = (e) => {
		if (!trazo.current.length) return
		const p = lugar(e)
		const u = trazo.current.at(-1)
		if (Math.hypot(p[0] - u[0], p[1] - u[1]) < PASO_TRAZO) return
		trazo.current.push(p)
		pintar()
	}
	const soltar = () => {
		const t = trazo.current
		trazo.current = []
		pintar()
		if (!t.length) return
		const xs = t.map((p) => p[0]); const ys = t.map((p) => p[1])
		if (t.length < 5 || Math.max(...xs) - Math.min(...xs) < 12 || Math.max(...ys) - Math.min(...ys) < 12) { setAviso('El área quedó muy chica. Mantén presionado y rodea las cuentas sin soltar.'); return }
		const paso = Math.ceil(t.length / 900) // el servidor acepta hasta 1,000 puntos
		onArea(t.filter((_, i) => i % paso === 0).map((p) => { const l = mapa.current.unproject(p); return [Math.round(l.lng * 1e6) / 1e6, Math.round(l.lat * 1e6) / 1e6] }))
		setDibujando(false)
	}

	if (falla) {
		return falla === 'token' ? <AvisoMapa alto={ALTO.xs} titulo="Mapa no disponible" detalle="Puedes elegir las mismas cuentas en “Colonia”." />
			: <AvisoMapa alto={ALTO.xs} titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'} detalle={DETALLE_WEBGL} onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }} />
	}
	const cerca = Boolean(vista?.cerca)
	return (
		<Box data-ayuda="asignacion-mapa">
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 1, mb: 1.5 }}>
				<Button variant="outlined" startIcon={<GestureOutlinedIcon />} disabled={!listo} onClick={() => { setAviso(''); setDibujando((v) => !v) }} aria-pressed={dibujando}>{dibujando ? 'Cancelar el área' : grupo.areas.length ? 'Dibujar otra área' : 'Dibujar un área'}</Button>
				<Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.texto2, flex: '1 1 240px' }}>
					{dibujando ? 'Mantén presionado y rodea las cuentas. Al soltar, el área se cierra sola.' : cerca ? (vista.d?.agrupado ? 'Cada número dice cuántas cuentas hay juntas. Acércate para verlas una por una.' : 'Toca una cuenta para ponerla o quitarla.') : 'Toca una colonia para tomarla completa, o acércate para ver sus cuentas.'}
				</Typography>
			</Box>
			{aviso && <Alert severity="warning" sx={{ mb: 1.5 }}>{aviso}</Alert>}
			{vista?.error && <Alert severity="error" sx={{ mb: 1.5 }}>No se pudieron cargar las cuentas de esta parte del mapa. Muévelo un poco para volver a intentar.</Alert>}
			<Box sx={{ position: 'relative', height: ALTO, border: `1px solid ${dibujando ? colores.accion : colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden', ...controlesVisibles }}>
				<Box ref={caja} role="region" aria-label="Mapa para elegir cuentas. Las mismas cuentas se pueden elegir en Colonia." sx={{ position: 'absolute', inset: 0 }} />
				{vista?.cargando && <LinearProgress aria-label="Cargando las cuentas de esta parte" sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }} />}
				{dibujando && (
					<Box onPointerDown={empezar} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={() => { trazo.current = []; pintar() }} data-trazo="" sx={{ position: 'absolute', inset: 0, cursor: 'crosshair', touchAction: 'none', zIndex: 3 }}>
						<svg width="100%" height="100%" aria-hidden="true"><polyline ref={linea} style={{ fill: colores.accion, fillOpacity: 0.12, stroke: colores.accion, strokeWidth: 2 }} /></svg>
					</Box>
				)}
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mt: 1, fontSize: letra.nota, color: colores.texto2 }}>
				{ORDEN_SEMAFORO.map((k) => <Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><Punto color={k} /> {SEMAFORO[k].texto}</Box>)}
				<span>{cerca ? 'Con borde azul: se toma. Pálida: ya tiene gestor o no se puede asignar.' : 'Más grande, más cuentas. El color es el que más se repite en la colonia. Con borde azul: elegida.'}</span>
			</Box>
		</Box>
	)
}
MapaElegir.propTypes = { ctx: PropTypes.object.isRequired, dias: PropTypes.number.isRequired, colonias: PropTypes.array.isRequired, seleccion: PropTypes.object.isRequired, onColonia: PropTypes.func.isRequired, onCuenta: PropTypes.func.isRequired, onArea: PropTypes.func.isRequired }

export default MapaElegir

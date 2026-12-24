// S08: el mapa de UNA colonia, dentro de su panel. Se piden solo sus cuentas; si son muchas, el servidor las manda juntas por zona. Los puntos
// que se enciman se juntan aquí (clústeres): el número es cuántas cuentas y el color, el estado que más se repite.
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { tableroPuntosRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { AvisoMapa } from '../../../components/mapa/LimiteMapa'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores, esquinas, letra } from '../../../tema/nombres'
import useColores from '../../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../../utils/mapaSeguro'
import { ORDEN_SEMAFORO, SEMAFORO, numero, plural } from './comun'

const FUENTE = 'cuentas'
const ALTO = 280
const COLORES = ORDEN_SEMAFORO // mismo orden que el servidor
const TOTAL = ['+', ...COLORES.map((k) => ['get', k])]
const MAYOR = ['max', ...COLORES.map((k) => ['get', k])]
const RELLENO = ['case', ...COLORES.slice(0, -1).flatMap((k) => [['==', ['get', k], MAYOR], SEMAFORO[k].hex]), SEMAFORO[COLORES.at(-1)].hex]

// Número legible sobre cada color.
const NUMERO = ['case', ...COLORES.slice(0, -1).flatMap((k) => [['==', ['get', k], MAYOR], SEMAFORO[k].tinta]), SEMAFORO[COLORES.at(-1)].tinta]

const geojson = (d) => ({
	type: 'FeatureCollection',
	features: d.agrupado
		? d.grupos.map(([lat, lon, ...n]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { ...Object.fromEntries(COLORES.map((k, i) => [k, n[i]])), ...(n[COLORES.length] ? { cuenta: n[COLORES.length] } : {}) } }))
		: d.puntos.map(([lat, lon, c, cuenta]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { ...Object.fromEntries(COLORES.map((k, i) => [k, i === c ? 1 : 0])), cuenta } })),
})
// Se encuadra lo que está junto: un punto mal capturado (a veces en otro estado) no debe alejar el mapa. Lejos = más de 4 veces la distancia al
// centro que tiene el 80 % de las cuentas. Regresa los límites y cuántas cuentas quedan fuera.
const juntas = (datos) => {
	const p = datos.features.map((f) => ({ x: f.geometry.coordinates[0], y: f.geometry.coordinates[1], n: COLORES.reduce((s, k) => s + f.properties[k], 0) }))
	if (!p.length) return { limites: null, lejos: 0 }
	const medio = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]
	const cx = medio(p.map((q) => q.x)); const cy = medio(p.map((q) => q.y))
	p.forEach((q) => { q.d = Math.hypot(q.x - cx, q.y - cy) })
	const tope = Math.max(0.004, 4 * p.map((q) => q.d).sort((a, b) => a - b)[Math.floor((p.length - 1) * 0.8)])
	const cerca = p.filter((q) => q.d <= tope)
	const xs = cerca.map((q) => q.x); const ys = cerca.map((q) => q.y)
	return { limites: [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], lejos: p.filter((q) => q.d > tope).reduce((s, q) => s + q.n, 0) }
}
const etiqueta = (p, c) => {
	const nodo = document.createElement('div')
	nodo.style.cssText = `font: ${c.letra.apoyo}px ${c.fuente}; color: ${c.tinta}`
	const titulo = document.createElement('strong')
	titulo.style.fontWeight = '500'
	const n = COLORES.reduce((s, k) => s + p[k], 0)
	titulo.textContent = p.cuenta ?? plural(n, 'cuenta', 'cuentas')
	const detalle = document.createElement('div')
	detalle.style.color = c.texto2
	detalle.textContent = p.cuenta ? SEMAFORO[COLORES.find((k) => p[k])]?.texto ?? '' : COLORES.filter((k) => p[k]).map((k) => `${numero(p[k])} ${SEMAFORO[k].frase}`).join(' · ')
	nodo.append(titulo, detalle)
	return nodo
}

const MapaPuntos = ({ ctx, filtro, clave }) => {
	const [estado, setEstado] = useState({}) // { clave, d } | { clave, error }
	const [pedido, setPedido] = useState(0)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	const contenedor = useRef(null)
	const camara = useRef(null) // S13-3: al cambiar de tema el mapa se vuelve a crear donde estaba
	const c = useColores()
	useEffect(() => {
		let vivo = true
		tableroPuntosRequest(ctx, filtro)
			.then(({ data }) => { if (vivo) setEstado({ clave, d: data }) })
			.catch((e) => { if (vivo) setEstado({ clave, error: mensajeDeError(e, 'No se pudo cargar el mapa de la colonia.') }) })
		return () => { vivo = false }
	}, [clave, pedido]) // eslint-disable-line react-hooks/exhaustive-deps
	const d = estado.clave === clave ? estado.d : null
	const error = estado.clave === clave ? estado.error : null
	const datos = useMemo(() => (d ? geojson(d) : null), [d])
	const marco = useMemo(() => (datos ? juntas(datos) : null), [datos])
	const conMapa = Boolean(datos?.features.length) && !falla

	useEffect(() => {
		if (!conMapa || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const antes = camara.current?.datos === datos ? camara.current : null
		let cargado = false
		const m = crearMapa({ container: contenedor.current, style: c.mapa, center: antes?.center ?? datos.features[0].geometry.coordinates, zoom: antes?.zoom ?? 13, cooperativeGestures: true, locale: { 'ScrollZoomBlocker.CtrlMessage': 'Usa Ctrl + rueda para acercar el mapa', 'ScrollZoomBlocker.CmdMessage': 'Usa ⌘ + rueda para acercar el mapa', 'TouchPanBlocker.Message': 'Usa dos dedos para mover el mapa' } }, { onFalla: setFalla })
		if (!m) return undefined
		const aviso = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 8 })
		m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
		m.on('error', (e) => { if ([401, 403].includes(e?.error?.status)) setFalla('token') })
		m.on('load', () => {
			m.addSource(FUENTE, { type: 'geojson', data: datos, cluster: true, clusterRadius: 44, clusterMaxZoom: 16, clusterProperties: Object.fromEntries(COLORES.map((k) => [k, ['+', ['get', k]]])) })
			m.addLayer({
				id: FUENTE, type: 'circle', source: FUENTE,
				paint: { 'circle-radius': ['step', TOTAL, 6, 2, 12, 20, 16, 100, 20, 1000, 26], 'circle-color': RELLENO, 'circle-opacity': 0.85, 'circle-stroke-color': c.aroSemaforo, 'circle-stroke-width': 1 },
			})
			m.addLayer({
				id: `${FUENTE}-n`, type: 'symbol', source: FUENTE, filter: ['>', TOTAL, 1],
				layout: { 'text-field': ['to-string', TOTAL], 'text-size': c.letra.nota, 'text-allow-overlap': true },
				paint: { 'text-color': NUMERO },
			})
			m.on('mousemove', FUENTE, (e) => {
				const f = e.features?.[0]
				if (!f) return
				m.getCanvas().style.cursor = 'pointer'
				aviso.setLngLat(f.geometry.coordinates).setDOMContent(etiqueta(f.properties, c)).addTo(m)
			})
			m.on('mouseleave', FUENTE, () => { m.getCanvas().style.cursor = ''; aviso.remove() })
			m.on('click', FUENTE, (e) => {
				const f = e.features?.[0]
				if (!f) return
				if (!f.properties.cluster_id) { aviso.setLngLat(f.geometry.coordinates).setDOMContent(etiqueta(f.properties, c)).addTo(m); return }
				m.getSource(FUENTE).getClusterExpansionZoom(f.properties.cluster_id, (err, zoom) => { if (!err) m.easeTo({ center: f.geometry.coordinates, zoom: Math.min(zoom, 18) }) })
			})
			cargado = true
			if (marco.limites && !antes) m.fitBounds(marco.limites, { padding: 32, maxZoom: 17, duration: 0 })
		})
		return () => {
			if (cargado) camara.current = { datos, center: m.getCenter(), zoom: m.getZoom() }
			quitarMapa(m)
		}
	}, [datos, marco, conMapa, intento, c])

	if (error) return <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => { setEstado({}); setPedido((p) => p + 1) }}>Reintentar</Button>}>{error}</Alert>
	if (!d) return <Skeleton variant="rounded" height={ALTO} sx={{ mb: 2 }} aria-label="Cargando el mapa de la colonia" />
	const sin = d.total - d.con_posicion
	if (!d.con_posicion) return d.total ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>Ninguna de estas cuentas tiene posición: no hay mapa que mostrar.</Typography> : null
	return (
		<Box sx={{ mb: 2 }}>
			{falla === 'token' ? <AvisoMapa alto={ALTO} titulo="Mapa no disponible" detalle="Las mismas cuentas están en la tabla." />
				: falla ? <AvisoMapa alto={ALTO} titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'} detalle={DETALLE_WEBGL} onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }} />
					: <Box ref={contenedor} role="region" aria-label="Mapa de las cuentas de la colonia. Las mismas cuentas están en la tabla." sx={{ height: ALTO, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden' }} />}
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>
				{d.agrupado ? `Son muchas cuentas: el mapa las junta por zonas de unos ${numero(d.metros)} m.` : 'Donde hay varias juntas, el número dice cuántas; clic para acercar.'} El color es el que más se repite.
				{sin > 0 && ` ${numero(sin)} no ${sin === 1 ? 'aparece porque no tiene' : 'aparecen porque no tienen'} posición.`}
				{marco.lejos > 0 && ` ${numero(marco.lejos)} ${marco.lejos === 1 ? 'está' : 'están'} lejos de las demás: puede ser una posición mal capturada; aleja el mapa para ${marco.lejos === 1 ? 'verla' : 'verlas'}.`}
			</Typography>
		</Box>
	)
}
MapaPuntos.propTypes = { ctx: PropTypes.object.isRequired, filtro: PropTypes.object.isRequired, clave: PropTypes.string.isRequired }

export default MapaPuntos

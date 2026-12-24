// S08-c: un círculo por colonia, en el centro de sus cuentas. Tamaño = cuántas cuentas (del color elegido, o todas); color = el elegido o el que más
// cuentas tiene en la colonia (no el más urgente: una sola cuenta en rojo pintaría toda la colonia; plan, 3 c-2). El borde separa los que se enciman. Mismo cuidado que MapaHoy con WebGL (utils/mapaSeguro.js).
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores, esquinas, letra } from '../../../tema/nombres'
import useColores from '../../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../../utils/mapaSeguro'
import { AvisoMapa } from '../../../components/mapa/LimiteMapa'
import { ORDEN_SEMAFORO, SEMAFORO, colorDominante, numero } from './comun'
import { Punto } from './piezas'

const FUENTE = 'colonias'
const ALTO = 400

const geojson = (colonias, color, elegida) => {
	const lista = colonias.filter((c) => c.lat && c.lon && (color ? c[color] : c.cuentas) > 0)
	const mayor = Math.max(1, ...lista.map((c) => (color ? c[color] : c.cuentas)))
	return {
		type: 'FeatureCollection',
		features: lista.map((c) => {
			const n = color ? c[color] : c.cuentas
			return {
				type: 'Feature',
				geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
				// El área (no el radio) crece con las cuentas.
				properties: { colonia: c.colonia, n, radio: 4 + 26 * Math.sqrt(n / mayor), relleno: SEMAFORO[color || colorDominante(c)].hex, elegida: c.colonia === elegida ? 1 : 0, texto: ORDEN_SEMAFORO.filter((k) => c[k]).map((k) => `${numero(c[k])} ${SEMAFORO[k].frase}`).join(' · ') },
			}
		}),
	}
}
const encuadrar = (mapa, datos) => {
	// Una colonia con un punto lejano (posición mal capturada) no debe alejar todo el mapa: se encuadra del 2 % al 98 %.
	const xs = datos.features.map((f) => f.geometry.coordinates[0]).sort((a, b) => a - b)
	const ys = datos.features.map((f) => f.geometry.coordinates[1]).sort((a, b) => a - b)
	if (!xs.length) return
	const q = (l, p) => l[Math.min(l.length - 1, Math.floor(l.length * p))]
	mapa.fitBounds([[q(xs, 0.02), q(ys, 0.02)], [q(xs, 0.98), q(ys, 0.98)]], { padding: 40, maxZoom: 15, duration: 0 })
}

const MapaColonias = ({ colonias, color, elegida, onColonia, claveEncuadre }) => {
	const c = useColores()
	const contenedor = useRef(null)
	const mapa = useRef(null)
	const listo = useRef(false)
	const encuadre = useRef(null)
	const camara = useRef(null) // S13-3: al cambiar de tema el mapa se vuelve a crear donde estaba
	const datos = useMemo(() => geojson(colonias, color, elegida), [colonias, color, elegida])
	const datosRef = useRef(datos)
	datosRef.current = datos
	const clic = useRef(onColonia)
	clic.current = onColonia
	const claveRef = useRef(claveEncuadre)
	claveRef.current = claveEncuadre
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	const sinPunto = colonias.filter((c) => !c.lat || !c.lon).length

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const m = crearMapa({ container: contenedor.current, style: c.mapa, center: camara.current?.center ?? [-101.19, 19.7], zoom: camara.current?.zoom ?? 11, cooperativeGestures: true, locale: { 'ScrollZoomBlocker.CtrlMessage': 'Usa Ctrl + rueda para acercar el mapa', 'ScrollZoomBlocker.CmdMessage': 'Usa ⌘ + rueda para acercar el mapa', 'TouchPanBlocker.Message': 'Usa dos dedos para mover el mapa' } }, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		const aviso = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 8 })
		try {
			m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
			m.on('error', (e) => { if (e?.error?.status === 401 || e?.error?.status === 403) setFalla('token') })
			m.on('load', () => {
				m.addSource(FUENTE, { type: 'geojson', data: datosRef.current })
				m.addLayer({
					id: FUENTE, type: 'circle', source: FUENTE,
					layout: { 'circle-sort-key': ['-', 0, ['get', 'radio']] }, // los chicos encima: siempre se pueden tocar
					paint: {
						'circle-radius': ['get', 'radio'], 'circle-color': ['get', 'relleno'], 'circle-opacity': 0.85,
						'circle-stroke-color': ['case', ['==', ['get', 'elegida'], 1], c.tinta, c.aroSemaforo], 'circle-stroke-width': ['case', ['==', ['get', 'elegida'], 1], 3, 1],
					},
				})
				m.on('mousemove', FUENTE, (e) => {
					const p = e.features?.[0]?.properties
					if (!p) return
					m.getCanvas().style.cursor = 'pointer'
					const nodo = document.createElement('div')
					nodo.style.cssText = `font: ${c.letra.apoyo}px ${c.fuente}; color: ${c.tinta}`
					const nombre = document.createElement('strong')
					nombre.style.fontWeight = '500'
					nombre.textContent = p.colonia
					const detalle = document.createElement('div')
					detalle.style.color = c.texto2
					detalle.textContent = p.texto
					nodo.append(nombre, detalle)
					aviso.setLngLat(e.lngLat).setDOMContent(nodo).addTo(m)
				})
				m.on('mouseleave', FUENTE, () => { m.getCanvas().style.cursor = ''; aviso.remove() })
				m.on('click', FUENTE, (e) => { const colonia = e.features?.[0]?.properties?.colonia; if (colonia) clic.current(colonia) })
				listo.current = true
				if (!camara.current || encuadre.current !== claveRef.current) encuadrar(m, datosRef.current)
				encuadre.current = claveRef.current
				camara.current = null
			})
		} catch (error) {
			quitarMapa(m)
			mapa.current = null
			throw error
		}
		return () => {
			if (listo.current) camara.current = { center: m.getCenter(), zoom: m.getZoom() }
			listo.current = false
			quitarMapa(m)
			mapa.current = null
		}
	}, [intento, c])
	useEffect(() => {
		if (!falla || !mapa.current) return
		listo.current = false
		quitarMapa(mapa.current)
		mapa.current = null
	}, [falla])
	useEffect(() => {
		const m = mapa.current
		if (!m || !listo.current) return
		m.getSource(FUENTE)?.setData(datos)
		if (encuadre.current !== claveEncuadre) { encuadre.current = claveEncuadre; encuadrar(m, datos) }
	}, [datos, claveEncuadre])

	return (
		<Box sx={{ minWidth: 0 }}>
			{falla === 'token' ? <AvisoMapa alto={ALTO} titulo="Mapa no disponible" detalle="Las mismas colonias están en la tabla." />
				: falla ? <AvisoMapa alto={ALTO} titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'} detalle={DETALLE_WEBGL} onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }} />
					: <Box ref={contenedor} role="region" aria-label="Mapa de colonias. Las mismas colonias están en la tabla." sx={{ height: ALTO, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden' }} />}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mt: 1, fontSize: letra.nota, color: colores.texto2 }}>
				{(color ? [color] : ORDEN_SEMAFORO).map((k) => <Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}><Punto color={k} /> {SEMAFORO[k].texto}</Box>)}
				<span>{color ? `Más grande = más cuentas ${SEMAFORO[color].frase}.` : 'Más grande = más cuentas. El color es el que más cuentas tiene en la colonia; para ver dónde están las de otro color, elige su tarjeta.'}{sinPunto > 0 && ` ${numero(sinPunto)} ${sinPunto === 1 ? 'colonia no aparece' : 'colonias no aparecen'}: sus cuentas no tienen posición.`}</span>
			</Box>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>Clic en una colonia para ver sus cuentas.</Typography>
		</Box>
	)
}
MapaColonias.propTypes = { colonias: PropTypes.array.isRequired, color: PropTypes.string, elegida: PropTypes.string, onColonia: PropTypes.func.isRequired, claveEncuadre: PropTypes.string }

export default MapaColonias

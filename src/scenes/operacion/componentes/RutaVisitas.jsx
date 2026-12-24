// S05-H5.2: "Ruta de visitas" del día: puntos numerados en el orden en que se registraron las visitas, unidos por una
// línea punteada. NO es un recorrido GPS: la app no registra por dónde caminó el gestor; solo une la ubicación de cada
// gestión. Color por resultado (completa / incompleta / fotos por sincronizar) y número en cada punto (no solo color).
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../../config/mapbox'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import useColores from '../../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../../utils/mapaSeguro'
import { AvisoMapa } from '../../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../../components/mapa/controles'

const COLOR_VISITA = { completa: 'exito', incompleta: 'aviso', por_sincronizar: 'puntoEspera' } // nombres de tema/tokens.js

// resaltadas: Set con los números del filtro elegido (null = todas); las demás se atenúan.
const datosMapa = (visitas, seleccionada, resaltadas, c) => {
	const conUbicacion = visitas.filter((v) => v.latitud !== null && v.longitud !== null)
	return {
		linea: {
			type: 'FeatureCollection',
			features: conUbicacion.length > 1
				? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: conUbicacion.map((v) => [v.longitud, v.latitud]) }, properties: {} }]
				: [],
		},
		// S05-H5.9: ubicación original de las visitas con ubicación corregida (círculo hueco gris unido a la corregida).
		originales: {
			type: 'FeatureCollection',
			features: conUbicacion.filter((v) => v.ubicacion_corregida && v.ubicacion_original).flatMap((v) => [
				{ type: 'Feature', geometry: { type: 'Point', coordinates: [v.ubicacion_original.longitud, v.ubicacion_original.latitud] }, properties: { numero: v.numero } },
				{ type: 'Feature', geometry: { type: 'LineString', coordinates: [[v.ubicacion_original.longitud, v.ubicacion_original.latitud], [v.longitud, v.latitud]] }, properties: { numero: v.numero } },
			]),
		},
		puntos: {
			type: 'FeatureCollection',
			features: conUbicacion.map((v) => ({
				type: 'Feature',
				geometry: { type: 'Point', coordinates: [v.longitud, v.latitud] },
				properties: { numero: v.numero, color: c[COLOR_VISITA[v.estado] ?? 'marino'], elegida: v.numero === seleccionada ? 1 : 0, atenuada: resaltadas && !resaltadas.has(v.numero) ? 1 : 0 },
			})),
		},
	}
}

const RutaVisitas = ({ visitas, seleccionada, onElegir, clave, resaltadas = null }) => {
	const c = useColores()
	const contenedor = useRef(null)
	const mapa = useRef(null)
	const listo = useRef(false)
	const visitasRef = useRef(visitas)
	const onElegirRef = useRef(onElegir)
	const encuadre = useRef(null)
	const camara = useRef(null) // S13-3: al cambiar de tema el mapa se vuelve a crear donde estaba
	// falla: null | 'token' (sin llave o rechazada) | 'webgl' (el navegador no pudo iniciarlo) | 'perdido' (perdió el contexto)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	visitasRef.current = visitas
	// Filtro y selección vigentes al terminar de cargar el mapa (si la página abre ya filtrada).
	const resaltadasRef = useRef(resaltadas)
	const seleccionadaRef = useRef(seleccionada)
	resaltadasRef.current = resaltadas
	seleccionadaRef.current = seleccionada
	onElegirRef.current = onElegir

	const encuadrar = (m, lista) => {
		const puntos = lista.filter((v) => v.latitud !== null && v.longitud !== null)
		if (!puntos.length) return
		const limites = new mapboxgl.LngLatBounds()
		puntos.forEach((v) => limites.extend([v.longitud, v.latitud]))
		m.fitBounds(limites, { padding: 40, maxZoom: 17, duration: 0 })
	}

	useEffect(() => {
		if (!MAPBOX_TOKEN || !contenedor.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const m = crearMapa({ container: contenedor.current, style: c.mapa, locale: TEXTOS_MAPA, center: camara.current?.center ?? [-101.19, 19.7], zoom: camara.current?.zoom ?? 12 }, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		// Si algo falla al prepararlo, se quita aquí (React no corre la limpieza de un efecto que falló).
		try {
			m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
			m.on('error', (e) => {
				if (e?.error?.status === 401 || e?.error?.status === 403) setFalla('token')
			})
			m.on('load', () => {
				const d = datosMapa(visitasRef.current, seleccionadaRef.current, resaltadasRef.current, c)
				m.addSource('ruta-linea', { type: 'geojson', data: d.linea })
				m.addSource('ruta-puntos', { type: 'geojson', data: d.puntos })
				m.addSource('ruta-originales', { type: 'geojson', data: d.originales })
				m.addLayer({ id: 'ruta-originales-linea', type: 'line', source: 'ruta-originales', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': c.datoNeutro, 'line-width': 1.5, 'line-dasharray': [1, 1] } })
				m.addLayer({ id: 'ruta-originales-punto', type: 'circle', source: 'ruta-originales', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': 6, 'circle-color': c.tarjeta, 'circle-stroke-color': c.datoNeutro, 'circle-stroke-width': 2 } })
				m.addLayer({ id: 'ruta-linea', type: 'line', source: 'ruta-linea', paint: { 'line-color': c.marino, 'line-width': 1.5, 'line-opacity': 0.6, 'line-dasharray': [2, 2] } })
				m.addLayer({
					id: 'ruta-puntos',
					type: 'circle',
					source: 'ruta-puntos',
					paint: {
						'circle-color': ['get', 'color'],
						'circle-opacity': ['case', ['==', ['get', 'atenuada'], 1], 0.2, 1],
						'circle-stroke-opacity': ['case', ['==', ['get', 'atenuada'], 1], 0.3, 1],
						'circle-radius': ['case', ['==', ['get', 'elegida'], 1], 12, 9],
						'circle-stroke-color': ['case', ['==', ['get', 'elegida'], 1], c.tinta, c.tarjeta],
						'circle-stroke-width': ['case', ['==', ['get', 'elegida'], 1], 3, 1.5],
					},
				})
				m.addLayer({
					id: 'ruta-numeros',
					type: 'symbol',
					source: 'ruta-puntos',
					layout: { 'text-field': ['to-string', ['get', 'numero']], 'text-size': c.letra.minima, 'text-allow-overlap': true, 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'] },
					paint: { 'text-color': c.sobrePunto, 'text-opacity': ['case', ['==', ['get', 'atenuada'], 1], 0.35, 1] },
				})
				m.on('click', 'ruta-puntos', (e) => {
					const n = e.features?.[0]?.properties?.numero
					if (n) onElegirRef.current(Number(n))
				})
				m.on('mouseenter', 'ruta-puntos', () => { m.getCanvas().style.cursor = 'pointer' })
				m.on('mouseleave', 'ruta-puntos', () => { m.getCanvas().style.cursor = '' })
				listo.current = true
				if (!camara.current) encuadrar(m, visitasRef.current)
				camara.current = null
				encuadre.current = clave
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
	}, [intento, c]) // eslint-disable-line react-hooks/exhaustive-deps

	// Si falla, el mapa se quita de inmediato (libera su contexto WebGL); "Reintentar" lo vuelve a crear.
	useEffect(() => {
		if (!falla || !mapa.current) return
		listo.current = false
		quitarMapa(mapa.current)
		mapa.current = null
	}, [falla])

	useEffect(() => {
		const m = mapa.current
		if (!m || !listo.current) return
		const d = datosMapa(visitas, seleccionada, resaltadas, c)
		m.getSource('ruta-linea')?.setData(d.linea)
		m.getSource('ruta-puntos')?.setData(d.puntos)
		m.getSource('ruta-originales')?.setData(d.originales)
		if (encuadre.current !== clave) {
			encuadre.current = clave
			encuadrar(m, visitas)
		}
	}, [visitas, seleccionada, clave, resaltadas, c])

	// Al elegir una visita en la línea de tiempo, el mapa la centra.
	useEffect(() => {
		const m = mapa.current
		const v = visitas.find((x) => x.numero === seleccionada)
		if (m && listo.current && v && v.latitud !== null) m.easeTo({ center: [v.longitud, v.latitud], duration: 300 })
	}, [seleccionada]) // eslint-disable-line react-hooks/exhaustive-deps

	const sinUbicacion = visitas.filter((v) => v.latitud === null).length
	return (
		<Tarjeta id="titulo-ruta" titulo="Ruta de visitas">
			<Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', bgcolor: colores.seleccion, borderRadius: esquinas.control, px: 1.5, py: 1, mb: 1.5 }}>
				<InfoOutlinedIcon sx={{ fontSize: iconos.medio, color: colores.marino, mt: '1px' }} aria-hidden />
				<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>
					Une las visitas en el orden en que se registraron. <strong style={{ fontWeight: 500 }}>No es un recorrido GPS</strong>: la app no registra por dónde caminó el gestor, solo dónde guardó cada visita.
				</Typography>
			</Box>
			{falla === 'token' ? (
				<AvisoMapa alto={420} titulo="Mapa no disponible" />
			) : falla ? (
				<AvisoMapa
					alto={420}
					titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'}
					detalle={DETALLE_WEBGL}
					onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }}
				/>
			) : (
				<Box ref={contenedor} role="region" aria-label="Mapa de la ruta de visitas del día" sx={{ height: 420, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden', ...controlesVisibles }} />
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1.5, fontSize: letra.nota, color: colores.texto2 }}>
				{[['completa', 'Completa'], ['incompleta', 'Incompleta'], ['por_sincronizar', 'Espera sus fotos']].map(([k, t]) => (
					<Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
						<Box component="span" aria-hidden sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: colores[COLOR_VISITA[k]], color: colores.sobrePunto, fontSize: letra.punto, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>1</Box>
						{t}
					</Box>
				))}
				<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
					<Box component="span" aria-hidden sx={{ width: 18, borderTop: `2px dashed ${colores.marino}` }} />
					Orden de registro
				</Box>
				{sinUbicacion > 0 && <Box component="span">{sinUbicacion} sin ubicación (no aparecen en el mapa)</Box>}
			</Box>
		</Tarjeta>
	)
}

RutaVisitas.propTypes = {
	visitas: PropTypes.array.isRequired,
	seleccionada: PropTypes.number,
	onElegir: PropTypes.func.isRequired,
	clave: PropTypes.string,
	resaltadas: PropTypes.instanceOf(Set),
}

export default RutaVisitas

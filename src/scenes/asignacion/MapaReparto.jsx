// S15-d: por dónde andaría cada gestor. Las cuentas ya vienen en la propuesta; las del elegido van en marino y las demás, en gris. Un solo mapa
// que cambia de persona: con uno por persona el navegador se queda sin gráficos (utils/mapaSeguro.js).
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AvisoMapa } from '../../components/mapa/LimiteMapa'
import { TEXTOS_MAPA, controlesVisibles } from '../../components/mapa/controles'
import { MAPBOX_TOKEN } from '../../config/mapbox'
import { colores, esquinas, letra } from '../../tema/nombres'
import useColores from '../../tema/useColores'
import { DETALLE_WEBGL, crearMapa, quitarMapa } from '../../utils/mapaSeguro'
import { numero } from './comun'

const ALTO = 380
const coleccion = (features) => ({ type: 'FeatureCollection', features })
const deCuentas = (l) => coleccion(l.filter((c) => c.length > 1).map(([cuenta, lat, lon]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { cuenta } })))
// Lo que está junto: del 2 % al 98 %, para que una posición mal capturada no aleje el mapa.
const limites = (features) => {
	if (!features.length) return null
	const q = (k, p) => { const l = features.map((f) => f.geometry.coordinates[k]).sort((a, b) => a - b); return l[Math.min(l.length - 1, Math.floor(l.length * p))] }
	return [[q(0, 0.02), q(1, 0.02)], [q(0, 0.98), q(1, 0.98)]]
}

const MapaReparto = ({ personas, elegida }) => {
	const c = useColores()
	const caja = useRef(null)
	const mapa = useRef(null)
	const [listo, setListo] = useState(false)
	const [falla, setFalla] = useState(MAPBOX_TOKEN ? null : 'token')
	const [intento, setIntento] = useState(0)
	const suya = personas.find((p) => p.id_usuario === elegida)
	const datos = useMemo(() => deCuentas(suya?.cuentas ?? []), [suya])
	const otras = useMemo(() => deCuentas(personas.filter((p) => p.id_usuario !== elegida).flatMap((p) => p.cuentas)), [personas, elegida])
	const ahora = useRef({})
	ahora.current = { datos, otras }

	useEffect(() => {
		if (!MAPBOX_TOKEN || !caja.current) return undefined
		mapboxgl.accessToken = MAPBOX_TOKEN
		const m = crearMapa({ container: caja.current, style: c.mapa, center: ahora.current.datos.features[0]?.geometry.coordinates ?? [-101.19, 19.7], zoom: 11, cooperativeGestures: true, locale: TEXTOS_MAPA }, { onFalla: setFalla })
		if (!m) return undefined
		mapa.current = m
		m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
		m.on('error', (e) => { if ([401, 403].includes(e?.error?.status)) setFalla('token') })
		m.on('load', () => {
			// Se juntan los puntos que se enciman: con 47 mil cuentas el mapa sigue fluido.
			const fuente = (data) => ({ type: 'geojson', data, cluster: true, clusterRadius: 24, clusterMaxZoom: 14 })
			m.addSource('otras', fuente(ahora.current.otras))
			m.addSource('suyas', fuente(ahora.current.datos))
			const radio = (uno) => ['case', ['has', 'point_count'], ['min', 18, ['+', uno, ['*', 0.9, ['sqrt', ['get', 'point_count']]]]], uno]
			m.addLayer({ id: 'otras', type: 'circle', source: 'otras', paint: { 'circle-radius': radio(3), 'circle-color': c.datoGris, 'circle-opacity': 0.35 } })
			m.addLayer({ id: 'suyas', type: 'circle', source: 'suyas', paint: { 'circle-radius': radio(5), 'circle-color': c.datoPrincipal, 'circle-opacity': 0.85, 'circle-stroke-color': c.tarjeta, 'circle-stroke-width': 1 } })
			setListo(true)
		})
		return () => { setListo(false); quitarMapa(m); mapa.current = null }
	}, [intento, c])
	useEffect(() => {
		const m = mapa.current
		if (!listo || !m) return
		m.getSource('otras')?.setData(otras)
		m.getSource('suyas')?.setData(datos)
		const l = limites(datos.features)
		if (l) m.fitBounds(l, { padding: 40, maxZoom: 16, duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400 })
	}, [listo, datos, otras])

	const sin = (suya?.cuentas.length ?? 0) - datos.features.length
	return (
		<Box>
			{falla === 'token' ? <AvisoMapa alto={ALTO} titulo="Mapa no disponible" detalle="En la tabla están las colonias de cada quien." />
				: falla ? <AvisoMapa alto={ALTO} titulo={falla === 'perdido' ? 'El mapa dejó de responder' : 'No se pudo cargar el mapa en este navegador'} detalle={DETALLE_WEBGL} onReintentar={() => { setFalla(null); setIntento((i) => i + 1) }} />
					: <Box ref={caja} role="region" aria-label={`Mapa de las cuentas que le tocarían a ${suya?.nombre ?? 'cada gestor'}`} sx={{ height: ALTO, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, overflow: 'hidden', ...controlesVisibles }} />}
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
				En azul, las de {suya?.nombre ?? 'la persona elegida'}; en gris, las de los demás.{sin > 0 && ` ${numero(sin)} de las suyas no ${sin === 1 ? 'sale' : 'salen'} porque no ${sin === 1 ? 'tiene' : 'tienen'} posición.`}
			</Typography>
		</Box>
	)
}
MapaReparto.propTypes = { personas: PropTypes.array.isRequired, elegida: PropTypes.number }

export default MapaReparto

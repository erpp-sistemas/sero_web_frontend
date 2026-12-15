import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../config/mapbox'
import { crearMapa, quitarMapa, DETALLE_WEBGL } from '../../utils/mapaSeguro'
import { AvisoMapa } from '../../components/mapa/LimiteMapa'
import { estadoSeguimiento, horaSeguimiento, segmentosRecorrido } from './estado'

const locations = (journeys, now, selected) => ({ type: 'FeatureCollection', features: journeys
  .filter((j) => j.latitude != null && j.longitude != null)
  .map((j) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [Number(j.longitude), Number(j.latitude)] },
    properties: { name: j.name, status: estadoSeguimiento(j, now).text,
      selected: j.journeyId === selected,
      color: estadoSeguimiento(j, now).color === '#1E7A47' ? '#17E85D' : '#254061', time: horaSeguimiento(j.acquiredAt),
      accuracy: Math.round(j.accuracy) } })) })

const MapaSeguimiento = ({ journeys, points, placeKey, now, selected }) => {
  const container = useRef(null)
  const map = useRef(null)
  const ready = useRef(false)
  const latest = useRef({ journeys, points, now, selected })
  latest.current = { journeys, points, now, selected }
  const fitted = useRef(false)
  const [failure, setFailure] = useState(MAPBOX_TOKEN ? null : 'token')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!MAPBOX_TOKEN || !container.current) return undefined
    mapboxgl.accessToken = MAPBOX_TOKEN
    const m = crearMapa({ container: container.current, style: 'mapbox://styles/mapbox/light-v11',
      center: [-101.19, 19.70], zoom: 10, attributionControl: true }, { onFalla: setFailure })
    if (!m) return undefined
    map.current = m
    fitted.current = false
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }))
    m.on('error', (e) => { if ([401, 403].includes(e?.error?.status)) setFailure('authorization') })
    const update = () => {
      const data = latest.current
      const geo = locations(data.journeys, data.now, data.selected)
      m.getSource('tracking-points')?.setData(geo)
      m.getSource('tracking-route')?.setData({ type: 'Feature', properties: {},
        geometry: { type: 'MultiLineString', coordinates: segmentosRecorrido(data.points) } })
      if (!fitted.current && geo.features.length) {
        const bounds = new mapboxgl.LngLatBounds()
        geo.features.forEach((f) => bounds.extend(f.geometry.coordinates))
        m.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 0 })
        fitted.current = true
      }
    }
    m.on('load', () => {
      m.addSource('tracking-points', { type: 'geojson', data: locations([], Date.now()) })
      m.addSource('tracking-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      m.addLayer({ id: 'tracking-route', type: 'line', source: 'tracking-route',
        paint: { 'line-color': '#254061', 'line-width': 3 } })
      m.addLayer({ id: 'tracking-points', type: 'circle', source: 'tracking-points',
        paint: { 'circle-color': ['get', 'color'], 'circle-radius': ['case', ['get', 'selected'], 12, 9],
          'circle-stroke-color': '#0F2340', 'circle-stroke-width': ['case', ['get', 'selected'], 3, 2] } })
      ready.current = true
      update()
    })
    m.on('click', 'tracking-points', (e) => {
      const p = e.features?.[0]?.properties
      if (!p) return
      const node = document.createElement('div')
      node.style.color = '#0F2340'
      node.textContent = `${p.name} · ${p.status} · Capturada: ${p.time} · Precisión: ${p.accuracy} m`
      new mapboxgl.Popup().setLngLat(e.lngLat).setDOMContent(node).addTo(m)
    })
    // La actualización de fuentes conserva cámara y contexto WebGL.
    m.trackingUpdate = update
    return () => { ready.current = false; quitarMapa(m); map.current = null }
  }, [placeKey, attempt])

  useEffect(() => {
    if (ready.current) map.current?.trackingUpdate?.()
  }, [journeys, points, now, selected])

  useEffect(() => {
    if (failure && map.current) {
      ready.current = false
      quitarMapa(map.current)
      map.current = null
    }
  }, [failure])

  if (failure) return <AvisoMapa alto={460} titulo="Mapa de seguimiento no disponible"
    detalle={failure === 'token'
      ? 'Falta configurar el acceso al mapa. Solicita al administrador habilitar la cartografía de la web.'
      : failure === 'authorization'
        ? 'El proveedor del mapa rechazó el acceso. El administrador debe revisar la configuración y los dominios autorizados.'
        : DETALLE_WEBGL}
    onReintentar={failure === 'token' ? undefined : () => { setFailure(null); setAttempt((a) => a + 1) }} />
  return <Box ref={container} role="region" aria-label="Mapa de seguimiento de gestores" sx={{ height: 460 }} />
}
MapaSeguimiento.propTypes = { journeys: PropTypes.array.isRequired, points: PropTypes.array.isRequired,
  selected: PropTypes.string,
  placeKey: PropTypes.oneOfType([PropTypes.number, PropTypes.string]), now: PropTypes.number.isRequired }
export default MapaSeguimiento

import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box } from '@mui/material'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN } from '../../config/mapbox'
import { crearMapa, quitarMapa, DETALLE_WEBGL } from '../../utils/mapaSeguro'
import { AvisoMapa } from '../../components/mapa/LimiteMapa'

export default function MapaSos({ alert }) {
  const container = useRef(null)
  const [failure, setFailure] = useState(MAPBOX_TOKEN ? null : 'token')
  const [attempt, setAttempt] = useState(0)
  const available = alert?.latitude != null && alert?.longitude != null
  useEffect(() => {
    if (failure || !available || !MAPBOX_TOKEN || !container.current) return undefined
    mapboxgl.accessToken = MAPBOX_TOKEN
    const m = crearMapa({ container: container.current, style: 'mapbox://styles/mapbox/light-v11',
      center: [Number(alert.longitude), Number(alert.latitude)], zoom: 15 }, { onFalla: setFailure })
    if (!m) return undefined
    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }))
    const marker = new mapboxgl.Marker({ color: '#B42318' }).setLngLat([Number(alert.longitude), Number(alert.latitude)]).addTo(m)
    m.on('error', (e) => { if ([401, 403].includes(e?.error?.status)) setFailure('authorization') })
    return () => { marker.remove(); quitarMapa(m) }
  }, [available, alert?.latitude, alert?.longitude, attempt, failure])
  if (!alert) return <Alert severity="info">Selecciona una alerta para ver su ubicación.</Alert>
  if (!available) return <Alert severity="warning">Esta alerta se registró sin ubicación. Su atención sigue disponible.</Alert>
  if (failure) return <AvisoMapa alto={320} titulo="No se pudo cargar el mapa SOS"
    detalle={failure === 'token' ? 'Falta configurar la cartografía de la web.' : failure === 'authorization' ? 'El proveedor rechazó el acceso al mapa.' : DETALLE_WEBGL}
    onReintentar={failure === 'token' ? undefined : () => { setFailure(null); setAttempt((n) => n + 1) }} />
  return <Box ref={container} role="region" aria-label="Ubicación capturada de la alerta SOS" sx={{ height: 320 }} />
}
MapaSos.propTypes = { alert: PropTypes.object }

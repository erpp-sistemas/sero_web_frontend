export function estadoSeguimiento(journey, now = Date.now()) {
  if (journey.endedAt) return { text: 'Jornada finalizada', color: '#58687F' }
  const reportAge = now - Date.parse(journey.reportedAt)
  if (!Number.isFinite(reportAge) || reportAge > 120000 || reportAge < -120000) {
    return { text: 'Sin reporte reciente', color: '#9A5B00' }
  }
  if (!journey.permission) return { text: 'Sin permiso de ubicación', color: '#B42318' }
  if (!journey.gpsEnabled) return { text: 'Ubicación desactivada', color: '#B42318' }
  if (journey.mocked) return { text: 'Ubicación simulada', color: '#9A5B00' }
  const age = now - Date.parse(journey.acquiredAt)
  if (!Number.isFinite(age) || age > 180000 || age < -120000) {
    return { text: 'Sin posición reciente', color: '#9A5B00' }
  }
  if (Number(journey.accuracy) > 100) return { text: 'Precisión limitada', color: '#9A5B00' }
  return { text: 'Ubicación reciente', color: '#1E7A47' }
}

export function horaSeguimiento(value) {
  const time = new Date(value)
  return value && Number.isFinite(time.getTime())
    ? time.toLocaleString('es-MX', { timeZone: 'America/Mexico_City' }) : 'Sin registro'
}

export function segmentosRecorrido(points) {
  const ordered = [...points].sort((a, b) => Date.parse(a.acquiredAt) - Date.parse(b.acquiredAt))
  const segments = []
  let segment = []
  let last = null
  for (const p of ordered) {
    const at = Date.parse(p.acquiredAt)
    if (!Number.isFinite(at) || !Number.isFinite(Number(p.latitude)) ||
      !Number.isFinite(Number(p.longitude)) || p.mocked || p.accuracy > 100) continue
    if (last !== null && at - last > 300000) {
      if (segment.length > 1) segments.push(segment)
      segment = []
    }
    segment.push([Number(p.longitude), Number(p.latitude)])
    last = at
  }
  if (segment.length > 1) segments.push(segment)
  return segments
}

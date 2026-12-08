import test from 'node:test'
import assert from 'node:assert/strict'
import { estadoSeguimiento, segmentosRecorrido } from '../src/scenes/seguimiento/estado.js'

const now = Date.parse('2026-12-07T18:00:00Z')
const journey = { reportedAt: '2026-12-07T18:00:00Z', acquiredAt: '2026-12-07T17:59:30Z',
  permission: true, gpsEnabled: true, accuracy: 10, mocked: false }
test('replayed old positions are never presented as recent just because heartbeat arrived', () => {
  assert.equal(estadoSeguimiento(journey, now).text, 'Ubicación reciente')
  assert.equal(estadoSeguimiento({ ...journey, acquiredAt: '2026-12-07T17:00:00Z' }, now).text, 'Sin posición reciente')
  assert.equal(estadoSeguimiento({ ...journey, reportedAt: '2026-12-07T17:00:00Z' }, now).text, 'Sin reporte reciente')
})
test('ended, permission, GPS, accuracy and mock states are explicit', () => {
  for (const [change, expected] of [
    [{ endedAt: journey.reportedAt }, 'Jornada finalizada'],
    [{ permission: false }, 'Sin permiso de ubicación'],
    [{ gpsEnabled: false }, 'Ubicación desactivada'],
    [{ accuracy: 150 }, 'Precisión limitada'],
    [{ mocked: true }, 'Ubicación simulada'],
  ]) assert.equal(estadoSeguimiento({ ...journey, ...change }, now).text, expected)
})
test('route does not join long gaps or include mocked and imprecise coordinates', () => {
  const point = (minute, change = {}) => ({ latitude: 19.7, longitude: -101.2, accuracy: 10,
    acquiredAt: `2026-12-07T17:${String(minute).padStart(2, '0')}:00Z`, ...change })
  assert.deepEqual(segmentosRecorrido([point(1), point(2), point(15), point(16),
    point(17, { mocked: true }), point(18, { accuracy: 200 })]).map((s) => s.length), [2, 2])
})

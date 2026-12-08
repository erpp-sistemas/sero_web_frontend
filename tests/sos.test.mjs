import test from 'node:test'
import assert from 'node:assert/strict'
import { ubicacionSos, avisosSos, razonesSos } from '../src/scenes/sos/estado.js'
const now = Date.parse('2026-12-07T20:00:00Z')
const a = { latitude: 19.7, longitude: -99.2, accuracy: 10, mocked: false, acquiredAt: '2026-12-07T19:59:00Z' }
test('SOS shows lack of GPS, stale location and mock without hiding the alert', () => {
  assert.equal(ubicacionSos(a, now), 'Ubicación reciente')
  assert.equal(ubicacionSos({ ...a, latitude: null }, now), 'Sin ubicación disponible')
  assert.match(ubicacionSos({ ...a, acquiredAt: '2026-12-07T18:00:00Z' }, now), /no es actual/)
  assert.match(ubicacionSos({ ...a, mocked: true }, now), /simulada/)
  assert.match(ubicacionSos({ ...a, accuracy: 101 }, now), /limitada/)
})
test('provider acceptance is not presented as delivered and late alerts do not promise nearby notifications', () => {
  assert.match(avisosSos.accepted, /entrega no confirmada/)
  assert.match(avisosSos.uncertain, /no se reenvía/)
  assert.match(razonesSos.delayed, /demora/)
})
test('SOS distinguishes sending, delivery and reading from emergency attention', () => {
  assert.match(avisosSos.sent, /entrega no confirmada/)
  assert.match(avisosSos.delivered, /lectura no confirmada/)
  assert.equal(avisosSos.read, 'Leído')
  assert.equal(avisosSos.failed, 'Envío fallido')
  for (const state of ['accepted', 'sent', 'delivered', 'read']) {
    assert.doesNotMatch(avisosSos[state], /atendid/i)
  }
})

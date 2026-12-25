// S13-2b: qué dice el lugar del selector de plaza en cada pantalla.
import test from 'node:test'
import assert from 'node:assert/strict'
import { contextoDe } from '../src/components/armazon/contextoPantalla.js'

test('las pantallas que usan el selector, con su detalle por gestor', () => {
	for (const r of ['/operacion', '/operacion/gestor/189', '/operacion/desempeno/gestor/189', '/operacion/fotos', '/administracion/auditoria-evidencia', '/pagos-validos-beta', '/inicio'])
		assert.deepEqual(contextoDe(r), { usa: true, sinProceso: false }, r)
	for (const r of ['/tablero/gerente', '/cuenta', '/cuenta/101-1-16', '/asignacion']) assert.deepEqual(contextoDe(r), { usa: true, sinProceso: true }, r)
})

test('las demás lo dejan apagado, con el motivo', () => {
	assert.equal(contextoDe('/tablero/direccion').aviso, 'Todas las plazas')
	for (const r of ['/payment-validation', '/records', '/sos', '/seguimiento', '/dispositivos']) assert.equal(contextoDe(r).aviso, 'Esta pantalla tiene su propio selector', r)
	for (const r of ['/usuarios', '/usuarios/189', '/configuracion', '/soporte', '/home', '/operacion/otra']) assert.equal(contextoDe(r).aviso, 'Esta pantalla no usa plaza', r)
	assert.ok(['/tablero/direccion', '/records', '/usuarios'].every((r) => contextoDe(r).usa === false))
})

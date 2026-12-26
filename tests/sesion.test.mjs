// S20: a dónde se regresa después de entrar de nuevo.
import test from 'node:test'
import assert from 'node:assert/strict'

const almacen = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } }
globalThis.sessionStorage = almacen()
globalThis.localStorage = almacen()
const { AVISOS, destinoPara, guardarDestino, leerDestino, olvidarDestino, rutaInterna, terminoSesion } = await import('../src/hooks/sesion.js')

test('solo direcciones de esta web', () => {
	for (const r of ['/operacion?dias=90', '/cuenta/101-1-1', '/mi-cuenta']) assert.equal(rutaInterna(r), r)
	for (const r of ['/', '/?x=1', '//otro.com', '/\\otro.com', 'https://otro.com', 'operacion', '', null, `/${'a'.repeat(2001)}`]) assert.equal(rutaInterna(r), null)
})

test('vuelve la misma persona, con su plaza; otra persona entra a su inicio', () => {
	guardarDestino({ ruta: '/operacion?dias=90', persona: 7, contexto: { id_plaza: 10, id_servicio: 2, id_proceso: 1 }, aviso: AVISOS.vencida })
	assert.deepEqual(destinoPara(7), { ruta: '/operacion?dias=90', contexto: { id_plaza: 10, id_servicio: 2, id_proceso: 1 } })
	assert.equal(destinoPara(8), null)
	assert.equal(leerDestino().aviso, AVISOS.vencida)
	olvidarDestino()
	assert.equal(destinoPara(7), null)
})

test('un enlace abierto sin sesión le sirve a quien entre, y caduca', () => {
	guardarDestino({ ruta: '/usuarios/5', aviso: AVISOS.enlace })
	assert.equal(destinoPara(8).ruta, '/usuarios/5')
	assert.equal(destinoPara(8).contexto, null)
	assert.equal(leerDestino(Date.now() + 13 * 3600000), null)
	guardarDestino({ ruta: '//otro.com' })
	assert.equal(destinoPara(8), null)
})

test('qué respuestas terminan la sesión', () => {
	assert.deepEqual(terminoSesion({ status: 401, data: { codigo: 'sesion_cerrada', motivo: 'cerrada', message: 'x' } }), { motivo: 'cerrada', aviso: 'x' })
	assert.equal(terminoSesion({ status: 403, data: { message: 'Invalid token' } }).motivo, 'vencida')
	for (const r of [undefined, { status: 401, data: { message: 'No token, authorization denied' } }, { status: 403, data: { message: 'No tienes permiso' } }, { status: 500 }]) assert.equal(terminoSesion(r), null)
})

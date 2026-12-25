// S13-2b: Ctrl+K › pantallas agrupadas y recientes, y a dónde lleva cada cuenta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { agruparPantallas, pantallasRecientes, recordarPantalla, rutaDeCuenta, siguenIgual, textoDeCuenta } from '../src/components/armazon/buscador.js'

const P = [
	{ id: 1, nombre: 'Hoy en campo', ruta: '/operacion', grupo: 'Operación' },
	{ id: 2, nombre: 'Fotos de las visitas', ruta: '/operacion/fotos', grupo: 'Operación' },
	{ id: 3, nombre: 'Usuarios', ruta: '/usuarios', grupo: 'Configuración' },
	{ id: 4, nombre: 'Búsqueda de cuenta', ruta: 'account-details', grupo: 'Reportes' },
	{ id: 5, nombre: 'Sin ruta', ruta: '#', grupo: 'Reportes' },
	{ id: 6, nombre: 'Fotografías', ruta: '/photos', grupo: 'Reportes' },
]
const nombres = (g) => g.map((x) => `${x.nombre}: ${x.items.map((i) => i.nombre).join(', ')}`)

test('sin texto: todas, por sección y en el orden del menú', () => {
	assert.deepEqual(nombres(agruparPantallas(P)), ['Operación: Hoy en campo, Fotos de las visitas', 'Configuración: Usuarios', 'Reportes: Búsqueda de cuenta, Fotografías'])
})
test('con texto: sin acentos, por palabras y primero lo que empieza así', () => {
	assert.deepEqual(nombres(agruparPantallas(P, 'busqueda')), ['Reportes: Búsqueda de cuenta'])
	assert.deepEqual(nombres(agruparPantallas(P, 'visitas fotos')), ['Operación: Fotos de las visitas'])
	assert.deepEqual(nombres(agruparPantallas(P, 'operacion')), ['Operación: Hoy en campo, Fotos de las visitas'])
	assert.deepEqual(nombres(agruparPantallas(P, 'cu')), ['Reportes: Búsqueda de cuenta'])
	assert.deepEqual(agruparPantallas(P, 'zzz'), [])
})
test('recientes: por persona, sin repetir, sin la actual y solo las que sigue viendo', () => {
	const datos = new Map()
	globalThis.localStorage = { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) }
	for (const r of ['/operacion', '/usuarios', '/account-details', '/operacion', '/operacion/gestor/5', '/no-es-del-menu']) recordarPantalla(7, P, r)
	assert.deepEqual(pantallasRecientes(7, P, '/').map((p) => p.id), [1, 4, 3])
	assert.deepEqual(pantallasRecientes(7, P, '/operacion').map((p) => p.id), [4, 3])
	assert.deepEqual(pantallasRecientes(7, P.filter((p) => p.id !== 3), '/').map((p) => p.id), [1, 4])
	assert.deepEqual(pantallasRecientes(8, P, '/'), [])
	datos.set('sero.buscador.recientes.7', '{roto')
	assert.deepEqual(pantallasRecientes(7, P, '/'), [])
})
test('solo se busca como cuenta un texto con números y al menos 4 caracteres', () => {
	assert.deepEqual(['usuarios', '', '101', ' 101-1 ', '1'.repeat(51)].map(textoDeCuenta), [null, null, 'corto', '101-1', null])
	assert.deepEqual(siguenIgual([{ cuenta: '101-1-1' }, { cuenta: '101-2-1' }], '101-1'), [{ cuenta: '101-1-1' }])
})
test('cada destino abre con la cuenta en la dirección', () => {
	assert.equal(rutaDeCuenta('ficha', { cuenta: '101-1-16' }), '/cuenta/101-1-16')
	assert.equal(rutaDeCuenta('ficha', { cuenta: 'A/B 1' }), '/cuenta/A%2FB%201')
	const base = { cuenta: '101-1-16', idPlaza: 10, idServicio: 2, procesos: [17, 1], periodo: { desde: '2026-10-01', hasta: '2026-10-31' } }
	assert.equal(rutaDeCuenta('fotos', { ...base, cuenta: 'A&B 1' }), '/operacion/fotos?cuenta=A%26B+1')
	assert.equal(rutaDeCuenta('posicion', base), '/operacion/posiciones?vista=buscar&cuenta=101-1-16')
	assert.equal(rutaDeCuenta('pagos', base), '/pagos-validos-beta?plaza=10&servicio=2&desde=2026-10-01&hasta=2026-10-31&procesos=1%2C17&foco=todos&q=101-1-16')
	assert.equal(rutaDeCuenta('pagos', { ...base, periodo: null }), '/pagos-validos-beta?plaza=10&servicio=2&foco=todos&q=101-1-16')
	assert.equal(rutaDeCuenta('pagos', { ...base, abierta: '?plaza=10&servicio=2&desde=2026-07-01&hasta=2026-07-31&dias=90&procesos=1&foco=listos&cuenta=X&g=Y' }),
		'/pagos-validos-beta?plaza=10&servicio=2&desde=2026-07-01&hasta=2026-07-31&dias=90&procesos=1&foco=todos&q=101-1-16')
	assert.match(rutaDeCuenta('pagos', { ...base, abierta: '?plaza=3&servicio=2&desde=2026-07-01&procesos=1' }), /desde=2026-10-01/)
})

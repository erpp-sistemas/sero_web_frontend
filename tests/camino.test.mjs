import test from 'node:test'
import assert from 'node:assert/strict'
import { anteriorDe, nombreDePantalla, registrar } from '../src/hooks/camino.js'

// Recorre una lista de pasos como lo haría el navegador y devuelve el camino y el número del último.
const andar = (pasos) => {
	let camino = {}
	let idx = -1
	for (const [pathname, extra = {}] of pasos) {
		const tipo = extra.tipo ?? 'PUSH'
		if (tipo === 'PUSH') idx += 1
		camino = registrar(camino, idx, { pathname, tipo, desdeMenu: extra.menu })
	}
	return { camino, idx }
}

test('nombres reales de las pantallas', () => {
	assert.equal(nombreDePantalla('/cuenta/101-1-275695'), 'a la cuenta 101-1-275695')
	assert.equal(nombreDePantalla('/tablero/gerente'), 'al Tablero de Gerente')
	assert.equal(nombreDePantalla('/operacion/posiciones'), 'a Posiciones de predios')
	assert.equal(nombreDePantalla('/account-details'), null)
})

test('encadenado: Dirección, Gerente, ficha, Pagos válidos y tres regresos', () => {
	const { camino, idx } = andar([
		['/tablero/direccion', { menu: true }], ['/tablero/gerente'], ['/cuenta/1'], ['/pagos-validos-beta'],
	])
	const uno = anteriorDe(camino, idx)
	assert.deepEqual([uno.delta, uno.nombre], [-1, 'a la cuenta 1'])
	const dos = anteriorDe(camino, idx + uno.delta)
	assert.deepEqual([dos.delta, dos.nombre], [-1, 'al Tablero de Gerente'])
	const tres = anteriorDe(camino, idx + uno.delta + dos.delta)
	assert.deepEqual([tres.delta, tres.nombre], [-1, 'al Tablero de Dirección'])
	assert.equal(anteriorDe(camino, 0), null)
})

test('los pasos dentro de la misma pantalla se saltan', () => {
	const { camino, idx } = andar([['/tablero/gerente'], ['/operacion/posiciones'], ['/operacion/posiciones'], ['/operacion/posiciones']])
	assert.deepEqual([anteriorDe(camino, idx).delta, anteriorDe(camino, idx).pathname], [-3, '/tablero/gerente'])
})

test('por el menú no hay regreso, ni después de ajustar la dirección', () => {
	const { camino, idx } = andar([['/tablero/gerente'], ['/operacion', { menu: true }], ['/operacion', { tipo: 'REPLACE' }], ['/operacion']])
	assert.equal(anteriorDe(camino, idx), null)
})

test('entrar directo no inventa de dónde se viene', () => {
	const camino = registrar({ 0: { pathname: '/operacion', menu: false, y: 9 }, 1: { pathname: '/usuarios', menu: false, y: 0 } }, 0, { pathname: '/cuenta/1', tipo: 'POP' })
	assert.equal(anteriorDe(camino, 0), null)
	assert.equal(camino[1], undefined) // lo que había adelante ya no existe
})

test('al volver se conserva la altura guardada', () => {
	const { camino } = andar([['/tablero/gerente'], ['/cuenta/1']])
	camino[0].y = 840
	assert.equal(registrar(camino, 0, { pathname: '/tablero/gerente', tipo: 'POP' })[0].y, 840)
	assert.equal(registrar(camino, 0, { pathname: '/tablero/gerente', tipo: 'REPLACE' })[0].y, 840)
})

test('abrir un panel no mueve la pantalla y se recuerda como capa, aunque cambie la dirección', () => {
	const { camino } = andar([['/tablero/gerente'], ['/cuenta/1']])
	camino[1].y = 520
	const abierto = registrar(camino, 2, { pathname: '/cuenta/1', tipo: 'PUSH', capa: true })
	assert.deepEqual([abierto[2].y, abierto[2].capa], [520, true])
	const ajustado = registrar(abierto, 2, { pathname: '/cuenta/1', tipo: 'REPLACE' })
	assert.equal(ajustado[2].capa, true)
	assert.equal(registrar(abierto, 2, { pathname: '/usuarios', tipo: 'REPLACE' })[2].capa, false)
	assert.deepEqual([anteriorDe(abierto, 2).delta, anteriorDe(abierto, 2).pathname], [-2, '/tablero/gerente'])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { dondeFunciona, sinPagosValidos } from '../src/scenes/fichas-beta/textos.js'

const morelia = { plaza: 'Morelia', servicio: 'Regularización predial' }

test('dónde funciona: uno, varios o ninguno', () => {
	assert.equal(dondeFunciona([morelia]), 'Por ahora solo funciona con Regularización predial de Morelia. Para usarla, elige esa plaza y ese servicio en el menú.')
	assert.equal(dondeFunciona([morelia, { plaza: 'Zinacantepec', servicio: 'Regularización agua' }]), 'Por ahora funciona con Regularización predial de Morelia y con Regularización agua de Zinacantepec. Para usarla, elige una de esas en el menú.')
	assert.equal(dondeFunciona([]), '')
})

test('mes con pagos y ninguno válido', () => {
	assert.equal(sinPagosValidos(1250, 60), 'Hay 1,250 pagos cargados de ese mes, pero ninguno llegó dentro de los 60 días después de una visita de los procesos elegidos. Puedes cambiar los días o los procesos arriba.')
	assert.equal(sinPagosValidos(1, 90), 'Hay 1 pago cargado de ese mes, pero no llegó dentro de los 90 días después de una visita de los procesos elegidos. Puedes cambiar los días o los procesos arriba.')
	assert.match(sinPagosValidos(3, 1), /dentro de 1 día después/)
})

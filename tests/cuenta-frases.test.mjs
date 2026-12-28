// S22-g: frases de Información de la cuenta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { enFrases, frasePagos } from '../src/scenes/cuenta-beta/frases.js'

const pagos = (...estados) => estados.map((estado) => ({ estado }))

test('un solo pago dice por qué no cuenta', () => {
	assert.equal(frasePagos({ total: 1, validos: 0, dias: 60, pagos: pagos('sin_gestion') }), 'Tiene 1 pago y no cuenta: no hubo visita antes')
	assert.equal(frasePagos({ total: 1, validos: 0, dias: 60, pagos: pagos('posterior') }), 'Tiene 1 pago y no cuenta: la visita fue después')
	assert.equal(frasePagos({ total: 1, validos: 0, dias: 60, pagos: pagos('fuera_de_rango') }), 'Tiene 1 pago y no cuenta: la visita fue más de 60 días antes')
	assert.equal(frasePagos({ total: 1, validos: 1, dias: 120, pagos: pagos('listo') }), 'Tiene 1 pago y cuenta, con 120 días de validez')
})

test('varios pagos: todos, ninguno o una parte', () => {
	assert.equal(frasePagos({ total: 3, validos: 3, dias: 60, pagos: pagos('listo', 'listo', 'incompleto') }), 'Tiene 3 pagos y todos cuentan, con 60 días de validez')
	assert.equal(frasePagos({ total: 2, validos: 0, dias: 60, pagos: pagos('sin_gestion', 'sin_gestion') }), 'Tiene 2 pagos y ninguno cuenta: no hubo visita antes')
	assert.equal(frasePagos({ total: 2, validos: 0, dias: 60, pagos: pagos('sin_gestion', 'posterior') }), 'Tiene 2 pagos y ninguno cuenta, con 60 días de validez')
	assert.equal(frasePagos({ total: 4, validos: 1, dias: 60, pagos: pagos('listo', 'posterior', 'posterior', 'posterior') }), 'De sus 4 pagos cuenta 1, con 60 días de validez')
})

test('las frases seguidas no repiten puntos ni dejan vacíos', () => {
	assert.equal(enFrases(['La hizo Ana', null, 'Pagó antes.', '']), 'La hizo Ana. Pagó antes')
})

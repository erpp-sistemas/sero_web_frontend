// S18 Fichas (beta), rediseño etapa 1: en qué va el mes y qué sigue.
import test from 'node:test'
import assert from 'node:assert/strict'
import { accionDe, conQueSeCuenta, diaDe, estadoDePasos, mesInicial, pasoQueSigue, queCambiaria, queLeFalta, queSigue, todasDelMes } from '../src/scenes/fichas-beta/pasos.js'

const mes = ({ listas = 220, faltan = 12, sin = 220, ya = 0, entregas = [] } = {}) => ({
	conteos: { listas: { fichas: listas, monto: 10.1 }, incompletas: { fichas: faltan, monto: 20.2 }, ya_entregadas: { fichas: ya, monto: ya ? 5 : 0 }, sin_revisar: sin }, entregas,
})
const entrega = (estado) => ({ estado, cerrada_en: '2026-11-05T10:00:00', creado_en: '2026-11-04T10:00:00' })
const textos = (d) => Object.values(estadoDePasos(d)).map((x) => x.texto)

test('abre con el último mes terminado que no se ha entregado, entre los seis más recientes', () => {
	const m = (x, e = null) => ({ mes: x, entregado_en: e })
	const seis = [m('2026-11'), m('2026-10'), m('2026-09', 'actual')]
	assert.equal(mesInicial(seis, '2026-11-20'), '2026-10') // noviembre todavía no termina
	assert.equal(mesInicial([m('2026-09', 'actual'), m('2026-08', 'aqui')], '2026-11-20'), '2026-09')
	assert.equal(mesInicial([...['11', '10', '09', '08', '07', '06'].map((x) => m(`2026-${x}`, 'aqui')), m('2026-05')], '2026-12-20'), '2026-11')
	assert.equal(mesInicial([], '2026-11-20'), null)
})

test('sigue el primer paso con algo pendiente', () => {
	assert.equal(pasoQueSigue(mes()), 'completar')
	assert.equal(pasoQueSigue(mes({ faltan: 0 })), 'revisar')
	assert.equal(pasoQueSigue(mes({ faltan: 0, sin: 0 })), 'generar')
	assert.equal(pasoQueSigue(mes({ entregas: [entrega('generando')] })), 'generar')
	assert.equal(pasoQueSigue(mes({ entregas: [entrega('cerrada')] })), 'entregar') // aunque hayan quedado fichas fuera
	assert.equal(pasoQueSigue(mes({ entregas: [entrega('cancelada')] })), 'completar')
	assert.equal(queSigue(mes()), 'Sigue: completar las 12 fichas a las que les falta algo.')
	assert.equal(queSigue(mes({ faltan: 1 })), 'Sigue: completar la ficha a la que le falta algo.')
	assert.equal(queSigue(mes({ faltan: 0, sin: 0, listas: 1 })), 'Sigue: generar la ficha que está lista.')
})

test('lo que dice cada paso', () => {
	assert.deepEqual(textos(mes({ sin: 40 })), ['Faltan 12', 'Revisadas 180 de 220', 'Todavía no', 'Todavía no'])
	assert.deepEqual(textos(mes({ faltan: 0, listas: 0, sin: 0, ya: 220, entregas: [entrega('cerrada')] })).slice(0, 2), ['Nada pendiente', 'Nada pendiente'])
	assert.equal(textos(mes({ listas: 1, ya: 200, entregas: [entrega('cerrada')] }))[2], 'Falta 1') // se completó una después de la entrega
	assert.equal(textos(mes({ listas: 0, sin: 0, entregas: [entrega('cerrada')] }))[2], `Generadas el ${diaDe('2026-11-05')}`)
	assert.equal(diaDe('2026-11-05T10:00:00', '2026-12-01'), '5 de noviembre')
	assert.equal(diaDe('2026-11-05T10:00:00', '2027-01-01'), '5 de noviembre de 2026')
	assert.deepEqual(todasDelMes(mes({ ya: 3 })), { fichas: 235, monto: 35.3, pendientes: 232 })
})

test('con qué se cuenta y qué cambiaría', () => {
	assert.equal(conQueSeCuenta({ dias: 120, procesos: ['A', 'B'], todos: true }), 'Cuentan los pagos hechos hasta 120 días después de la visita.')
	assert.equal(conQueSeCuenta({ dias: 1, procesos: ['Carta invitación'], todos: false }), 'Cuentan los pagos hechos hasta 1 día después de una visita de Carta invitación.')
	const pesos = (n) => `$${n}`
	const antes = { dias: 120, procesos: [1, 17] }
	assert.equal(queCambiaria({ antes, nueva: { ...antes, dias: 90 }, hoy: { fichas: 6, monto: 400 }, seria: { fichas: 1, monto: 200 }, pesos, ya: true }), `Con 90 días quedaría 1 ficha por generar, por ${pesos(200)}. Hoy quedan 6 por ${pesos(400)}.`)
	const con = (nueva) => queCambiaria({ antes, nueva, hoy: { fichas: 232, monto: 400 }, seria: { fichas: 152, monto: 200 }, pesos })
	assert.equal(con({ dias: 60, procesos: [1, 17] }), 'Con 60 días serían 152 fichas por $200. Hoy son 232 por $400.')
	assert.equal(con({ dias: 120, procesos: [1] }), 'Con esos procesos serían 152 fichas por $200. Hoy son 232 por $400.')
	assert.equal(con({ dias: 60, procesos: [1] }), 'Con 60 días y esos procesos serían 152 fichas por $200. Hoy son 232 por $400.')
})

test('cada ficha trae su acción', () => {
	assert.equal(accionDe(['fachada', 'evidencia']).texto, 'Agregar las fotos')
	assert.equal(accionDe(['evidencia', 'ubicacion']).texto, 'Agregar evidencia')
	assert.equal(accionDe(['ubicacion']).texto, 'Poner la ubicación')
	assert.equal(accionDe([]), null)
	assert.equal(queLeFalta(['fachada', 'evidencia']), 'Foto de fachada y foto de evidencia')
})

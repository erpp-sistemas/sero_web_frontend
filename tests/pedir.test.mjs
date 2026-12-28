// S22-b: "¿Qué le pasó a…?": solo las respuestas y horas que hacen falta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { cambiosDe, fraseDe, respuestas } from '../src/scenes/asistencia/componentes/pedir.js'

const D = '2026-11-17'
const dia = (x) => ({ entrada: null, comida_inicio: null, comida_fin: null, salida: null, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, `${D}T${v}:00`])) })
const claves = (v, otro) => respuestas(v, otro).map((r) => r.clave)

test('sin nada registrado: no se ofrece "hora equivocada"', () => assert.deepEqual(claves(dia({})), ['puntas', 'entrada', 'salida', 'fallo', 'comida', 'otra']))
test('con entrada: primero la salida que falta', () => assert.deepEqual(claves(dia({ entrada: '08:01' })), ['salida', 'fallo', 'comida', 'hora_mal', 'otra']))
test('todo registrado: solo la hora equivocada u otra cosa', () => assert.deepEqual(claves(dia({ entrada: '08:01', comida_inicio: '14:00', comida_fin: '15:00', salida: '17:00' })), ['hora_mal', 'otra']))
test('la comida pide solo lo que falta', () => assert.deepEqual(respuestas(dia({ entrada: '08:01', comida_inicio: '14:00' })).find((r) => r.clave === 'comida').campos, ['comida_fin']))
test('en primera persona y en nombre de alguien', () => {
	assert.equal(respuestas(dia({ entrada: '08:01' }))[0].texto, 'Se me olvidó checar la salida')
	assert.equal(respuestas(dia({ entrada: '08:01' }), true)[0].texto, 'Se le olvidó checar la salida')
})
test('solo se envía lo que cambia', () => {
	const v = dia({ entrada: '08:01' })
	assert.deepEqual(cambiosDe(['entrada'], { entrada: '08:01' }, v), {})
	assert.deepEqual(cambiosDe(['entrada', 'salida'], { entrada: '08:01', salida: '17:30' }, v), { salida: '17:30' })
	assert.deepEqual(cambiosDe(['entrada'], { entrada: '07:50', salida: '17:30' }, v), { entrada: '07:50' })
})
test('la frase que confirma', () => {
	assert.equal(fraseDe({ salida: '17:30' }, '', 'martes 17 de noviembre'), 'Vas a pedir que tu salida del martes 17 de noviembre quede a las 17:30.')
	assert.equal(fraseDe({ comida_fin: '15:00' }, 'Alma', 'martes 17 de noviembre'), 'Vas a pedir que el regreso de comer de Alma del martes 17 de noviembre quede a las 15:00.')
	assert.equal(fraseDe({ entrada: '08:05', salida: '17:30' }, 'Alma', 'martes 17 de noviembre'), 'Vas a pedir que el martes 17 de noviembre de Alma quede así: entrada a las 08:05 y salida a las 17:30.')
	assert.equal(fraseDe({}, 'Alma', 'x'), '')
})

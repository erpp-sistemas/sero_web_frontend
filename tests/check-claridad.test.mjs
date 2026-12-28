import assert from 'node:assert/strict'
import test from 'node:test'
import { revisar } from '../scripts/check-claridad.mjs'

const que = (t) => revisar(t).map((h) => h.que)

test('avisa de símbolos y abreviaturas en textos y en JSX', () => {
	assert.deepEqual(que("const t = '4 min · 23 >45 min'"), ['·', 'comparación'])
	assert.deepEqual(que('<span>máx. 6 min</span>'), ['abreviatura'])
	assert.deepEqual(que('const t = `▲ ${n}% más`'), ['símbolo'])
	assert.deepEqual(que("const t = '5.6 h'"), ['horas'])
})

test('avisa de separadores como "/" y ">"', () => {
	assert.deepEqual(que('<b>{a} / {b}</b>'), ['/'])
	assert.deepEqual(que("const t = 'Plaza > Servicio'"), ['>'])
	assert.deepEqual(que("const sx = { gridColumn: '1 / -1' }"), [])
})

test('no se confunde con código, comentarios ni frases bien escritas', () => {
	assert.deepEqual(que('if (n > 45) x() // prom. · máx.'), [])
	assert.deepEqual(que("const t = 'Tarda 4 minutos entre visitas'"), [])
	assert.deepEqual(que("const t = '23 esperas de más de 45 minutos. Subió las fotos a las 17:08'"), [])
	assert.deepEqual(que('<b>Ver todo ›</b>'), [])
})

test('el · sí separa nombres', () => {
	assert.deepEqual(que('<E eyebrow="Inicio · beta" />'), [])
	assert.deepEqual(que("const t = 'Pide el permiso “Gerente (beta) · Ver”.'"), [])
	assert.deepEqual(que("const lugar = [plaza, servicio].join(' · ') // claridad: nombres"), [])
	assert.deepEqual(que("const t = [a, b].join(' · ')"), ['·'])
})

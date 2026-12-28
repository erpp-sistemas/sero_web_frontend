import assert from 'node:assert/strict'
import test from 'node:test'
import { fraseComparacion, fraseGente, fraseVisitas, unir } from '../src/scenes/inicio/frases.js'

const i = { asignados: 16, trabajando: 5, sin_entrada: 1, sin_visitas: 3, sin_actividad: 7, trabajaron: 12, no_trabajaron: 1, visitas: 45, pct_completas: 80 }

test('el equipo en una frase, sin los grupos en cero', () => {
	assert.equal(unir(['a', 'b', 'c']), 'a, b y c')
	assert.equal(fraseGente({ enCurso: true, indicadores: i, aunNoEntran: 0 }), 'De 16 gestores, 5 están trabajando, 1 no ha marcado entrada, 3 todavía no hacen visitas y 7 no tienen actividad.')
	assert.equal(fraseGente({ enCurso: true, inhabil: true, indicadores: { ...i, trabajando: 1 } }), 'De 16 gestores, 1 está trabajando.')
	assert.equal(fraseGente({ enCurso: false, indicadores: i }), 'De 16 gestores, 12 trabajaron y 1 no trabajó.')
})

test('visitas y comparación en frases', () => {
	assert.equal(fraseVisitas({ enCurso: true, indicadores: i }), 'Llevan 45 visitas y el 80% están completas.')
	assert.equal(fraseVisitas({ enCurso: true, indicadores: { ...i, visitas: 324, pct_completas: null } }), 'Llevan 324 visitas.')
	assert.equal(fraseComparacion({ mes: '2026-10', monto: 89, anterior: 100, contra: 'septiembre' }), 'Octubre tuvo 11% menos que septiembre.')
	assert.equal(fraseComparacion({ mes: '2026-11', monto: 100, anterior: 100, contra: 'octubre al mismo día' }), 'Noviembre lleva lo mismo que octubre al mismo día.')
	assert.equal(fraseComparacion({ mes: '2026-10', monto: 5, anterior: 0, contra: 'septiembre' }), 'Sin pagos en septiembre para comparar.')
})

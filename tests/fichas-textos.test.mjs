import test from 'node:test'
import assert from 'node:assert/strict'
import { conQueSeCompara, dondeFunciona, faltaEnFormato, frasesDeFormato, sinPagosValidos } from '../src/scenes/fichas-beta/textos.js'

const morelia = { plaza: 'Morelia', servicio: 'Regularización predial' }

test('dónde funciona: uno, varios o ninguno', () => {
	assert.equal(dondeFunciona([morelia]), 'Por ahora solo funciona con Regularización predial de Morelia. Para usarla, elige esa plaza y ese servicio en el menú.')
	assert.equal(dondeFunciona([morelia, { plaza: 'Zinacantepec', servicio: 'Regularización agua' }]), 'Por ahora funciona con Regularización predial de Morelia y con Regularización agua de Zinacantepec. Para usarla, elige una de esas en el menú.')
	assert.equal(dondeFunciona([]), '')
})

test('comparar: con qué, o el motivo real de que no se pueda', () => {
	assert.equal(conQueSeCompara('actual'), 'Entregado con el sistema anterior')
	assert.match(conQueSeCompara('aqui'), /^Se entregó con esta pantalla/)
	assert.match(conQueSeCompara(null), /todavía no hay una entrega de este mes/)
})

test('mes con pagos y ninguno válido', () => {
	assert.equal(sinPagosValidos(1250, 60), 'Hay 1,250 pagos cargados de ese mes, pero ninguno llegó dentro de los 60 días después de una visita de los procesos elegidos. Puedes cambiar los días o los procesos arriba.')
	assert.equal(sinPagosValidos(1, 90), 'Hay 1 pago cargado de ese mes, pero no llegó dentro de los 90 días después de una visita de los procesos elegidos. Puedes cambiar los días o los procesos arriba.')
	assert.match(sinPagosValidos(3, 1), /dentro de 1 día después/)
})

const BASE = { firmas: [], renglones: 'pago', descripcion: 'no', total: false, valor_catastral: true, empresa: 'ERPP', titulo: 'Ficha', pie: 'Morelia', pagina: '', calidad: null }
const firma = (nombre, lado) => ({ nombre, puesto: 'Tesorería', lado })
test('un formato se cuenta en frases completas', () => {
	assert.deepEqual(frasesDeFormato(BASE, 'C'), ['No lleva firmas.', 'Cada pago sale en su renglón.', 'No sale la descripción del pago.', 'No sale el total pagado.', 'Sale el valor catastral.', 'Arriba dice “ERPP” y “Ficha”.', 'Abajo dice “Morelia”.', 'Las fotos salen con la calidad del servidor, que hoy es media.'])
	const otro = frasesDeFormato({ ...BASE, firmas: [firma('A', 'izquierda'), firma('B', 'derecha')], renglones: 'uno', descripcion: 'conceptos', total: true, valor_catastral: false, pie: '', calidad: 'A' }, 'C')
	assert.equal(otro[0], 'Lleva dos firmas: A, Tesorería, a la izquierda; y B, Tesorería, a la derecha.')
	assert.deepEqual(otro.slice(6), ['Abajo no lleva texto propio.', 'Las fotos salen en calidad alta.'])
	assert.match(frasesDeFormato(null, 'C')[0], /^Es la ficha de siempre/)
})
test('no se guarda un formato a medias', () => {
	const falta = (c, motivo = 'Lo pidió el municipio') => faltaEnFormato({ opciones: { ...BASE, ...c }, motivo })
	assert.equal(falta({}), '')
	assert.match(falta({ firmas: [{ ...firma('A', 'izquierda'), puesto: ' ' }] }), /nombre y el puesto/)
	assert.match(falta({ firmas: [firma('A', 'izquierda'), firma('B', 'izquierda')] }), /mismo lado/)
	assert.match(falta({ titulo: ' ' }), /título/)
	assert.match(falta({}, 'x'), /por qué cambia/)
})

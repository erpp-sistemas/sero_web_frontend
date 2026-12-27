// S21-c: la ayuda en Ctrl+K (banco de preguntas) y a quién le salen las Novedades.
import test from 'node:test'
import assert from 'node:assert/strict'
import { textoDeCuenta } from '../src/components/armazon/buscador.js'
import { buscarAyuda, esPregunta, hayQueBuscar, indiceDe, raiz } from '../src/ayuda/buscar.js'
import contenido from '../src/ayuda/contenido/asignacion.js'
import { MODULOS } from '../src/ayuda/indice.js'
import { DIAS, NOVEDADES, hoyEnMexico, novedadesDe, vigente } from '../src/ayuda/novedades.js'
import { tareasDe } from '../src/ayuda/reglas.js'
import { revisarNovedades } from '../scripts/check-ayuda.mjs'

const con = (...p) => { const s = new Set(p); return (x) => s.has(x) }
const LEER = 'asignacion_beta.read'
const todo = () => true
const indice = indiceDe(MODULOS, { asignacion: contenido }, todo)
const claves = (texto, i = indice) => buscarAyuda(i, texto).map((r) => r.tarea)
const sinAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')

test('la misma palabra con otra terminación o sin acento es la misma', () => {
	assert.equal(new Set(['asigno', 'asignar', 'asigne', 'asigna', 'asignacion', 'asignaciones', 'asignadas', 'asignarle'].map(raiz)).size, 1)
	for (const [a, b] of [['muevo', 'mover'], ['deshago', 'deshacer'], ['equivoque', 'equivocar'], ['quito', 'quitarle'], ['doy', 'darle'], ['cuentas', 'cuenta']]) assert.equal(raiz(a), raiz(b), `${a} ${b}`)
})
test('cada tarea sale entre las tres primeras con todas sus formas de preguntarla', () => {
	for (const t of contenido.tareas) {
		for (const f of [t.titulo, ...t.preguntas]) {
			const sin = sinAcentos(f)
			for (const v of [f, sin, sin.toUpperCase(), `como ${f}`, `¿Cómo puedo ${f.toLowerCase()}?`, `quiero ${sin}`]) assert.ok(claves(v).includes(t.clave), `${t.clave} no sale con "${v}": ${claves(v)}`)
		}
	}
})
test('preguntas como las escribe una persona: la suya va primero', () => {
	const banco = {
		asignar: ['como asigno cuentas', 'cómo asigno 20 cuentas', 'como reparto cuentas', 'como le doy cuentas a un gestor', 'subir excel', 'asignar', 'como asig'],
		reasignar: ['como paso cuentas a otro gestor', 'como muevo las cuentas', 'renuncio un gestor', 'como reasigno'],
		quitar: ['como le quito cuentas a un gestor', 'como dejo sin gestor una cuenta', 'desasignar', 'como quito'],
		'quien-tiene-lugar': ['quien tiene menos carga', 'para cuantos dias tiene', 'quién se quedó sin cuentas'],
		deshacer: ['como deshago una asignacion', 'me equivoque', 'asigné mal, como lo deshago'],
	}
	for (const [tarea, preguntas] of Object.entries(banco)) for (const p of preguntas) assert.equal(claves(p)[0], tarea, `"${p}" → ${claves(p)}`)
})
test('lo que no es de la ayuda no contesta nada', () => {
	for (const t of ['como borro una foto', 'como cambio mi contraseña', 'como subo fotos', 'usuarios', 'hoy en campo', 'fotos', 'pagos validos', 'inventario', 'mapa de plazas', 'asistencia', '101-1-16', 'como', 'como a', '']) {
		assert.deepEqual(claves(t), [], t)
	}
	assert.equal(hayQueBuscar('como'), false)
	assert.equal(hayQueBuscar('como borro una foto'), true)
})
test('solo las tareas que la persona puede hacer, de módulos que ve', () => {
	const lectura = indiceDe(MODULOS, { asignacion: contenido }, con(LEER))
	assert.deepEqual(lectura.map((t) => t.tarea), ['quien-tiene-lugar'])
	assert.deepEqual(claves('como asigno cuentas', lectura), [])
	assert.deepEqual(indiceDe(MODULOS, { asignacion: contenido }, con()), [])
	assert.deepEqual(indiceDe(MODULOS, {}, todo), [])
})
test('el panel abre con la respuesta primero, si puede hacerla', () => {
	const r = tareasDe(contenido.tareas, todo, '?vista=movimientos', 'quitar')
	assert.equal(r.abierta, 'quitar')
	assert.equal(r.tareas[0].clave, 'quitar')
	assert.equal(tareasDe(contenido.tareas, con(LEER), '', 'quitar').abierta, null)
})
test('cuándo parece pregunta', () => {
	for (const t of ['como asigno', '¿asignar?', 'donde veo la carga', 'quien tiene menos', 'quiero quitar cuentas', 'me equivoqué']) assert.equal(esPregunta(t), true, t)
	for (const t of ['usuarios', 'asignacion', 'hoy en campo', '101-1-16', 'comodato']) assert.equal(esPregunta(t), false, t)
})
test('una pregunta o una frase con número no se busca como cuenta', () => {
	for (const t of ['como asigno 20 cuentas', 'cómo asigno 20', 'asignar 20 cuentas', 'puedo pasar 5', '¿101?', 'cuentas de 2025']) assert.equal(textoDeCuenta(t), null, t)
	for (const t of ['101-1-16', '1011', 'A-1234', 'AB 1234', 'MZ 12 LT 4']) assert.equal(textoDeCuenta(t), t, t)
})

const visto = (extra = {}) => ({ recorridos: true, visto: { 'recorrido:asignacion': { version: 1, estado: 'terminado' }, ...extra } })
const nueva = [{ clave: 'n1', modulo: 'asignacion', fecha: '2026-12-26', titulo: 'T', texto: 'Texto.' }]
const salen = (cambios = {}) => novedadesDe({ novedades: nueva, modulos: MODULOS, tiene: con(LEER), estado: visto(), recientes: [], hoy: '2026-12-27', ...cambios })

test('Novedades: a quien ve el módulo y ya lo había usado', () => {
	assert.deepEqual(salen().map((n) => [n.clave, n.nombre, n.leida]), [['n1', 'Asignación', false]])
	assert.deepEqual(salen({ tiene: con() }), [], 'sin permiso')
	assert.deepEqual(salen({ estado: null }), [], 'sin saber qué ha visto')
	assert.deepEqual(salen({ estado: { recorridos: true, visto: {} }, recientes: ['/asignacion'] }), [], 'no lo conoce: le toca el recorrido')
	assert.deepEqual(salen({ estado: visto({ 'novedad:n1-no-aplica': { version: 1, estado: 'leida' } }) }), [], 'contestó su primer recorrido ya con la novedad publicada')
	assert.equal(salen({ estado: { recorridos: false, visto: {} }, recientes: ['/asignacion'] }).length, 1, 'sin recorridos, pero lo usa')
	assert.deepEqual(salen({ estado: { recorridos: false, visto: {} }, recientes: ['/operacion'] }), [])
})
test('Novedades: leída deja de sumar y a los 14 días se retira', () => {
	assert.equal(salen({ estado: visto({ 'novedad:n1': { version: 1, estado: 'leida' } }) })[0].leida, true)
	assert.equal(salen({ hoy: '2027-01-08' }).length, 1)
	assert.deepEqual(salen({ hoy: '2027-01-09' }), [])
	assert.equal(DIAS, 14)
	assert.equal(vigente({ fecha: '2026-12-26' }, '2026-12-25'), true, 'publicada con la fecha de mañana')
})
test('"hoy" es el de México, no el del reloj en UTC', () => {
	assert.equal(hoyEnMexico(new Date('2026-12-27T03:00:00Z')), '2026-12-26')
	assert.equal(hoyEnMexico(new Date('2026-12-27T12:00:00Z')), '2026-12-27')
})
test('las novedades publicadas están bien escritas', () => {
	const tareas = { asignacion: contenido.tareas.map((t) => t.clave) }
	assert.deepEqual(revisarNovedades(NOVEDADES, tareas), [])
	const mal = revisarNovedades([{ clave: 'Mala', modulo: 'x', fecha: 'mañana', titulo: 'El endpoint', texto: 'a'.repeat(121), tarea: 'no' }, nueva[0], nueva[0]], tareas)
	for (const que of [/mal escrita/, /no tiene ayuda/, /la fecha/, /no existe/, /técnica/, /120/, /repetida/]) assert.ok(mal.some((x) => que.test(x)), `${que}: ${mal}`)
})

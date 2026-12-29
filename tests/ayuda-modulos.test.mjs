// S21: la ayuda de todos los módulos en Ctrl+K: cada tarea se encuentra, sin permiso no sale, y las preguntas comunes llevan a su respuesta.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarAyuda, indiceDe } from '../src/ayuda/buscar.js'
import { MODULOS } from '../src/ayuda/indice.js'
import { NOVEDADES, vigente } from '../src/ayuda/novedades.js'
import { revisarNovedades } from '../scripts/check-ayuda.mjs'

const CONTENIDOS = Object.fromEntries(await Promise.all(MODULOS.map(async (m) => [m.modulo, (await m.cargar()).default])))
const todo = () => true
const indice = indiceDe(MODULOS, CONTENIDOS, todo)
const nombres = (r) => r.map((x) => `${x.modulo}/${x.tarea}`)
const sinAcentos = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')

test('los módulos del índice tienen recorrido y tareas', () => {
	for (const m of MODULOS) {
		const c = CONTENIDOS[m.modulo]
		assert.ok(c.recorrido.length && c.tareas.length && c.queEs, m.modulo)
		assert.equal(new Set(c.tareas.map((t) => t.clave)).size, c.tareas.length, `${m.modulo}: claves repetidas`)
		for (const t of c.tareas) assert.ok(t.preguntas.length >= 3 && t.pasos.length >= 1 && t.pasos.length <= 6, `${m.modulo}/${t.clave}`)
	}
})

test('cada tarea se encuentra con su título y sus preguntas', () => {
	const faltan = []
	for (const [modulo, c] of Object.entries(CONTENIDOS)) {
		for (const tarea of c.tareas) {
			for (const f of [tarea.titulo, ...tarea.preguntas]) {
				for (const v of [f, sinAcentos(f).toUpperCase()]) {
					const r = buscarAyuda(indice, v)
					if (!r.some((x) => x.modulo === modulo && x.tarea === tarea.clave)) faltan.push(`${modulo}/${tarea.clave} con "${v}" → ${nombres(r)}`)
				}
			}
		}
	}
	assert.deepEqual(faltan, [])
})

test('sin permisos no sale ninguna respuesta', () => {
	assert.deepEqual(indiceDe(MODULOS, CONTENIDOS, () => false), [])
})

test('quien solo ve no recibe tareas de cambiar', () => {
	const lectura = new Set(MODULOS.map((m) => m.permiso))
	const solo = indiceDe(MODULOS, CONTENIDOS, (p) => lectura.has(p))
	for (const x of solo) {
		const t = CONTENIDOS[x.modulo].tareas.find((y) => y.clave === x.tarea)
		assert.ok(!t.permiso || [].concat(t.permiso).some((p) => lectura.has(p)), `${x.modulo}/${x.tarea} pide ${t.permiso}`)
	}
})

test('las novedades publicadas están bien escritas', () => {
	const tareas = Object.fromEntries(Object.entries(CONTENIDOS).map(([m, c]) => [m, c.tareas.map((t) => t.clave)]))
	assert.deepEqual(revisarNovedades(NOVEDADES, tareas), [])
})

test('preguntas como las escribe una persona: la suya va primero', () => {
	const banco = {
		'hoy/apoyo': ['quien necesita apoyo'],
		'hoy/dia': ['como veo el dia de un gestor'],
		'desempeno/esperas': ['donde veo las esperas largas'],
		'completar/foto': ['como completo una visita', 'le falta la foto a una visita'],
		'fotos/captura': ['como hago captura rapida'],
		'posiciones/corregir': ['como corrijo la posicion de un predio'],
		'descargas/descargar': ['como descargo las gestiones'],
		'pagos/calcular': ['como calculo un periodo'],
		'pagos/focos': ['que significan los focos'],
		'cuenta/pago': ['por que un pago no es valido'],
		'asistencia/justificar': ['como justifico una falta'],
		'asistencia/aprobar': ['como apruebo una correccion'],
		'usuarios/baja': ['como doy de baja a una persona'],
		'usuarios/alta': ['como doy de alta a una persona'],
		'plazas/checada': ['desde cuando es obligatorio checar'],
		'plazas/comision': ['como capturo la comision'],
		'mi-cuenta/contrasena': ['como cambio mi contraseña'],
		'mi-cuenta/sesiones': ['como cierro mis sesiones'],
		'menu/ordenar': ['como ordeno el menu'],
	}
	const mal = []
	for (const [esperada, preguntas] of Object.entries(banco)) {
		for (const p of preguntas) {
			const r = nombres(buscarAyuda(indice, p))
			if (r[0] !== esperada) mal.push(`"${p}" esperaba ${esperada} → ${r}`)
		}
	}
	assert.deepEqual(mal, [])
})

test('solo quien puede guardar ve las tareas que guardan', () => {
	const con = (...p) => nombres(buscarAyuda(indiceDe(MODULOS, CONTENIDOS, (x) => p.includes(x)), 'como capturo la comision'))
	assert.deepEqual(con('plazas.read', 'tablero_comision.read'), [], 'ver la comisión no es capturarla')
	assert.equal(con('plazas.read', 'rol.superadmin')[0], 'plazas/comision')
	const tareas = (...p) => indiceDe(MODULOS, CONTENIDOS, (x) => p.includes(x)).map((t) => `${t.modulo}/${t.tarea}`)
	assert.ok(!tareas('plazas.read', 'tablero_comision.read').includes('plazas/checada'))
	const ficha = tareas('cuenta_beta.read', 'predio_posicion.read', 'operacion_fotos.read')
	assert.ok(!ficha.includes('cuenta/posicion') && !ficha.includes('cuenta/fotos'), 'con solo ver no se explica cómo cambiar')
})

test('las novedades salen del 4 al 17 de enero de 2027', () => {
	const nueve = ['ayuda-asignacion', 'ayuda-gerente', 'ayuda-direccion', 'asignacion-repartir', 'ayuda-operacion', 'ayuda-pagos', 'ayuda-cuenta', 'ayuda-asistencia', 'ayuda-configuracion']
	const salen = (hoy) => NOVEDADES.filter((n) => nueve.includes(n.clave) && vigente(n, hoy)).length
	assert.deepEqual(['2026-12-29', '2027-01-03', '2027-01-04', '2027-01-17', '2027-01-18'].map(salen), [0, 0, 9, 9, 0])
})

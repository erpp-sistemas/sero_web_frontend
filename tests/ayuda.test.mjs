// S21-a: reglas de la ayuda (qué se ofrece, según permisos y pantalla) y su verificador.
import test from 'node:test'
import assert from 'node:assert/strict'
import contenido from '../src/ayuda/contenido/asignacion.js'
import { MODULOS } from '../src/ayuda/indice.js'
import { alcanza, falta, lugarDe, marcoDe, moduloDe, pasosDe, puntosDe, tareasDe } from '../src/ayuda/reglas.js'
import { revisarModulo, revisarTodo } from '../scripts/check-ayuda.mjs'

const con = (...p) => { const s = new Set(p); return (x) => s.has(x) }
const LEER = 'asignacion_beta.read'
const CREAR = 'asignacion_beta.create'
const MOVER = 'asignacion_beta.update'
const todo = con(LEER, CREAR, MOVER)
const si = () => true

test('el botón sale solo en módulos con ayuda y con su permiso', () => {
	assert.equal(moduloDe(MODULOS, '/asignacion', todo).modulo, 'asignacion')
	assert.equal(moduloDe(MODULOS, '/asignacion', con()), null)
	for (const r of ['/asignacion-manual', '/asignaciones', '/home', '/', '/operacion']) assert.equal(moduloDe(MODULOS, r, todo), null, r)
})
test('los pasos se ajustan a los permisos y a lo que hay en pantalla', () => {
	assert.equal(pasosDe(contenido.recorrido, todo, si).length, 4)
	const lectura = pasosDe(contenido.recorrido, con(LEER), si)
	assert.equal(lectura.length, 3)
	assert.ok(lectura.every((p) => !/reasign|deshac|sin gestor/i.test(p.texto)), 'a quien solo ve no se le ofrece cambiar')
	assert.match(pasosDe(contenido.recorrido, todo, si).at(-1).texto, /deshaces/)
	assert.equal(pasosDe(contenido.recorrido, todo, (m) => m !== 'asignacion-asignar').length, 3)
	assert.deepEqual(pasosDe(contenido.recorrido, todo, (m) => m === 'asignacion-movimientos'), [], 'con uno solo no hay recorrido')
})
test('las tareas: solo las suyas, y primero la de la pestaña donde está', () => {
	const claves = (r) => r.tareas.map((t) => t.clave)
	assert.deepEqual(claves(tareasDe(contenido.tareas, con(LEER), '')), ['quien-tiene-lugar'])
	assert.deepEqual(claves(tareasDe(contenido.tareas, con(LEER, MOVER), '')), ['reasignar', 'quitar', 'quien-tiene-lugar', 'deshacer'])
	assert.equal(tareasDe(contenido.tareas, todo, '').abierta, null)
	const m = tareasDe(contenido.tareas, todo, '?vista=movimientos&pagina=2')
	assert.equal(m.abierta, 'deshacer')
	assert.equal(claves(m)[0], 'deshacer')
	assert.equal(m.tareas.length, 6)
	assert.equal(tareasDe(contenido.tareas, con(LEER), '?vista=movimientos').abierta, null)
	for (const [donde, clave] of [['', 'repartir'], ['&modo=mapa', 'repartir'], ['&modo=lista', 'asignar'], ['&modo=excel', 'asignar']]) assert.equal(tareasDe(contenido.tareas, todo, `?vista=asignar${donde}`).abierta, clave, donde)
})
test('para qué sirve: a quien solo ve no se le habla de cambiar', () => {
	assert.equal(puntosDe(contenido.paraQue, todo).length, 3)
	assert.deepEqual(puntosDe(contenido.paraQue, con(LEER)), [contenido.paraQue[0]])
})
test('alcanza con uno de varios permisos', () => {
	assert.equal(alcanza([CREAR, MOVER], con(MOVER)), true)
	assert.equal(alcanza([CREAR, MOVER], con(LEER)), false)
	assert.equal(alcanza(undefined, con()), true)
})
test('se ofrece una vez por versión, y nunca si no se sabe o si no quiere', () => {
	const m = { modulo: 'asignacion', version: 2 }
	assert.equal(falta({ recorridos: true, visto: {} }, m), true)
	assert.equal(falta({ recorridos: true, visto: { 'recorrido:asignacion': { version: 1, estado: 'terminado' } } }, m), true)
	assert.equal(falta({ recorridos: true, visto: { 'recorrido:asignacion': { version: 2, estado: 'saltado' } } }, m), false)
	assert.equal(falta({ recorridos: false, visto: {} }, m), false)
	assert.equal(falta(null, m), false)
})
test('la tarjeta nunca tapa el control si cabe en otro lado, y nunca se sale de la ventana', () => {
	const ventana = { width: 1280, height: 720 }
	const tarjeta = { width: 360, height: 190 }
	const cruza = (a, b) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height
	for (const m of [
		{ top: 80, left: 300, width: 200, height: 40 }, { top: 650, left: 300, width: 200, height: 40 }, { top: 90, left: 1150, width: 120, height: 36 },
		{ top: 60, left: 20, width: 300, height: 640 }, { top: 60, left: 900, width: 360, height: 640 },
	]) {
		const l = { ...lugarDe(m, tarjeta, ventana), ...tarjeta }
		assert.ok(!cruza(l, m), JSON.stringify([m, l]))
		assert.ok(l.top >= 0 && l.left >= 0 && l.top + 190 <= 720 && l.left + 360 <= 1280, JSON.stringify(l))
	}
	const llena = lugarDe({ top: 60, left: 0, width: 1280, height: 660 }, tarjeta, ventana)
	assert.deepEqual(llena, { top: 518, left: 908 })
	assert.ok(lugarDe(null, tarjeta, ventana).top > 0)
})
test('el marco se recorta a lo que se ve y a su alto máximo', () => {
	const zona = { top: 56, left: 260, width: 1000, height: 660 }
	assert.deepEqual(marcoDe({ top: 100, left: 300, width: 100, height: 40 }, zona, 300), { top: 94, left: 294, width: 112, height: 52 })
	assert.equal(marcoDe({ top: 100, left: 300, width: 900, height: 2000 }, zona, 300).height, 300)
	assert.equal(marcoDe({ top: 900, left: 300, width: 100, height: 40 }, zona, 300), null)
})
test('la ayuda publicada coincide con sus pantallas', async () => {
	for (const m of await revisarTodo()) assert.deepEqual(m.mal, [], m.modulo)
})
test('el verificador detecta lo que se rompe', () => {
	const modulo = { ruta: '/x', permiso: 'x.read', version: 1 }
	const codigo = `puede('x', 'read') data-ayuda="a" data-ayuda="b" data-ayuda="c" <Button>Guardar todo</Button>`
	const app = '<Route path="/x" />'
	const bueno = () => ({
		queEs: 'Algo.', paraQue: ['1', '2', '3'], recorrido: ['a', 'b', 'c'].map((marca) => ({ marca, titulo: 'T', texto: 'Texto.' })),
		tareas: [{ clave: 't', titulo: 'Tarea', donde: [{ marca: 'a', texto: 'Aquí.' }], preguntas: ['1', '2', '3'], pasos: ['Toca “Guardar todo”.'] }],
	})
	assert.deepEqual(revisarModulo(modulo, bueno(), codigo, app), [])
	const rompe = (que, cambio) => {
		const c = bueno()
		cambio(c)
		const mal = revisarModulo(modulo, c, codigo, app)
		assert.ok(mal.some((x) => que.test(x)), `${que}: ${mal}`)
	}
	rompe(/no está escrito así/, (c) => { c.tareas[0].pasos = ['Toca “Guardar”.'] })
	const armado = { 'Guardar…': ['`${verbo} ${n}`'] }
	const conArmado = bueno()
	conArmado.tareas[0].pasos = ['Toca “Guardar…”.']
	assert.deepEqual(revisarModulo(modulo, conArmado, `${codigo} {\`\${verbo} \${n}\`}`, app, armado), [])
	assert.ok(revisarModulo(modulo, conArmado, codigo, app, armado).some((x) => /ya no se arma así/.test(x)))
	rompe(/marca z no está/, (c) => { c.recorrido[0].marca = 'z' })
	rompe(/ninguna ayuda la usa/, (c) => { c.recorrido = c.recorrido.slice(0, 2) })
	rompe(/no usa el permiso/, (c) => { c.tareas[0].permiso = 'x.delete' })
	rompe(/letras/, (c) => { c.recorrido[1].texto = 'a'.repeat(141) })
	rompe(/palabra técnica/, (c) => { c.queEs = 'Lee la base de datos.' })
	rompe(/"beta" es una palabra técnica/, (c) => { c.queEs = 'Es una versión beta.' })
	const conNombre = bueno()
	conNombre.queEs = 'Súbelo en Asignación (beta).'
	assert.deepEqual(revisarModulo(modulo, conNombre, codigo, app), [], 'el nombre del menú sí se puede decir')
	rompe(/formas de preguntarla/, (c) => { c.tareas[0].preguntas = ['1', '1', '1'] })
	rompe(/pasos/, (c) => { c.tareas[0].pasos = Array(7).fill('Uno.') })
	assert.ok(revisarModulo(modulo, bueno(), codigo, '').some((x) => /App\.jsx/.test(x)))
})

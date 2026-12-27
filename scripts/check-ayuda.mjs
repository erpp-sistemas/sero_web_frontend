/* eslint-env node */
// S21: comprueba que la ayuda siga siendo cierta: que los botones que nombra existan igual en la pantalla, que sus marcas, permisos y
// rutas existan, y que siga siendo corta y clara. Uso: npm run check:ayuda
// No ve los cambios de comportamiento (un botón que ahora hace otra cosa) ni los nombres que se cambian en Configuración › Menú.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { MODULOS } from '../src/ayuda/indice.js'
import { NOVEDADES } from '../src/ayuda/novedades.js'
import { archivosDe, huellaDe, leer, sinComentarios } from './ayuda/huella.mjs'

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')
const PUBLICO = path.join(SRC, '..', 'public', 'ayuda')
// Dónde vive la pantalla de cada módulo. Al agregar un módulo a indice.js se agrega aquí.
export const CODIGO = { asignacion: ['scenes/asignacion'], inicio: ['scenes/inicio'], gerente: ['scenes/tableros/gerente'], direccion: ['scenes/tableros/direccion'] }
// Lo que la pantalla toma de otra carpeta: de ahí valen los nombres de botones y los permisos, pero no las marcas.
export const COMPARTIDO = { gerente: ['components/pagos'], direccion: ['components/pagos', 'scenes/tableros/gerente'] }
// Permisos que decide el servidor y la pantalla no pregunta por su nombre.
const DEL_SERVIDOR = { direccion: ['tablero_comision.read'] }
export const carpetasDe = (modulo) => [...(CODIGO[modulo] ?? []), ...(COMPARTIDO[modulo] ?? [])]
// Botones cuyo texto se arma al vuelo (llevan un número): el nombre que usa la ayuda y lo que debe seguir en el código.
export const ARMADOS = { asignacion: { 'Asignar…': ["asignar: 'Asignar'", '`${verbo} ${cuentas(n)}`'] } }

const PROHIBIDAS = /\b(base de datos|json|endpoint|backend|frontend|api|sql|token|cach[eé]|servidor|payload|query|script|id_\w+|\w+_\w+|null|undefined|deploy|lote|beta)\b/i
// “beta” es técnica, salvo en el nombre con que una pantalla sale en el menú.
const NOMBRES_DEL_MENU = ['Asignación (beta)']
const tecnicaEn = (t) => NOMBRES_DEL_MENU.reduce((s, n) => s.replaceAll(n, ''), String(t ?? '')).match(PROHIBIDAS)
const LIMITE = { recorrido: [3, 5], letras: 140, pasos: 6, letrasPaso: 160, preguntas: 3, paraQue: 3 }

const lista = (x) => (x ? [].concat(x) : [])

// codigo: el texto de la pantalla (sin comentarios). app: el de App.jsx. imagenes: los archivos que hay publicados del módulo.
// Devuelve lo que está mal, en frases.
export const revisarModulo = (m, c, codigo, app, armados = {}, imagenes = [], compartido = '') => {
	const escrito = `${codigo}\n${compartido}`
	const mal = []
	const falta = (si, que) => { if (!si) mal.push(que) }
	const textos = []
	const frase = (t, donde, maximo) => {
		falta(typeof t === 'string' && t.trim(), `${donde}: falta el texto`)
		if (typeof t !== 'string') return
		textos.push([t, donde])
		if (maximo) falta(t.length <= maximo, `${donde}: ${t.length} letras, el máximo es ${maximo}`)
	}
	const marcas = new Set([...codigo.matchAll(/(?:data-ayuda=|\bayuda:\s*)["']([a-z0-9-]+)["']/g)].map((x) => x[1]))
	const usadas = new Set()
	const marca = (x, donde) => { usadas.add(x); falta(marcas.has(x), `${donde}: la marca ${x} no está en la pantalla`) }
	const permiso = (x, donde) => lista(x).forEach((p) => {
		const [recurso, accion] = p.split('.')
		falta(DEL_SERVIDOR[m.modulo]?.includes(p) || escrito.includes(`'${p}'`) || escrito.includes(`puede('${recurso}', '${accion}')`), `${donde}: la pantalla no usa el permiso ${p}`)
	})

	falta(app.includes(`path="${m.ruta}"`), `la ruta ${m.ruta} no está en App.jsx`)
	falta(Number.isInteger(m.version) && m.version >= 1, 'la versión debe ser un entero desde 1')
	permiso(m.permiso, 'módulo')
	frase(c.queEs, 'Qué es', LIMITE.letras)
	falta(c.paraQue?.length === LIMITE.paraQue, `Para qué sirve: deben ser ${LIMITE.paraQue} puntos`)
	c.paraQue?.forEach((x, i) => { frase(x.texto ?? x, `Para qué sirve ${i + 1}`, LIMITE.letras); permiso(x.permiso, `Para qué sirve ${i + 1}`) })

	falta(c.recorrido?.length >= LIMITE.recorrido[0] && c.recorrido?.length <= LIMITE.recorrido[1], `Recorrido: deben ser de ${LIMITE.recorrido[0]} a ${LIMITE.recorrido[1]} pasos`)
	c.recorrido?.forEach((p, i) => {
		const donde = `Recorrido, paso ${i + 1}`
		marca(p.marca, donde)
		permiso(p.permiso, donde)
		frase(p.titulo, `${donde}, título`, 40)
		frase(p.texto, donde, LIMITE.letras)
		if (p.conPermiso) {
			permiso(p.conPermiso.permiso, donde)
			frase(p.conPermiso.texto, `${donde}, con permiso`, LIMITE.letras)
		}
	})

	const claves = new Set()
	const fotos = new Set()
	c.tareas?.forEach((t) => {
		const donde = `Tarea ${t.clave}`
		falta(/^[a-z0-9-]+$/.test(t.clave ?? '') && !claves.has(t.clave), `${donde}: clave repetida o mal escrita`)
		claves.add(t.clave)
		permiso(t.permiso, donde)
		frase(t.titulo, `${donde}, título`, 60)
		falta(t.pasos?.length >= 1 && t.pasos.length <= LIMITE.pasos, `${donde}: de 1 a ${LIMITE.pasos} pasos`)
		t.pasos?.forEach((p, i) => frase(p, `${donde}, paso ${i + 1}`, LIMITE.letrasPaso))
		if (t.cuidado) frase(t.cuidado, `${donde}, ten en cuenta`, 180)
		falta(new Set(t.preguntas).size >= LIMITE.preguntas, `${donde}: al menos ${LIMITE.preguntas} formas de preguntarla`)
		falta(t.donde?.length >= 1, `${donde}: falta dónde`)
		t.donde?.forEach((d) => { marca(d.marca, `${donde}, dónde`); frase(d.texto, `${donde}, dónde`, LIMITE.letras) })
		if (t.en) Object.values(t.en).forEach((v) => falta(codigo.includes(`'${v}'`), `${donde}: la pantalla no tiene la pestaña ${v}`))
		t.imagenes?.forEach(({ nombre, alt }) => {
			fotos.add(nombre)
			frase(alt, `${donde}, descripción de ${nombre}`, 160)
			falta(c.fotos?.[nombre], `${donde}: la imagen ${nombre} no se ha generado`)
			for (const tema of ['claro', 'oscuro']) falta(imagenes.includes(`${nombre}.${tema}.webp`), `${donde}: falta el archivo ${nombre}.${tema}.webp`)
		})
	})
	falta(c.tareas?.length >= 1, 'faltan las tareas')

	for (const [t, donde] of textos) {
		const tecnica = tecnicaEn(t)
		falta(!tecnica, `${donde}: "${tecnica?.[0]}" es una palabra técnica`)
		falta(!/["']/.test(t), `${donde}: los nombres de botones van entre “ ”`)
		// El texto exacto, entero: 'Asignar cuentas', >Asignar cuentas<, "…" o el final de una plantilla.
		for (const [, nombre] of t.matchAll(/“([^”]+)”/g)) {
			if (armados[nombre]) {
				falta(armados[nombre].every((x) => escrito.includes(x)), `${donde}: el botón “${nombre}” ya no se arma así en la pantalla`)
				continue
			}
			falta(["'", '"', '`', '>'].some((a) => [`${a}${nombre}'`, `${a}${nombre}"`, `${a}${nombre}\``, `${a}${nombre}<`].some((x) => escrito.includes(x))), `${donde}: “${nombre}” no está escrito así en la pantalla`)
		}
	}
	for (const x of marcas) falta(usadas.has(x), `la marca ${x} está en la pantalla y ninguna ayuda la usa`)
	for (const x of Object.keys(c.fotos ?? {})) falta(fotos.has(x), `la imagen ${x} se genera y ninguna tarea la muestra`)
	for (const x of imagenes) falta(fotos.has(x.replace(/\.(claro|oscuro)\.webp$/, '')), `el archivo ${x} está publicado y ninguna tarea lo usa`)
	return mal
}

// S21-c: las novedades. tareas: las claves de cada módulo.
export const revisarNovedades = (novedades, tareas) => {
	const mal = []
	const falta = (si, que) => { if (!si) mal.push(que) }
	const claves = new Set()
	for (const n of novedades) {
		const donde = `Novedad ${n.clave}`
		falta(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.clave ?? '') && n.clave.length <= 40 && !claves.has(n.clave), `${donde}: clave repetida, larga o mal escrita`)
		claves.add(n.clave)
		falta(tareas[n.modulo], `${donde}: el módulo ${n.modulo} no tiene ayuda`)
		falta(/^\d{4}-\d{2}-\d{2}$/.test(n.fecha ?? '') && !Number.isNaN(Date.parse(n.fecha)), `${donde}: la fecha va como 2026-01-31`)
		falta(!n.tarea || tareas[n.modulo]?.includes(n.tarea), `${donde}: la tarea ${n.tarea} no existe`)
		falta(!n.antes || ['recientes', 'entrada'].includes(n.antes), `${donde}: antes es recientes o entrada`)
		for (const [texto, maximo] of [[n.titulo, 40], [n.texto, 120]]) {
			falta(typeof texto === 'string' && texto.trim() && texto.length <= maximo, `${donde}: falta un texto o pasa de ${maximo} letras`)
			const tecnica = tecnicaEn(texto)
			falta(!tecnica, `${donde}: "${tecnica?.[0]}" es una palabra técnica`)
		}
	}
	return mal
}

export const revisarTodo = async () => {
	const app = leer(path.join(SRC, 'App.jsx'))
	const salida = []
	for (const m of MODULOS) {
		const texto = (carpetas) => (carpetas ?? []).flatMap((c) => archivosDe(path.join(SRC, c))).map((p) => sinComentarios(leer(p))).join('\n')
		const codigo = texto(CODIGO[m.modulo])
		const { default: contenido } = await m.cargar()
		const carpeta = path.join(PUBLICO, m.modulo)
		const imagenes = fs.existsSync(carpeta) ? fs.readdirSync(carpeta) : []
		// Si la pantalla cambió después de tomar las imágenes, se avisa: no detiene nada, porque no siempre se ve distinta.
		const manifiesto = path.join(SRC, 'ayuda', 'imagenes', `${m.modulo}.js`)
		const tomadas = fs.existsSync(manifiesto) ? (await import(pathToFileURL(manifiesto))).default : null
		const viejas = codigo && tomadas && tomadas.codigo !== huellaDe(SRC, carpetasDe(m.modulo)) ? Object.keys(tomadas.imagenes).length : 0
		const aviso = viejas ? `${viejas} imágenes de ${m.nombre} pueden estar viejas: su pantalla cambió. Corre npm run ayuda:imagenes -- ${m.modulo}` : null
		salida.push({ modulo: m.nombre, tareas: contenido.tareas.length, imagenes: imagenes.length, aviso, mal: codigo ? revisarModulo(m, contenido, codigo, app, ARMADOS[m.modulo], imagenes, texto(COMPARTIDO[m.modulo])) : ['falta decir en check-ayuda.mjs dónde está su pantalla'] })
	}
	const tareas = Object.fromEntries(await Promise.all(MODULOS.map(async (m) => [m.modulo, (await m.cargar()).default.tareas.map((t) => t.clave)])))
	const novedades = revisarNovedades(NOVEDADES, tareas)
	if (novedades.length) salida.push({ modulo: 'Novedades', tareas: 0, imagenes: 0, aviso: null, mal: novedades })
	return salida
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const todo = await revisarTodo()
	todo.forEach(({ modulo, mal }) => mal.forEach((x) => console.log(`${modulo} · ${x}`)))
	todo.forEach(({ aviso }) => aviso && console.log(`Aviso: ${aviso}`))
	const errores = todo.reduce((n, x) => n + x.mal.length, 0)
	if (errores) {
		console.log(`\ncheck:ayuda: ${errores} por corregir.`)
		process.exitCode = 1
	} else console.log(`check:ayuda: ${todo.map((x) => `${x.modulo}, ${x.tareas} tareas y ${x.imagenes} imágenes`).join('; ')}. Todo coincide con la pantalla.`)
}

/* eslint-env node */
// S21-b: toma las imágenes de la ayuda de un módulo, en claro y en oscuro, con datos inventados (ayuda-datos/).
// Uso: npm run ayuda:imagenes -- asignacion
// Guarda en public/ayuda/<módulo>/ solo lo que cambió, escribe src/ayuda/imagenes/<módulo>.js y deja en ayuda-reporte/ el antes,
// el después y la diferencia. No usa el servidor ni la base. Con --forma, además compara los datos inventados contra el servidor local.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CODIGO, carpetasDe } from './check-ayuda.mjs'
import { comparar, reporte } from './ayuda/comparar.mjs'
import { huellaDe } from './ayuda/huella.mjs'
import { WEB, abrirChrome, abrirPagina, compilar } from './ayuda/navegador.mjs'
import { hacer, hallar, marcar, quieta } from './ayuda/pantalla.mjs'

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ANCHO = 680
const ALTO = 1200
const MODOS = ['claro', 'oscuro']

const modulo = process.argv[2]
const DATOS = modulo && path.join(RAIZ, 'ayuda-datos', `${modulo}.mjs`)
if (!modulo || !CODIGO[modulo] || !fs.existsSync(DATOS)) {
	console.log(`Uso: npm run ayuda:imagenes -- <módulo>. Con imágenes: ${Object.keys(CODIGO).join(', ')}.`)
	process.exit(1)
}

const { respuestas, tomas } = await import(pathToFileURL(DATOS))
const { AHORA, PERSONA, sesion } = await import(pathToFileURL(path.join(RAIZ, 'ayuda-datos', 'comun.mjs')))
const destino = path.join(RAIZ, 'public', 'ayuda', modulo)
const manifiesto = path.join(RAIZ, 'src', 'ayuda', 'imagenes', `${modulo}.js`)
const anterior = fs.existsSync(manifiesto) ? (await import(pathToFileURL(manifiesto))).default : { imagenes: {} }

console.log('Compilando la web para las imágenes…')
const web = await compilar(RAIZ)
const navegador = await abrirChrome()
const chrome = (await navegador.version()).split('/')[1]
const lienzo = await navegador.newPage()
const cambios = []
const imagenes = {}
const fuera = new Set()
let iguales = 0
try {
	fs.mkdirSync(destino, { recursive: true })
	for (const toma of tomas) {
		const bytes = {}
		let medidas
		for (const modo of MODOS) {
			const guardado = { ...sesion(), [`sero.tema.${PERSONA.id_usuario}`]: modo, 'sero.tema.ultimo': modo }
			const p = await abrirPagina(navegador, { web, respuestas, guardado, ahora: AHORA, ancho: toma.ancho ?? ANCHO, alto: ALTO })
			const archivo = `${toma.nombre}.${modo}`
			const sinDatos = () => {
				if (p.sinRespuesta.size) throw new Error(`Imagen ${toma.nombre}: la pantalla pidió algo que no está en ayuda-datos:\n  ${[...p.sinRespuesta].join('\n  ')}`)
			}
			try {
				await p.page.goto(`${WEB}${toma.ruta}`, { waitUntil: 'networkidle0' })
				await quieta(p.page)
				await hallar(p.page, toma.listo, `Imagen ${toma.nombre}`)
				for (const [i, paso] of (toma.antes ?? []).entries()) await hacer(p.page, paso, `Imagen ${toma.nombre}, paso previo ${i + 1}`, modo)
				const recorte = await marcar(p.page, toma, modo)
				sinDatos()
				if (p.errores.length) throw new Error(`Imagen ${toma.nombre}: la pantalla falló: ${p.errores[0]}`)
				bytes[modo] = Buffer.from(await p.page.screenshot({ clip: recorte, type: 'webp', quality: 90, captureBeyondViewport: false }))
				medidas = { ancho: recorte.width, alto: recorte.height }
			} catch (error) {
				sinDatos()
				const foto = path.join(RAIZ, 'ayuda-reporte', `fallo-${archivo}.png`)
				fs.mkdirSync(path.dirname(foto), { recursive: true })
				await p.page.screenshot({ path: foto }).catch(() => {})
				throw new Error(`${error.message}\n(Cómo se veía: ${foto})`)
			} finally {
				p.fuera.forEach((x) => fuera.add(x))
				await p.cerrar()
			}
			const ruta = path.join(destino, `${archivo}.webp`)
			const antes = fs.existsSync(ruta) ? fs.readFileSync(ruta) : null
			const c = antes ? await comparar(lienzo, antes, bytes[modo]) : null
			if (c?.igual) {
				bytes[modo] = antes // no se toca: así git no ve cambios que no hay
				iguales += 1
				continue
			}
			fs.writeFileSync(ruta, bytes[modo])
			cambios.push({ archivo, estado: antes ? 'cambió' : 'nueva', antes, despues: bytes[modo], ...c })
		}
		imagenes[toma.nombre] = { ...medidas, v: createHash('sha256').update(bytes.claro).update(bytes.oscuro).digest('hex').slice(0, 8) }
		console.log(`  ${toma.nombre}  ${medidas.ancho}×${medidas.alto}  ${Math.round(bytes.claro.length / 1024)} KB claro, ${Math.round(bytes.oscuro.length / 1024)} KB oscuro`)
	}

	const usadas = new Set(tomas.flatMap((t) => MODOS.map((m) => `${t.nombre}.${m}.webp`)))
	const sinUso = fs.readdirSync(destino).filter((f) => !usadas.has(f))
	const huella = huellaDe(path.join(RAIZ, 'src'), carpetasDe(modulo))
	const sinCambios = !cambios.length && anterior.codigo === huella && JSON.stringify(anterior.imagenes) === JSON.stringify(imagenes)
	if (!sinCambios) {
		const lineas = Object.entries(imagenes).map(([nombre, m]) => `\t\t'${nombre}': { ancho: ${m.ancho}, alto: ${m.alto}, v: '${m.v}' },`)
		fs.mkdirSync(path.dirname(manifiesto), { recursive: true })
		fs.writeFileSync(manifiesto, `// Generado por \`npm run ayuda:imagenes -- ${modulo}\`. No se edita a mano.\n// codigo: huella de la pantalla cuando se tomaron; chrome: con qué versión.\nexport default {\n\tcodigo: '${huella}',\n\tchrome: '${chrome}',\n\timagenes: {\n${lineas.join('\n')}\n\t},\n}\n`)
	}
	reporte(path.join(RAIZ, 'ayuda-reporte'), { modulo, chrome, cambios, iguales, sinUso })
	console.log(`\n${tomas.length * MODOS.length} imágenes: ${cambios.length} nuevas o cambiadas, ${iguales} sin cambios${sinUso.length ? `, sin uso: ${sinUso.join(', ')}` : ''}.`)
	console.log('Reporte: ayuda-reporte/index.html')
	if (fuera.size) console.log(`Se cortaron peticiones a: ${[...fuera].join(', ')}`)
} catch (error) {
	console.error(`\n${error.message}`)
	process.exitCode = 1
} finally {
	await navegador.close()
}

if (process.argv.includes('--forma') && !process.exitCode) {
	const { compararForma } = await import('./ayuda/forma.mjs')
	await compararForma(respuestas).catch((error) => {
		console.error(`\nForma: no se pudo comparar. ${error.cause?.code === 'ECONNREFUSED' ? 'El servidor local no está encendido.' : error.message}`)
		process.exitCode = 1
	})
}

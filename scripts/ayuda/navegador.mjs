/* eslint-env node, browser */
// S21-b: la web de la ayuda en Chrome, sin servidor ni base. Se compila sin leer ningún archivo de variables, se sirve desde memoria
// y CADA petición la contesta este script con los datos inventados. Lo que no esté guardado detiene el comando; lo que vaya a otro
// sitio se corta. Nada sale de la computadora.
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { build } from 'vite'

export const WEB = 'http://web.ayuda.localhost'
const API = '/api'
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' }

export const compilar = async (raiz) => {
	const cache = path.join(raiz, 'node_modules', '.cache', 'ayuda')
	const salida = path.join(cache, 'web')
	const vacia = path.join(cache, 'sin-variables') // carpeta vacía: así la compilación no lee las direcciones de nadie
	fs.mkdirSync(vacia, { recursive: true })
	Object.assign(process.env, { VITE_API_URL: `${WEB}${API}`, VITE_WS_URL: 'ws://web.ayuda.localhost/ws', VITE_REST_URL: `${WEB}/rest`, VITE_MAPBOX_TOKEN: '' })
	await build({
		root: raiz, configFile: path.join(raiz, 'vite.config.js'), mode: 'ayuda', envDir: vacia, logLevel: 'error',
		build: { outDir: salida, emptyOutDir: false, reportCompressedSize: false, chunkSizeWarningLimit: 100000 },
	})
	return salida
}

const rutaDeChrome = () => {
	const posibles = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean)
	const hay = posibles.find((p) => fs.existsSync(p))
	if (!hay) throw new Error('No encontré Chrome. Pon su ubicación en la variable CHROME_PATH.')
	return hay
}

export const abrirChrome = () => puppeteer.launch({
	executablePath: rutaDeChrome(), headless: true,
	args: ['--hide-scrollbars', '--force-color-profile=srgb', '--lang=es-MX', '--font-render-hinting=none', '--no-first-run',
		// Segunda cerradura: aunque algo se escapara de la intercepción, ningún nombre de fuera se puede resolver.
		'--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost, EXCLUDE 127.0.0.1'],
})

// Lo que corre en la página antes que la web.
const preparar = ({ guardado, ahora }) => {
	for (const [k, v] of Object.entries(guardado)) localStorage.setItem(k, v)
	const Real = Date
	const base = Real.parse(ahora)
	const inicio = Real.now()
	const ya = () => base + (Real.now() - inicio)
	window.Date = class extends Real {
		constructor(...a) { if (a.length) super(...a); else super(ya()) }
		static now() { return ya() }
	}
	window.WebSocket = class { static OPEN = 1; constructor() { this.readyState = 0 } addEventListener() {} removeEventListener() {} send() {} close() {} }
	document.addEventListener('DOMContentLoaded', () => {
		const estilo = document.createElement('style')
		estilo.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important;scroll-behavior:auto!important}'
		document.head.appendChild(estilo)
	})
}

export const abrirPagina = async (navegador, { web, respuestas, guardado, ahora, ancho, alto }) => {
	const contexto = await navegador.createBrowserContext()
	const page = await contexto.newPage()
	const sinRespuesta = new Set()
	const fuera = new Set()
	const errores = []
	page.on('pageerror', (e) => errores.push(e.message))
	await page.setViewport({ width: ancho, height: alto, deviceScaleFactor: 2 })
	await page.emulateTimezone('America/Mexico_City')
	await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
	await page.evaluateOnNewDocument(preparar, { guardado, ahora })
	await page.setRequestInterception(true)
	page.on('request', (peticion) => {
		const u = new URL(peticion.url())
		if (u.protocol === 'data:' || u.protocol === 'blob:') return peticion.continue()
		if (u.origin !== WEB) {
			fuera.add(u.origin)
			return peticion.abort()
		}
		if (u.pathname.startsWith(`${API}/`)) {
			const clave = `${peticion.method()} ${u.pathname.slice(API.length)}`
			if (!(clave in respuestas)) {
				sinRespuesta.add(clave)
				return peticion.respond({ status: 500, contentType: 'application/json', body: '{}' })
			}
			// Una respuesta puede ser una función de lo que se envió (p. ej. revisar los archivos elegidos, por su nombre).
			const dato = typeof respuestas[clave] === 'function' ? respuestas[clave](JSON.parse(peticion.postData() || '{}')) : respuestas[clave]
			// Una miniatura se pide como archivo: la respuesta es un dibujo ("data:image/svg+xml;utf8,…").
			if (typeof dato === 'string' && dato.startsWith('data:image/svg+xml')) return peticion.respond({ status: 200, contentType: 'image/svg+xml', body: decodeURIComponent(dato.slice(dato.indexOf(',') + 1)) })
			return peticion.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(dato) })
		}
		let archivo = path.join(web, decodeURIComponent(u.pathname))
		if (!archivo.startsWith(web) || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) archivo = path.join(web, 'index.html')
		return peticion.respond({ status: 200, contentType: TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream', body: fs.readFileSync(archivo) })
	})
	return { page, sinRespuesta, fuera, errores, cerrar: () => contexto.close() }
}

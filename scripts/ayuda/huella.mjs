/* eslint-env node */
// S21-b: huella del código de la pantalla de un módulo. Cada imagen de la ayuda recuerda con qué código se tomó, para avisar
// (check:ayuda) cuando la pantalla cambió y las imágenes pueden estar viejas. Los comentarios y el fin de línea no cuentan.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1')
export const leer = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
// Una carpeta (con todo lo de dentro) o un solo archivo, para las pantallas que comparten carpeta.
export const archivosDe = (dir) => (fs.statSync(dir).isDirectory()
	? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivosDe(path.join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(dir, e.name)] : []))
	: [dir])

// src: la carpeta src/. carpetas: las de la pantalla del módulo (CODIGO en check-ayuda.mjs).
export const huellaDe = (src, carpetas) => {
	const h = createHash('sha256')
	const archivos = carpetas.flatMap((c) => archivosDe(path.join(src, c))).map((p) => [path.relative(src, p).replace(/\\/g, '/'), p]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
	for (const [nombre, ruta] of archivos) h.update(`${nombre}\n${sinComentarios(leer(ruta)).replace(/\s+/g, ' ')}\n`)
	return h.digest('hex').slice(0, 16)
}

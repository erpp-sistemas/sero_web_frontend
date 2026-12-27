/* eslint-env node, browser */
// S21-b: compara la imagen nueva con la publicada y arma el reporte (antes, después y la diferencia). El reporte no va a git.
import fs from 'node:fs'
import path from 'node:path'

// Dos tomas de lo mismo salen idénticas. Con 0.1 % se quedaban imágenes viejas: cambiar un número o dos palabras mueve de 0.01 a 0.05 %.
export const TOLERANCIA = 0.00001

// pagina: una pestaña en blanco. Devuelve { igual, proporcion, diferencia (PNG en base64, solo si cambió) }.
export const comparar = (pagina, antes, despues) => pagina.evaluate(async (a, b, tolerancia) => {
	const cargar = async (base64) => createImageBitmap(await (await fetch(`data:image/webp;base64,${base64}`)).blob())
	const [x, y] = await Promise.all([cargar(a), cargar(b)])
	if (x.width !== y.width || x.height !== y.height) return { igual: false, proporcion: 1, medidas: `${x.width}×${x.height} → ${y.width}×${y.height}`, diferencia: null }
	const puntos = (img) => {
		const c = new OffscreenCanvas(img.width, img.height).getContext('2d')
		c.drawImage(img, 0, 0)
		return c.getImageData(0, 0, img.width, img.height)
	}
	const p = puntos(x).data
	const q = puntos(y)
	let distintos = 0
	const d = q.data
	for (let i = 0; i < d.length; i += 4) {
		if (Math.max(Math.abs(p[i] - d[i]), Math.abs(p[i + 1] - d[i + 1]), Math.abs(p[i + 2] - d[i + 2])) > 24) {
			distintos += 1
			d.set([230, 0, 200, 255], i)
		} else for (let k = 0; k < 3; k += 1) d[i + k] = 128 + (d[i + k] - 128) * 0.35
	}
	const proporcion = distintos / (d.length / 4)
	if (proporcion < tolerancia) return { igual: true, proporcion }
	const lienzo = new OffscreenCanvas(x.width, x.height)
	lienzo.getContext('2d').putImageData(q, 0, 0)
	const bytes = new Uint8Array(await (await lienzo.convertToBlob({ type: 'image/png' })).arrayBuffer())
	let s = ''
	for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
	return { igual: false, proporcion, diferencia: btoa(s) }
}, antes.toString('base64'), despues.toString('base64'), TOLERANCIA)

// cambios: [{ archivo, estado: 'nueva' | 'cambió', antes, despues, diferencia, proporcion, medidas }]
export const reporte = (carpeta, { modulo, chrome, cambios, iguales, sinUso }) => {
	fs.mkdirSync(carpeta, { recursive: true })
	const poner = (nombre, bytes) => { fs.writeFileSync(path.join(carpeta, nombre), bytes); return nombre }
	const figura = (titulo, src) => (src ? `<figure><figcaption>${titulo}</figcaption><img src="${src}" alt="${titulo}"></figure>` : '')
	const bloques = cambios.map((c) => {
		const base = `${modulo}-${c.archivo}`
		return `<section><h2>${c.archivo} · ${c.estado}${c.proporcion && c.estado === 'cambió' ? ` · ${(c.proporcion * 100).toFixed(2)} % de puntos` : ''}${c.medidas ? ` · ${c.medidas}` : ''}</h2><div>
			${figura('Antes', c.antes && poner(`${base}.antes.webp`, c.antes))}${figura('Después', poner(`${base}.despues.webp`, c.despues))}${figura('Diferencia', c.diferencia && poner(`${base}.diferencia.png`, Buffer.from(c.diferencia, 'base64')))}</div></section>`
	})
	poner('index.html', `<!doctype html><html lang="es"><meta charset="utf-8"><title>Imágenes de la ayuda</title>
<style>body{font:15px system-ui;margin:24px;background:#eee;color:#111}section{background:#fff;border-radius:8px;padding:16px;margin-bottom:16px}section div{display:flex;gap:16px;flex-wrap:wrap}figure{margin:0;max-width:420px}img{max-width:100%;border:1px solid #ccc}</style>
<h1>Imágenes de ${modulo}</h1><p>Chrome ${chrome}. Nuevas o cambiadas: ${cambios.length}. Sin cambios: ${iguales}. Sin uso: ${sinUso.length ? sinUso.join(', ') : 'ninguna'}.</p>${bloques.join('\n') || '<p>No cambió ninguna imagen.</p>'}</html>`)
}

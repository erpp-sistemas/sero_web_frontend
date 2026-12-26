// S20-d Avisos: en qué navegadores se ofrecen las notificaciones, y que el archivo que las recibe no guarde páginas.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import test from 'node:test'
import { apoyoDe } from '../src/components/avisos/equipo.js'

const IPHONE = (v) => `Mozilla/5.0 (iPhone; CPU iPhone OS ${v} like Mac OS X) AppleWebKit/605.1.15 Version/${v.replace('_', '.')} Mobile/15E148 Safari/604.1`
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15'
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

test('dónde se pueden activar', () => {
	assert.equal(apoyoDe({ agente: CHROME, tiene: true }), 'listo')
	assert.equal(apoyoDe({ agente: CHROME, tiene: true, segura: false }), 'inseguro')
	assert.equal(apoyoDe({ agente: CHROME }), 'no')
	assert.equal(apoyoDe({ agente: IPHONE('17_5') }), 'iphone_agregar')
	assert.equal(apoyoDe({ agente: IPHONE('17_5'), instalada: true, tiene: true }), 'listo')
	assert.equal(apoyoDe({ agente: IPHONE('16_4') }), 'iphone_agregar')
	assert.equal(apoyoDe({ agente: IPHONE('16_10') }), 'iphone_agregar')
	assert.equal(apoyoDe({ agente: IPHONE('16_3') }), 'iphone_viejo')
	assert.equal(apoyoDe({ agente: IPHONE('15_8') }), 'iphone_viejo')
	assert.equal(apoyoDe({ agente: MAC, plataforma: 'MacIntel', toques: 5 }), 'iphone_viejo') // iPad que se presenta como Mac
	assert.equal(apoyoDe({ agente: MAC, plataforma: 'MacIntel' }), 'safari_viejo')
	assert.equal(apoyoDe({ agente: MAC, plataforma: 'MacIntel', tiene: true }), 'listo')
})

test('el archivo de las notificaciones no intercepta la web y el manifiesto apunta a íconos que existen', () => {
	const sw = readFileSync(new URL('../public/avisos-sw.js', import.meta.url), 'utf8')
	assert.doesNotMatch(sw, /addEventListener\('fetch'|caches\.|importScripts/)
	const m = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'))
	assert.equal(m.display, 'standalone')
	for (const { src } of m.icons) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src)
	for (const x of sw.match(/\/iconos\/[\w-]+\.png/g)) assert.ok(existsSync(new URL(`../public${x}`, import.meta.url)), x)
})

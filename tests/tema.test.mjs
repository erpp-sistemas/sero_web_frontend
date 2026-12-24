// S13-1b: reglas del tema que no se ven al compilar.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { temas } from '../src/tema/tokens.js'
import { CLAVE_ULTIMO, guardarPreferencia, leerPreferencia, modoDe, puedeElegirTema } from '../src/tema/modo.js'

const { claro, oscuro, anterior } = temas
const leer = (ruta) => fs.readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8')
const lum = (hex) => {
	const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
	return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const contraste = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

test('index.html usa la misma clave y el mismo fondo oscuro que el tema', () => {
	const html = leer('index.html')
	assert.ok(html.includes(`localStorage.getItem('${CLAVE_ULTIMO}')`))
	assert.ok(html.includes(`background-color: ${oscuro.colores.lienzo};`))
})

test('los tres temas tienen los mismos nombres', () => {
	assert.deepEqual(Object.keys(temas), ['claro', 'oscuro', 'anterior'])
	for (const grupo of ['colores', 'letra', 'esquinas', 'altos', 'sombras']) {
		const nombres = Object.keys(claro[grupo]).sort()
		assert.deepEqual(Object.keys(oscuro[grupo]).sort(), nombres, `oscuro.${grupo}`)
		assert.deepEqual(Object.keys(anterior[grupo]).sort(), nombres, `anterior.${grupo}`)
	}
})

test('el tema anterior sigue congelado (Pagos Válidos, Fichas y pantallas del otro desarrollador)', () => {
	const c = anterior.colores
	assert.deepEqual(
		[c.lienzo, c.tinta, c.accion, c.linea, c.datoDorado, c.datoGris, anterior.letra.cuerpo, anterior.altos.control],
		['#FFFFFF', '#0F2340', '#254061', '#E5EDF5', '#C9A227', '#A9B8CC', 14, 40],
	)
})

test('dorado y gris de las gráficas llegan a 3:1', () => {
	for (const t of [claro, oscuro]) for (const n of ['datoDorado', 'datoGris', 'datoPrincipal']) for (const f of ['lienzo', 'tarjeta']) {
		assert.ok(contraste(t.colores[n], t.colores[f]) >= 3, `${n} sobre ${f}: ${contraste(t.colores[n], t.colores[f]).toFixed(2)}`)
	}
})

test('quién puede elegir tema y qué tema toca', () => {
	for (const rol of [1, 2, 3, 4, 5, null]) assert.equal(puedeElegirTema(rol), true)
	assert.deepEqual([puedeElegirTema(1, 'superadmin'), puedeElegirTema(3, 'superadmin')], [true, false])
	assert.equal(puedeElegirTema(1, 'nadie'), false)
	assert.deepEqual([modoDe('claro', true), modoDe('oscuro', false), modoDe('sistema', true), modoDe('sistema', false)], ['claro', 'oscuro', 'oscuro', 'claro'])
})

test('quien no ha elegido empieza en claro y quien ya eligió conserva lo suyo', () => {
	const guardado = new Map()
	globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) }
	try {
		guardado.set(CLAVE_ULTIMO, 'sistema') // lo último que se usó en el navegador no cuenta como elección de esta persona
		assert.equal(leerPreferencia(329), 'claro')
		for (const tema of ['oscuro', 'sistema', 'claro']) {
			guardarPreferencia(329, tema)
			assert.equal(leerPreferencia(329), tema)
		}
		guardarPreferencia(329, 'oscuro')
		assert.equal(leerPreferencia(330), 'claro')
	} finally {
		delete globalThis.localStorage
	}
})

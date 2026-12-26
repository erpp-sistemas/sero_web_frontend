// S21: al descargar cada pantalla por separado, nada debe depender de que "otra ya cargó".
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const leer = (f) => readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
const archivo = (base) => [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`, `${base}/index.jsx`].find((f) => existsSync(f) && statSync(f).isFile())
const corto = (f) => relative(SRC, f).replaceAll('\\', '/')

// Todo lo que la web puede llegar a cargar, partiendo de main.jsx.
const alcanzables = () => {
	const vistos = new Set()
	const hojas = new Set()
	const porVer = [resolve(SRC, 'main.jsx')]
	while (porVer.length) {
		const f = porVer.pop()
		if (vistos.has(f)) continue
		vistos.add(f)
		for (const [, a, b] of leer(f).matchAll(/(?:from|import)\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
			const destino = a ?? b
			if (destino.endsWith('.css')) hojas.add(destino.startsWith('.') ? corto(resolve(dirname(f), destino)) : destino)
			else if (destino.startsWith('.')) {
				const hallado = archivo(resolve(dirname(f), destino.split('?')[0]))
				if (hallado && /\.jsx?$/.test(hallado)) porVer.push(hallado)
			}
		}
	}
	return { archivos: [...vistos], hojas: [...hojas] }
}

test('todas las hojas de estilo entran por estilos.js, en el primer archivo', () => {
	const enEstilos = [...leer(resolve(SRC, 'estilos.js')).matchAll(/import\s+['"]([^'"]+\.css)['"]/g)].map(([, d]) => (d.startsWith('.') ? corto(resolve(SRC, d)) : d))
	assert.deepEqual(alcanzables().hojas.filter((h) => !enEstilos.includes(h)), [])
	assert.match(leer(resolve(SRC, 'main.jsx')), /import '\.\/estilos'[\s\S]*import App from/)
})

test('quien crea un mapa pone el token', () => {
	const sinToken = alcanzables().archivos.filter((f) => {
		if (corto(f) === 'utils/mapaSeguro.js') return false // recibe las opciones de quien lo llama
		const t = leer(f)
		const crea = /new mapboxgl\.Map\(|\bcrearMapa\(/.test(t) || (/\{\s*Map\b[^}]*\}\s*from\s*['"]mapbox-gl['"]/.test(t) && /new Map\(/.test(t))
		return crea && !/accessToken\s*=|config\/mapboxToken/.test(t)
	})
	assert.deepEqual(sinToken.map(corto), [])
})

test('solo el inicio de sesión se importa de entrada; la librería de mapas, no', () => {
	const app = leer(resolve(SRC, 'App.jsx'))
	assert.deepEqual([...app.matchAll(/^import .* from ['"](\.\/scenes\/[^'"]+)['"]/gm)].map(([, r]) => r), ['./scenes/login'])
	assert.doesNotMatch(leer(resolve(SRC, 'main.jsx')), /mapbox-gl/)
	assert.doesNotMatch(leer(resolve(SRC, 'components/armazon/IconoMenu.jsx')), /import \* as/)
})

test('la tabla de íconos del menú da lo mismo que la biblioteca completa', async () => {
	const { tabla, existe } = await import('../scripts/generar-iconos.mjs')
	const escrita = [...readFileSync(resolve(SRC, 'components/armazon/iconosMenu.js'), 'utf8').matchAll(/^\t(\w+): (\w+),/gm)].map(([, n, c]) => [n, c])
	assert.deepEqual(escrita, tabla(), 'corre npm run generar:iconos')
	assert.ok(escrita.every(([, c]) => existe(c)))
})

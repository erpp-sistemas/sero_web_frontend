/* eslint-env node */
// S13: comprueba que las pantallas rehechas tomen TODO color, tamaño de letra, esquina, sombra y tipo de letra de src/tema
// (nombres.js, o useColores() en gráficas y mapas). Si algo está escrito a mano, dice dónde y termina con error.
// Uso: npm run check:tema
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')

// Al rehacer una pantalla se agrega aquí su carpeta. Las viejas y las del otro desarrollador no se revisan (tema anterior).
const CARPETAS = [
	'ayuda',
	'scenes/operacion', 'scenes/tableros', 'scenes/pagos-validos-beta', 'scenes/usuarios', 'scenes/roles-permisos',
	'scenes/plazas-servicios', 'scenes/mi-cuenta', 'scenes/configuracion', 'scenes/configuracion-menu', 'scenes/configuracion-avisos', 'scenes/administracion', 'scenes/login',
	'components/armazon', 'components/avisos', 'components/configuracion', 'components/pagos', 'components/mapa', 'components/permisos', 'components/piezas',
]

const NOMBRES_CSS = 'white|black|red|green|blue|gr[ae]y|orange|yellow|pink|purple|navy|silver|gold|teal|brown'
const VALOR = String.raw`[:=]\s*\{?\s*` // `prop: valor` o `prop={valor}`
const REGLAS = [
	{ que: 'color', re: /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z_-])/gi, usa: 'colores.* (o useColores() en gráficas y mapas)' },
	{ que: 'color', re: /\b(?:rgba?|hsla?)\(\s*\d/gi, usa: 'colores.*' },
	{ que: 'color', re: new RegExp(String.raw`(?:color|background|bgcolor|fill|stroke)\w*${VALOR}['"\`](?:${NOMBRES_CSS})\b`, 'gi'), usa: 'colores.*' },
	{ que: 'tamaño de letra', re: new RegExp(String.raw`(?:fontSize|'text-size')${VALOR}(?:\d|['"\`](?!inherit|small|medium|large|\$\{))`, 'g'), usa: 'letra.* o iconos.*' },
	{ que: 'tamaño de letra', re: /fontSize:\s*\{[^}]*?:\s*(?:\d|['"`])/g, usa: 'letra.*' },
	{ que: 'esquina', re: new RegExp(String.raw`border(?:TopLeft|TopRight|BottomLeft|BottomRight|Start\w+|End\w+)?Radius${VALOR}(?:[1-9.]|['"\`](?!50%|inherit|0['"\`]|\$\{)|\[\s*[1-9])`, 'g'), usa: 'esquinas.*' },
	{ que: 'sombra', re: new RegExp(String.raw`boxShadow${VALOR}(?:[1-9]|['"\`](?!none|inset|0 0 0 \d+px \$\{))`, 'g'), usa: 'sombras.*' },
	{ que: 'tipo de letra', re: new RegExp(String.raw`fontFamily${VALOR}['"\`](?!inherit)|Inter Tight|JetBrains|Source Sans|Geist`, 'g'), usa: 'fuentes.*' },
	{ que: 'tema equivocado', re: /from ['"][^'"]*tema\/(?:seroTheme|TemaModulosSero|TemaSeroAzul)['"]/g, usa: 'tema/nombres (seroTheme es el tema anterior, congelado)' },
	{ que: 'mapa', re: /mapbox:\/\/styles/g, usa: 'useColores().mapa' },
]

// Excepciones: archivo y texto exactos, con su motivo.
const PERMITIDOS = [
	{ archivo: 'components/armazon/Armazon.jsx', texto: 'tema/seroTheme', motivo: 'solo usa sus anchos de pantalla (breakpoints)' },
]

// Quita comentarios sin mover las líneas (y sin confundir el // de una dirección).
const sinComentarios = (t) => t
	.replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' '))
	.replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1')

export const revisar = (texto, archivo = '') => {
	const limpio = sinComentarios(texto.replace(/\r\n/g, '\n'))
	const hallazgos = new Map()
	for (const { que, re, usa } of REGLAS) {
		for (const m of limpio.matchAll(re)) {
			if (PERMITIDOS.some((p) => p.archivo === archivo && m[0].includes(p.texto))) continue
			const linea = limpio.slice(0, m.index).split('\n').length
			hallazgos.set(`${linea}|${que}|${m[0]}`, { linea, que, texto: m[0].trim(), usa })
		}
	}
	return [...hallazgos.values()].sort((a, b) => a.linea - b.linea)
}

const archivosDe = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
	const p = path.join(dir, e.name)
	return e.isDirectory() ? archivosDe(p) : /\.(jsx?|css)$/.test(e.name) ? [p] : []
})

const principal = () => {
	const archivos = CARPETAS.flatMap((c) => archivosDe(path.join(SRC, c)))
	let total = 0
	for (const p of archivos) {
		const archivo = path.relative(SRC, p).split(path.sep).join('/')
		for (const h of revisar(fs.readFileSync(p, 'utf8'), archivo)) {
			total++
			console.log(`src/${archivo}:${h.linea}  ${h.que} a mano: ${h.texto}  →  usa ${h.usa}`)
		}
	}
	if (total) {
		console.log(`\ncheck:tema: ${total} valor(es) a mano en las pantallas rehechas. Los valores viven solo en src/tema/tokens.js.`)
		process.exitCode = 1
	} else {
		console.log(`check:tema: ${archivos.length} archivos revisados, sin valores a mano.`)
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal()

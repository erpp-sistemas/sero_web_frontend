/* eslint-env node */
// S22: avisa si una pantalla ya revisada tiene símbolos o abreviaturas donde debe haber frases (docs/DESIGN.md › "Claridad para cualquier persona").
// Solo avisa: siempre termina bien. Uso: npm run check:claridad
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')

// Cada etapa de S22 agrega aquí lo que deja revisado (archivo o carpeta).
const A = 'scenes/asistencia/componentes/'
const REVISADAS = [
	'scenes/plazas-servicios/componentes/ChecadaPlaza.jsx',
	`${A}Incidencias.jsx`, `${A}IncidenciasDia.jsx`, `${A}DialogoJustificar.jsx`, `${A}DialogoPedir.jsx`, `${A}Opciones.jsx`, `${A}pedir.js`, 'scenes/operacion/componentes/PanelIncidencias.jsx', // etapa b
	'scenes/operacion/completar.jsx', 'scenes/operacion/componentes/porCompletar.js', 'components/visitas/TablaVisitas.jsx', // etapa c
	'scenes/operacion/index.jsx', 'scenes/operacion/componentes/RequiereAtencion.jsx', 'scenes/operacion/componentes/PanelAviso.jsx', // etapa d
	'scenes/operacion/componentes/Indicadores.jsx', 'scenes/operacion/componentes/TablaGestores.jsx', 'scenes/operacion/componentes/MapaHoy.jsx', 'scenes/operacion/componentes/hoy.js',
	'scenes/operacion/desempeno.jsx', 'scenes/operacion/desempenoGestor.jsx', 'scenes/operacion/componentes/ContenidoDesempeno.jsx', 'scenes/operacion/componentes/desempeno.js', // etapa e
	'scenes/operacion/componentes/PanelEsperas.jsx', 'scenes/operacion/componentes/PanelCasos.jsx', 'scenes/operacion/gestor.jsx', 'scenes/operacion/componentes/LineaTiempo.jsx', 'scenes/operacion/componentes/filtrosVisitas.js', 'scenes/operacion/componentes/DialogoPendientes.jsx',
	'scenes/inicio', 'scenes/tableros/gerente', 'scenes/tableros/direccion', // etapa f
	'scenes/asistencia', 'scenes/pagos-validos-beta', 'scenes/asignacion', 'scenes/cuenta-beta', 'scenes/usuarios', 'scenes/roles-permisos', 'scenes/plazas-servicios', 'components/permisos', // etapa g
	'scenes/fichas-beta', // S18
]

const REGLAS = [
	{ que: '·', re: / · /g, usa: 'una frase o dos renglones (el · solo separa nombres: "Morelia · Predial")' },
	{ que: 'comparación', re: /(?:&gt;|&lt;|[<>≥≤]=?)\s?\d/g, usa: '"más de" o "menos de"' },
	{ que: 'símbolo', re: /[≈▲▼→]/g, usa: 'palabras: "unos", "más que", "menos que", "a"' },
	{ que: 'abreviatura', re: /\b(?:prom|máx|mín|aprox|vs|hrs?)\./gi, usa: 'la palabra completa' },
	// S22-g: "3 / 5" y "Plaza > Servicio" (se salvan los valores de estilo como '1 / -1').
	{ que: '/', re: /(?<![-\d]) \/ (?![-\d])/g, usa: '"de" ("3 de 5") o una frase' },
	{ que: '>', re: /(?<![.&_\w])(?:[A-Za-zÁÉÍÓÚáéíóúñ]+|…) (?:&gt;|>) (?=[A-ZÁÉÍÓÚ…“])/g, usa: 'una frase o "›" si lleva a otra parte' },
	{ que: 'horas', re: /\d\s?h\b(?!\w)|\}\s?h(?=['"`<\s])/g, usa: '"horas"' },
]

const sinComentarios = (t) => t
	.replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, ' '))
	.replace(/(^|[\s;{}(),])\/\/.*$/gm, '$1')

// El · sí separa nombres: el de la pantalla y "beta" o su acción, o dos nombres que se juntan en una línea marcada "claridad: nombres".
const SEPARA_NOMBRES = /\S · beta['"`]?$|\(beta\) · Ver/
const MARCA = 'claridad: nombres'

// Lo que se lee en pantalla: textos entre comillas y texto suelto de JSX. En las plantillas se quita lo calculado (${…}).
const TEXTOS = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|(?<=[>}])[^<>{}`'"=;]+(?=[<{])/g

export const revisar = (codigo) => {
	const original = codigo.replace(/\r\n/g, '\n')
	const marcadas = original.split('\n').map((l) => l.includes(MARCA))
	const limpio = sinComentarios(original)
	const hallazgos = []
	for (const m of limpio.matchAll(TEXTOS)) {
		const texto = m[0].replace(/\$\{[^}]*\}/g, '…')
		for (const { que, re, usa } of REGLAS) {
			for (const x of texto.matchAll(re)) {
				const linea = limpio.slice(0, m.index).split('\n').length
				if (que === '·' && (marcadas[linea - 1] || SEPARA_NOMBRES.test(texto))) continue
				hallazgos.push({ linea, que, texto: x[0].trim(), en: texto.trim().replace(/\s+/g, ' ').slice(0, 80), usa })
			}
		}
	}
	return hallazgos
}

const archivosDe = (p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((n) => archivosDe(path.join(p, n))) : /\.jsx?$/.test(p) ? [p] : [])

const principal = () => {
	const archivos = REVISADAS.flatMap((c) => archivosDe(path.join(SRC, c)))
	let total = 0
	for (const p of archivos) {
		for (const h of revisar(fs.readFileSync(p, 'utf8'))) {
			total++
			console.log(`src/${path.relative(SRC, p).split(path.sep).join('/')}:${h.linea}  "${h.texto}" en ${h.en}  →  usa ${h.usa}`)
		}
	}
	console.log(total ? `\ncheck:claridad: ${total} texto(s) por revisar. Es un aviso: no impide compilar.` : `check:claridad: ${archivos.length} archivo(s) revisado(s), todo en frases.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal()

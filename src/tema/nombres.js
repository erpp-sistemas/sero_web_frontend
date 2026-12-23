// S13: los NOMBRES que usan las pantallas: colores.tarjeta, letra.apoyo, esquinas.control, sombras.menu, fuentes.mono…
// Cada nombre es una variable de CSS (var(--sero-color-tarjeta)); el valor lo pone la hoja donde está el elemento
// (VariablesTema.jsx y hojas.js). Sirven en sx y style. Las gráficas y los mapas no entienden variables: usan useColores().
import { temas } from './tokens'

const PREFIJOS = { colores: 'color', letra: 'letra', pesos: 'peso', iconos: 'icono', esquinas: 'esquina', altos: 'alto', sombras: 'sombra', fuentes: 'fuente' }
const enPx = new Set(['letra', 'iconos', 'esquinas', 'altos'])
const variable = (grupo, nombre) => `--sero-${PREFIJOS[grupo]}-${nombre.replace(/[A-Z]/g, (x) => `-${x.toLowerCase()}`)}`

const nombresDe = (grupo) => Object.fromEntries(Object.keys(temas.claro[grupo]).map((k) => [k, `var(${variable(grupo, k)})`]))

export const colores = nombresDe('colores')
export const letra = nombresDe('letra')
export const pesoLetra = nombresDe('pesos')
export const iconos = nombresDe('iconos')
export const esquinas = nombresDe('esquinas')
export const altos = nombresDe('altos') // alto de botones y campos: 36 px, 40 en pantallas táctiles
export const sombras = nombresDe('sombras')
export const fuentes = nombresDe('fuentes')

// Las variables de un tema, como objeto de estilos.
export const variablesDe = (tema) => Object.fromEntries(Object.keys(PREFIJOS).filter((g) => tema[g]).flatMap((grupo) => Object.entries(tema[grupo])
	.map(([k, v]) => [variable(grupo, k), typeof v === 'number' && enPx.has(grupo) ? `${v}px` : String(v)])))

// Marco de página: el mismo en todas las pantallas anchas.
export const estiloPagina = { px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.lienzo, minHeight: '100%' }

export { medidas } from './tokens'

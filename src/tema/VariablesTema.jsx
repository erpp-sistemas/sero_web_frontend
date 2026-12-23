// S13: pone los valores de cada tema en variables de CSS. Cada zona lleva su marca data-tema ("claro", "oscuro" o "anterior"):
// el marco, el inicio de sesión, main y la raíz de cada diálogo o menú. Lo que no la lleve usa los de :root (claro).
import { GlobalStyles } from '@mui/material'
import { temas } from './tokens'
import { colores, variablesDe } from './nombres'

const barras = (tema) => ({
	[`[data-tema="${tema}"] ::-webkit-scrollbar-thumb, [data-tema="${tema}"]::-webkit-scrollbar-thumb`]: { backgroundColor: colores.barraDesplazar, borderRadius: 9999 },
	[`[data-tema="${tema}"] ::-webkit-scrollbar-thumb:hover, [data-tema="${tema}"]::-webkit-scrollbar-thumb:hover`]: { backgroundColor: colores.texto3 },
})

// Mapbox trae sus controles y globos en blanco: en oscuro toman los colores del tema.
const O = '[data-tema="oscuro"]'
const punta = (lado, anclas) => Object.fromEntries(anclas.map((a) => [`${O} .mapboxgl-popup-anchor-${a} .mapboxgl-popup-tip`, { [`border${lado}Color`]: colores.flotante }]))
const mapasOscuros = {
	[`${O} .mapboxgl-popup-content`]: { background: colores.flotante, color: colores.tinta, border: `1px solid ${colores.borde}` },
	[`${O} .mapboxgl-popup-close-button`]: { color: colores.texto2 },
	...punta('Bottom', ['top', 'top-left', 'top-right']),
	...punta('Top', ['bottom', 'bottom-left', 'bottom-right']),
	...punta('Right', ['left']),
	...punta('Left', ['right']),
	[`${O} .mapboxgl-ctrl-group`]: { background: colores.flotante, boxShadow: `0 0 0 1px ${colores.borde}` },
	[`${O} .mapboxgl-ctrl-group button + button`]: { borderTopColor: colores.linea },
	[`${O} .mapboxgl-ctrl-group .mapboxgl-ctrl-icon`]: { filter: 'invert(1)' },
	[`${O} .mapboxgl-ctrl.mapboxgl-ctrl-attrib`]: { background: colores.tarjeta, color: colores.texto2 },
	[`${O} .mapboxgl-ctrl.mapboxgl-ctrl-attrib a`]: { color: colores.texto2 },
}

const estilos = [
	{
		':root': variablesDe(temas.claro),
		'[data-tema="claro"]': { colorScheme: 'light', ...variablesDe(temas.claro) },
		'[data-tema="oscuro"]': { colorScheme: 'dark', ...variablesDe(temas.oscuro) },
		'[data-tema="anterior"]': { colorScheme: 'light', ...variablesDe(temas.anterior) },
	},
	// Con el dedo, botones y campos de 40 px (decisión D3).
	{
		'@media (pointer: coarse)': {
			':root, [data-tema="claro"], [data-tema="oscuro"]': variablesDe({ altos: temas.claro.altosTactil }),
		},
	},
	barras('claro'),
	barras('oscuro'),
	mapasOscuros,
]

const VariablesTema = () => <GlobalStyles styles={estilos} />

export default VariablesTema

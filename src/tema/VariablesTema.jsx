// S13: pone los valores de cada tema en variables de CSS. Cada zona lleva su marca data-tema ("claro", "oscuro" o "anterior"):
// el marco, el inicio de sesión, main y la raíz de cada diálogo o menú. Lo que no la lleve usa los de :root (claro).
import { GlobalStyles } from '@mui/material'
import { temas } from './tokens'
import { colores, variablesDe } from './nombres'

const barras = (tema) => ({
	[`[data-tema="${tema}"] ::-webkit-scrollbar-thumb, [data-tema="${tema}"]::-webkit-scrollbar-thumb`]: { backgroundColor: colores.barraDesplazar, borderRadius: 9999 },
	[`[data-tema="${tema}"] ::-webkit-scrollbar-thumb:hover, [data-tema="${tema}"]::-webkit-scrollbar-thumb:hover`]: { backgroundColor: colores.texto3 },
})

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
]

const VariablesTema = () => <GlobalStyles styles={estilos} />

export default VariablesTema

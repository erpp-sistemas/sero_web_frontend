// S13: pone los valores de cada tema en variables de CSS. Una zona con data-tema="claro" o "anterior" (main, o la raíz de un
// diálogo o menú abierto desde ella) usa esos valores; lo demás (menú, barra superior e inicio de sesión), los de :root.
import { GlobalStyles } from '@mui/material'
import { temas } from './tokens'
import { variablesDe } from './nombres'

const estilos = {
	':root': variablesDe(temas.claro),
	'[data-tema="claro"]': { colorScheme: 'light', ...variablesDe(temas.claro) },
	'[data-tema="anterior"]': { colorScheme: 'light', ...variablesDe(temas.anterior) },
}

const VariablesTema = () => <GlobalStyles styles={estilos} />

export default VariablesTema

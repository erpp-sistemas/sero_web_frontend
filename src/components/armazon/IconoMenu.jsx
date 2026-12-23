// S13-2a: ícono de una sección u opción del menú, por nombre y siempre de línea. Lo usan el menú lateral y las pantallas de
// Configuración que lo muestran (editor del menú y portada), para que se vea igual en los dos lugares.
import PropTypes from 'prop-types'
import * as MUIIcons from '@mui/icons-material'
import { iconos } from '../../tema/nombres'
import { nombreDeLinea } from './menuPersona'

const existe = (nombre) => Boolean(MUIIcons[nombre])

const IconoMenu = ({ nombre, recurso, sx }) => {
	const Componente = MUIIcons[nombreDeLinea(nombre, recurso, existe)]
	return <Componente sx={{ fontSize: iconos.medio, ...sx }} />
}
IconoMenu.propTypes = { nombre: PropTypes.string, recurso: PropTypes.string, sx: PropTypes.object }

export default IconoMenu

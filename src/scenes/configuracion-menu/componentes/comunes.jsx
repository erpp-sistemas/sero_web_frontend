// S07-d: piezas comunes del editor del menú.
import PropTypes from 'prop-types'
import * as MUIIcons from '@mui/icons-material'
import { letra } from '../../../tema/nombres'

// Mismo criterio que el menú lateral (components/armazon/MenuLateral.jsx): ícono por nombre; si no existe, el de siempre.
export const IconoMenu = ({ nombre, sx }) => {
	const Componente = (nombre && MUIIcons[nombre]) || MUIIcons.LocationOn
	return <Componente sx={{ fontSize: letra.seccion, ...sx }} />
}
IconoMenu.propTypes = { nombre: PropTypes.string, sx: PropTypes.object }

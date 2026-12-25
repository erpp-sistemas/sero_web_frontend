// S19 Inicio › "Tu día": un foco rojo o una alerta. Todo el renglón lleva a donde se explica.
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import { ORILLA, RELLENO } from '../../components/piezas/estilos'
import { colores, letra } from '../../tema/nombres'
import { tnum } from '../tableros/gerente/comun'

const RenglonFoco = ({ titulo, detalle, monto, a }) => (
	<Box component="li" sx={{ borderTop: `1px solid ${colores.linea}`, mx: ORILLA }}>
		<Box component={Link} to={a} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 12px', columnGap: 1.5, px: RELLENO, py: 1.25, color: colores.tinta, textDecoration: 'none', '&:hover': { bgcolor: colores.banda }, '&:focus-visible': { outline: `2px solid ${colores.accion}`, outlineOffset: '-2px' } }}>
			<Box component="span" sx={{ minWidth: 0 }}>
				<Typography component="span" sx={{ display: 'block' }}>{titulo}</Typography>
				{(detalle || monto) && <Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{[monto, detalle].filter(Boolean).join(' · ')}</Typography>}
			</Box>
			<Box component="span" aria-hidden sx={{ color: colores.accion }}>›</Box>
		</Box>
	</Box>
)
RenglonFoco.propTypes = { titulo: PropTypes.string.isRequired, detalle: PropTypes.string, monto: PropTypes.string, a: PropTypes.string.isRequired }

export default RenglonFoco

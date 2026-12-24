// S13-2b: el selector de plaza, servicio y proceso arriba del menú lateral. El lugar mide siempre lo mismo: en las pantallas
// que no lo usan queda apagado y dice por qué, para que el menú no brinque al cambiar de pantalla.
import PropTypes from 'prop-types'
import { useLocation } from 'react-router-dom'
import { Box, Tooltip } from '@mui/material'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import SelectorContexto from './SelectorContexto'
import { contextoDe } from './contextoPantalla'
import { colores, iconos, letra, medidas } from '../../tema/nombres'

const LugarContexto = ({ compacto }) => {
	const { pathname } = useLocation()
	const { usa, sinProceso, aviso } = contextoDe(pathname)
	return (
		<Box sx={{ flexShrink: 0, px: 1, pt: 1.5, display: 'flex', justifyContent: 'center' }}>
			{usa ? (
				<SelectorContexto variante={compacto ? 'compacta' : 'lateral'} sinProceso={sinProceso} />
			) : compacto ? (
				<Tooltip title={aviso} placement="right">
					<Box role="img" aria-label={aviso} sx={{ width: 40, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: colores.texto3 }}>
						<PlaceOutlinedIcon sx={{ fontSize: iconos.normal }} />
					</Box>
				</Tooltip>
			) : (
				<Box sx={{ width: '100%', height: medidas.selectorLateral, px: 1, gap: 1.25, display: 'flex', alignItems: 'center', color: colores.texto3, fontSize: letra.apoyo, lineHeight: 1.35 }}>
					<PlaceOutlinedIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} />
					{aviso}
				</Box>
			)}
		</Box>
	)
}
LugarContexto.propTypes = { compacto: PropTypes.bool }

export default LugarContexto

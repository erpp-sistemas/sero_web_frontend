// S13-1b: el logo según el tema de la zona. El normal tiene las letras marino y se pierde sobre fondo oscuro.
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import { useHoja } from './hojas'

const Logo = ({ alto, sx }) => (
	<Box component="img" src={useHoja() === 'oscuro' ? '/sero_claro.png' : '/sero-logo.png'} alt="SERO" sx={{ height: alto, width: 'auto', display: 'block', ...sx }} />
)

Logo.propTypes = { alto: PropTypes.number.isRequired, sx: PropTypes.object }

export default Logo

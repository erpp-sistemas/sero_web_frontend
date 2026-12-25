// S16: "Ficha ›" junto a una cuenta, para llegar a Información (beta) desde una lista. Sin el permiso no se dibuja nada.
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Link } from '@mui/material'
import { letra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { rutaDeCuenta } from '../armazon/buscador'

const EnlaceFicha = ({ cuenta, sx }) => {
	const { puede } = useMisPermisos()
	if (!cuenta || !puede('cuenta_beta', 'read')) return null
	return (
		<Link component={RouterLink} to={rutaDeCuenta('ficha', { cuenta })} underline="hover" onClick={(e) => e.stopPropagation()}
			aria-label={`Abrir la ficha de la cuenta ${cuenta}`} sx={{ fontSize: letra.nota, fontWeight: 500, whiteSpace: 'nowrap', ...sx }}>
			Ficha ›
		</Link>
	)
}
EnlaceFicha.propTypes = { cuenta: PropTypes.string, sx: PropTypes.object }

export default EnlaceFicha

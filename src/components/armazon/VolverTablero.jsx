// S08: "‹ Volver al Tablero de Gerente", arriba de la pantalla a la que se llegó desde el tablero. Lo pone el armazón: las pantallas no cambian.
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, ButtonBase } from '@mui/material'
import { colores } from '../../tema/seroTheme'
import { esDestino, guardarVolver, leerVolver } from '../../hooks/volverTablero'

const VolverTablero = () => {
	const { pathname } = useLocation()
	const navigate = useNavigate()
	const enDetalle = esDestino(pathname)
	const enTablero = pathname.startsWith('/tablero/')
	const volver = enDetalle ? leerVolver() : null
	// Al ir a otra parte de la web (o de regreso en el tablero) ya no aplica: entrar después por el menú no debe mostrarlo.
	useEffect(() => { if (!enDetalle) guardarVolver(null) }, [enDetalle, enTablero])
	if (!volver) return null
	return (
		<Box component="nav" aria-label="Regresar" sx={{ maxWidth: 1320, mx: 'auto', px: { xs: 2, md: 4 }, pt: 1, bgcolor: colores.blanco }}>
			<ButtonBase onClick={() => navigate(volver.url)} sx={{ color: colores.accion, fontSize: 14, fontWeight: 500, minHeight: 32, px: 1, mx: -1, borderRadius: '4px', '&:hover': { textDecoration: 'underline', bgcolor: colores.banda } }}>
				‹ Volver al {volver.nombre}
			</ButtonBase>
		</Box>
	)
}

export default VolverTablero

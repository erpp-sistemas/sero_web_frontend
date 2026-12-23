// S08: "‹ Volver al Tablero de…", arriba de la pantalla a la que se llegó desde el tablero (y en el de Gerente, si se abrió desde el de Dirección). Lo pone el armazón: las pantallas no cambian.
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, ButtonBase } from '@mui/material'
import { colores, esquinas, letra } from '../../tema/nombres'
import { esDestino, guardarVolver, leerVolver } from '../../hooks/volverTablero'

const VolverTablero = () => {
	const { pathname } = useLocation()
	const navigate = useNavigate()
	const enDetalle = esDestino(pathname)
	const enGerente = pathname === '/tablero/gerente'
	const volver = enDetalle ? leerVolver() : enGerente ? leerVolver('direccion') : null
	// Al ir a otra parte de la web (o de regreso en el tablero) ya no aplica: entrar después por el menú no debe mostrarlo.
	// El de Dirección se conserva mientras se va y se viene entre el de Gerente y sus pantallas de detalle.
	useEffect(() => {
		if (enDetalle ? !leerVolver() : !enGerente) guardarVolver(null, 'direccion')
		if (!enDetalle) guardarVolver(null)
	}, [enDetalle, enGerente])
	if (!volver) return null
	return (
		<Box component="nav" aria-label="Regresar" sx={{ maxWidth: 1320, mx: 'auto', px: { xs: 2, md: 4 }, pt: 1, bgcolor: colores.lienzo }}>
			<ButtonBase onClick={() => navigate(volver.url)} sx={{ color: colores.accion, fontSize: letra.cuerpo, fontWeight: 500, minHeight: 32, px: 1, mx: -1, borderRadius: esquinas.control, '&:hover': { textDecoration: 'underline', bgcolor: colores.banda } }}>
				‹ Volver al {volver.nombre}
			</ButtonBase>
		</Box>
	)
}

export default VolverTablero

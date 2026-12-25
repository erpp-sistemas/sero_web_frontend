// Tablero de Gerente › Gente: la ficha de Usuarios (misma API, permisos y auditoría) sin salir del tablero, p. ej. para capturar
// el jefe directo. Con cambios sin guardar, cerrar (también con Atrás) pregunta primero.
import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import PanelLateral from '../../scenes/tableros/gerente/PanelLateral'
import EditarUsuario from '../../scenes/usuarios/EditarUsuario'
import { colores, letra } from '../../tema/nombres'

const PanelUsuario = ({ id, nombre, onCerrar, onGuardado }) => {
	const [pendientes, setPendientes] = useState(false)
	const [preguntar, setPreguntar] = useState(false)
	const panel = useRef(null)
	const salida = useRef(false)
	const antesDeCerrar = () => {
		if (!pendientes || salida.current) return true
		setPreguntar(true)
		return false
	}
	return (
		<PanelLateral titulo={nombre || 'Usuario'} subtitulo="Ficha de usuario" onCerrar={onCerrar} antesDeCerrar={antesDeCerrar} control={panel}>
			<EditarUsuario enPanel idFijo={id} salida={salida} onPendientes={setPendientes} onGuardado={onGuardado} onCancelar={() => panel.current.cerrar()} />
			<Box sx={{ mt: 2 }}>
				<Button href={`/usuarios/${id}`} target="_blank" rel="noopener" size="small" sx={{ height: 32, ml: -1 }}>Abrir en Usuarios, en otra pestaña ›</Button>
			</Box>
			<Dialog open={preguntar} onClose={() => setPreguntar(false)} maxWidth="xs" fullWidth>
				<DialogTitle sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>Tienes cambios sin guardar</DialogTitle>
				<DialogContent><Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>Si cierras ahora, se pierden.</Typography></DialogContent>
				<DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1, '& > button': { whiteSpace: 'nowrap', ml: '0 !important' } }}>
					<Button variant="contained" onClick={() => setPreguntar(false)} autoFocus>Seguir editando</Button>
					<Button variant="outlined" onClick={() => { salida.current = true; panel.current.cerrar({ sinPreguntar: true }) }}>Cerrar sin guardar</Button>
				</DialogActions>
			</Dialog>
		</PanelLateral>
	)
}
PanelUsuario.propTypes = { id: PropTypes.number.isRequired, nombre: PropTypes.string, onCerrar: PropTypes.func.isRequired, onGuardado: PropTypes.func }

export default PanelUsuario

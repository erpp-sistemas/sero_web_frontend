// S08: panel lateral del tablero. Al cerrarlo todo sigue igual: el tablero nunca se desmonta.
// Es el panel de toda la web: Atrás (del navegador o el gesto del teléfono) lo cierra sin salir de la pantalla (hooks/useCapa.js).
// antesDeCerrar: devuelve false para no cerrar todavía (algo sin enviar). control.current.cerrar({ sinPreguntar: true }) lo cierra.
import { useEffect } from 'react'
import PropTypes from 'prop-types'
import { Box, Drawer, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import useCapa from '../../../hooks/useCapa'
import { colores, letra } from '../../../tema/nombres'
import { tnum } from './comun'
import { Accion } from './piezas'

const PanelLateral = ({ titulo, subtitulo, atras, onCerrar, antesDeCerrar, control, contenido, children }) => {
	const cerrar = useCapa(true, onCerrar, antesDeCerrar)
	useEffect(() => { if (control) control.current = { cerrar } }, [control, cerrar])
	return (
	<Drawer anchor="right" open onClose={() => cerrar()} PaperProps={{ ref: contenido, 'aria-labelledby': 'panel-titulo', role: 'dialog', 'aria-modal': true, sx: { width: { xs: '100%', sm: 640 }, maxWidth: '100%' } }}>
		<Box sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: colores.flotante, borderBottom: `1px solid ${colores.linea}`, px: 3, py: 2, display: 'flex', gap: 2, alignItems: 'flex-start' }}>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				{atras && <Accion onClick={atras.hacer} sx={{ minHeight: 24 }}>‹ {atras.texto}</Accion>}
				<Typography id="panel-titulo" component="h2" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>{titulo}</Typography>
				{subtitulo && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{subtitulo}</Typography>}
			</Box>
			<IconButton onClick={() => cerrar()} aria-label="Cerrar" size="small"><CloseIcon /></IconButton>
		</Box>
		<Box sx={{ px: 3, py: 2 }}>{children}</Box>
	</Drawer>
	)
}
PanelLateral.propTypes = {
	titulo: PropTypes.string.isRequired, subtitulo: PropTypes.node, atras: PropTypes.object, onCerrar: PropTypes.func.isRequired,
	antesDeCerrar: PropTypes.func, control: PropTypes.object, contenido: PropTypes.object, children: PropTypes.node,
}

export default PanelLateral

// S22-d: los casos de un aviso de Hoy en campo, con su acción. Es el panel de toda la web: Atrás lo cierra, y al volver de la pantalla a la
// que lleve se ve otra vez (el aviso abierto va en la dirección).
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import { Accion } from '../../tableros/gerente/piezas'
import { colores, letra } from '../../../tema/nombres'
import { tituloDeAviso } from './hoy'

// Con cada acción en null no se muestra (la persona no tiene ese permiso o el aviso no la lleva).
const PanelAviso = ({ aviso, onCerrar, onAbrirGestor, onCompletar, onIncidencias }) => (
	<PanelLateral titulo={tituloDeAviso(aviso.tipo)} subtitulo={aviso.texto} onCerrar={onCerrar}>
		{(onCompletar || onIncidencias) && (
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mb: 1.5 }}>
				{onCompletar && <Accion onClick={() => onCompletar()}>{aviso.tipo === 'sin_sincronizar_anterior' ? 'Ver esas visitas ›' : 'Completar ›'}</Accion>}
				{onIncidencias && <Accion onClick={onIncidencias}>Justificar o corregir ›</Accion>}
			</Box>
		)}
		<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
			{(aviso.casos ?? []).map((c, i) => (
				<Box component="li" key={`${c.id_usuario}-${i}`} sx={{ py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
					<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{c.nombre}</Typography>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{c.detalle}</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 0.25 }}>
						<Accion onClick={() => onAbrirGestor(c.id_usuario)} aria-label={`Ver el día de ${c.nombre}`}>Ver su día ›</Accion>
						{onCompletar && aviso.casos.length > 1 && <Accion onClick={() => onCompletar(c.id_usuario)} aria-label={`Ver las visitas de ${c.nombre}`}>Ver sus visitas ›</Accion>}
					</Box>
				</Box>
			))}
		</Box>
	</PanelLateral>
)

PanelAviso.propTypes = {
	aviso: PropTypes.shape({ tipo: PropTypes.string, texto: PropTypes.string, casos: PropTypes.array }).isRequired,
	onCerrar: PropTypes.func.isRequired,
	onAbrirGestor: PropTypes.func.isRequired,
	onCompletar: PropTypes.func,
	onIncidencias: PropTypes.func,
}

export default PanelAviso

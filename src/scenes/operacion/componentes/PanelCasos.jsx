// S22-e: los casos de un problema de un gestor en el periodo, un día por renglón, con su enlace a ese día.
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import { Accion } from '../../tableros/gerente/piezas'
import { colores, letra } from '../../../tema/nombres'
import { TIPOS_CASO, diaTexto, totalCasos } from './desempeno'

// onCompletar: null si la persona no puede completar visitas.
const PanelCasos = ({ nombre, tipo, casos, onCerrar, onVerDia, onCompletar }) => {
	const { titulo, filtro, dia } = TIPOS_CASO[tipo]
	return (
		<PanelLateral titulo={nombre} subtitulo={`${titulo}: ${totalCasos(casos, tipo)} en el periodo`} onCerrar={onCerrar}>
			{casos.length === 0 && <Typography sx={{ color: colores.tinta }}>Ya no hay ninguno en este periodo.</Typography>}
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{casos.map((c) => (
					<Box component="li" key={c.fecha} sx={{ py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
						<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{diaTexto(c.fecha)}</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{dia(c)}</Typography>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 0.25 }}>
							{onCompletar && tipo === 'incompletas' && <Accion onClick={() => onCompletar(c.fecha)} aria-label={`Completar las visitas del ${diaTexto(c.fecha).toLowerCase()}`}>Completar ›</Accion>}
							<Accion onClick={() => onVerDia(c.fecha, filtro)} aria-label={`Ver el ${diaTexto(c.fecha).toLowerCase()} de ${nombre}`}>Ver su día ›</Accion>
						</Box>
					</Box>
				))}
			</Box>
		</PanelLateral>
	)
}
PanelCasos.propTypes = {
	nombre: PropTypes.string.isRequired, tipo: PropTypes.oneOf(Object.keys(TIPOS_CASO)).isRequired, casos: PropTypes.array.isRequired,
	onCerrar: PropTypes.func.isRequired, onVerDia: PropTypes.func.isRequired, onCompletar: PropTypes.func,
}

export default PanelCasos

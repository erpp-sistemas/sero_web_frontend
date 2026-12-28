// S22-b: las incidencias de asistencia de un gestor en el periodo de Desempeño. Aquí se ven; se justifican o corrigen en Asistencia (beta).
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { ESTADO_INCIDENCIA, diaTexto, tnum } from '../../asistencia/componentes/utilidades'
import PanelLateral from '../../tableros/gerente/PanelLateral'
import { ChipEstado } from '../../usuarios/componentes/comunes'

const PanelIncidencias = ({ gestor, lista, desde, hasta, onCerrar }) => (
	<PanelLateral titulo={gestor.nombre} subtitulo="Incidencias de asistencia del periodo" onCerrar={onCerrar}>
		{lista.length === 0 && <Typography sx={{ color: colores.tinta }}>Todo bien: no hay nada por aclarar.</Typography>}
		{lista.map((x) => (
			<Box key={`${x.fecha}-${x.tipo}`} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1.25, ...tnum }}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
					<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{x.titulo}</Typography>
					<ChipEstado tipo={ESTADO_INCIDENCIA[x.estado].tipo}>{ESTADO_INCIDENCIA[x.estado].texto}</ChipEstado>
				</Box>
				<Typography sx={{ color: colores.texto2 }}>{diaTexto(x.fecha).replace(/^./, (l) => l.toUpperCase())}. {x.detalle}</Typography>
				{x.justificacion && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{x.justificacion.razon_texto}: &quot;{x.justificacion.comentario}&quot;</Typography>}
			</Box>
		))}
		<Button component={RouterLink} to={`/asistencia-beta?vista=incidencias&estado=todas&persona=${gestor.id_usuario}&desde=${desde}&hasta=${hasta}`} variant="outlined" sx={{ mt: 2 }}>Justificar o corregir</Button>
	</PanelLateral>
)
PanelIncidencias.propTypes = { gestor: PropTypes.object.isRequired, lista: PropTypes.array.isRequired, desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired, onCerrar: PropTypes.func.isRequired }
export default PanelIncidencias

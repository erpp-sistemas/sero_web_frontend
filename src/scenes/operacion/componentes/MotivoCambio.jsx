// S05-H5.13: motivo de catálogo (obligatorio) y comentario (opcional; obligatorio con "Otro") de un cambio de evidencia.
// Lo usan cambiar foto, corregir ubicación, deshacer y la carga masiva.
import PropTypes from 'prop-types'
import { MenuItem, TextField } from '@mui/material'
import { Campo } from '../../usuarios/componentes/comunes'

const MotivoCambio = ({ id, motivos, motivo, comentario, onMotivo, onComentario, errores, ayudaComentario, filasComentario = 2, comentarioObligatorio = false }) => (
	<>
		<Campo id={`${id}-motivo`} etiqueta="Motivo" error={errores.motivo} obligatorio>
			<TextField id={`${id}-motivo`} select size="small" fullWidth value={motivo} onChange={(e) => onMotivo(e.target.value)} SelectProps={{ displayEmpty: true }}>
				<MenuItem value="" disabled>Elige el motivo</MenuItem>
				{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
			</TextField>
		</Campo>
		<Campo
			id={`${id}-comentario`}
			etiqueta={motivo === 'otro' || comentarioObligatorio ? 'Comentario' : 'Comentario (opcional)'}
			obligatorio={motivo === 'otro' || comentarioObligatorio}
			error={errores.comentario}
			ayuda={ayudaComentario ?? `${comentario.trim().length}/300 · Queda en el historial.`}
		>
			<TextField id={`${id}-comentario`} size="small" multiline minRows={filasComentario} fullWidth value={comentario} onChange={(e) => onComentario(e.target.value.slice(0, 300))} />
		</Campo>
	</>
)

MotivoCambio.propTypes = {
	id: PropTypes.string.isRequired,
	motivos: PropTypes.arrayOf(PropTypes.shape({ clave: PropTypes.string, texto: PropTypes.string })).isRequired,
	motivo: PropTypes.string.isRequired,
	comentario: PropTypes.string.isRequired,
	onMotivo: PropTypes.func.isRequired,
	onComentario: PropTypes.func.isRequired,
	errores: PropTypes.object.isRequired,
	ayudaComentario: PropTypes.string,
	filasComentario: PropTypes.number,
	comentarioObligatorio: PropTypes.bool,
}

export default MotivoCambio

// S22-b: una pregunta con pocas respuestas, a la vista (nunca escondidas en una lista). Ninguna viene elegida.
import PropTypes from 'prop-types'
import { Box, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'

const Opciones = ({ id, etiqueta, opciones, valor, onCambio, error, enLinea = false, sx }) => (
	<Box sx={sx}>
		<Typography id={`${id}-titulo`} sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, mb: 0.25 }}>{etiqueta}</Typography>
		<RadioGroup id={id} tabIndex={-1} row={enLinea} aria-labelledby={`${id}-titulo`} aria-describedby={error ? `${id}-error` : undefined} value={valor} onChange={(e) => onCambio(e.target.value)} sx={{ outline: 'none' }}>
			{opciones.map((o) => (
				<FormControlLabel key={o.clave} value={o.clave} control={<Radio size="small" />} label={o.texto}
					sx={{ minHeight: 36, mr: enLinea ? 2.5 : 0, '& .MuiFormControlLabel-label': { fontSize: letra.cuerpo, color: colores.tinta } }} />
			))}
		</RadioGroup>
		{error && <Typography id={`${id}-error`} role="alert" sx={{ fontSize: letra.nota, color: colores.error }}>{error}</Typography>}
	</Box>
)
Opciones.propTypes = {
	id: PropTypes.string.isRequired, etiqueta: PropTypes.string.isRequired, opciones: PropTypes.arrayOf(PropTypes.shape({ clave: PropTypes.string, texto: PropTypes.string })).isRequired,
	valor: PropTypes.string.isRequired, onCambio: PropTypes.func.isRequired, error: PropTypes.string, enLinea: PropTypes.bool, sx: PropTypes.object,
}
export default Opciones

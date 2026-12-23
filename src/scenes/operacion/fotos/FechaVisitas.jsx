// S05-H5.18-a Fotos de las visitas: "Fecha de las visitas" para toda la carga (opcional). Con ella, los archivos que no traen
// fecha en el nombre (solo CUENTA TIPO) buscan la visita de ese día; si el nombre trae la suya, gana la del nombre.
import PropTypes from 'prop-types'
import { Box, Button, TextField, Typography } from '@mui/material'
import { altos, colores, letra } from '../../../tema/nombres'
import { mono } from './comun'

// Hoy en México (regla 11): nunca toISOString().
export const hoyMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

const FechaVisitas = ({ id, valor, onCambio, deshabilitado }) => (
	<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', flexWrap: 'wrap', mb: 2 }}>
		<TextField
			id={id} type="date" size="small" label="Fecha de las visitas (opcional)" value={valor ?? ''} disabled={deshabilitado}
			onChange={(e) => onCambio(e.target.value || null)} InputLabelProps={{ shrink: true }} inputProps={{ max: hoyMexico() }} sx={{ width: 240 }}
		/>
		{valor && <Button size="small" sx={{ height: altos.control }} disabled={deshabilitado} onClick={() => onCambio(null)}>Quitar fecha</Button>}
		<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, flex: '1 1 320px', pt: 1 }}>
			Si la eliges, los archivos pueden llamarse solo CUENTA TIPO (ej. <Box component="span" sx={mono}>101-1-338080 F.jpg</Box>). Si un nombre trae su propia fecha, se usa esa.
		</Typography>
	</Box>
)
FechaVisitas.propTypes = { id: PropTypes.string.isRequired, valor: PropTypes.string, onCambio: PropTypes.func.isRequired, deshabilitado: PropTypes.bool }

export default FechaVisitas

// S22-c: las visitas y lo que le falta a cada una. Un solo componente para Operación › Gestiones por completar y el panel
// de visitas del Tablero de Gerente. En el teléfono, lo que falta y los botones van debajo de la cuenta.
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'
import EnlaceFicha from '../cuenta/EnlaceFicha'

const tnum = { fontFeatureSettings: '"tnum"' }
const soloAncha = { display: { xs: 'none', sm: 'table-cell' } }

// filas: { clave, hora ('HH:MM'), cuenta, estatus, tarea, domicilio?, apagada? }. como(fila) = la columna "columna"; acciones(fila) = botones.
const TablaVisitas = ({ filas, etiqueta, columna = 'Cómo quedó', como, acciones }) => (
	<TableContainer sx={{ bgcolor: 'transparent' }}>
		<Table size="small" aria-label={etiqueta} sx={{ '& td, & th': { fontSize: letra.apoyo, px: '8px', verticalAlign: 'top' } }}>
			<TableHead>
				<TableRow>
					<TableCell sx={{ width: 64 }}>Hora</TableCell>
					<TableCell>Cuenta</TableCell>
					<TableCell sx={soloAncha}>{columna}</TableCell>
					{acciones && <TableCell sx={{ ...soloAncha, textAlign: 'right' }}>Qué hacer</TableCell>}
				</TableRow>
			</TableHead>
			<TableBody>
				{filas.map((v) => (
					<TableRow key={v.clave} sx={v.apagada ? { '& *': { color: colores.texto3 } } : undefined}>
						<TableCell sx={tnum}>{v.hora}</TableCell>
						<TableCell sx={{ overflowWrap: 'anywhere' }}>
							<Box component="span" sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}>{v.cuenta}</Box>
							<EnlaceFicha cuenta={v.cuenta} sx={{ ml: 1 }} />
							<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{[v.estatus, v.tarea].filter(Boolean).join(', ')}</Typography>
							{v.domicilio && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{v.domicilio}</Typography>}
							<Box sx={{ display: { sm: 'none' }, mt: 0.75 }}>
								{como(v)}
								{acciones && <Box sx={{ mt: 0.75 }}>{acciones(v)}</Box>}
							</Box>
						</TableCell>
						<TableCell sx={{ ...soloAncha, minWidth: 140 }}>{como(v)}</TableCell>
						{acciones && <TableCell sx={{ ...soloAncha, textAlign: 'right' }}>{acciones(v)}</TableCell>}
					</TableRow>
				))}
			</TableBody>
		</Table>
	</TableContainer>
)
TablaVisitas.propTypes = {
	filas: PropTypes.arrayOf(PropTypes.shape({ clave: PropTypes.string, hora: PropTypes.string, cuenta: PropTypes.string })).isRequired,
	etiqueta: PropTypes.string.isRequired, columna: PropTypes.string, como: PropTypes.func.isRequired, acciones: PropTypes.func,
}

export default TablaVisitas

// S07-d: historial de cambios del menú con Deshacer (D10: el cambio más reciente de cada cosa). Si no se puede
// deshacer, se dice por qué en lugar del botón.
import PropTypes from 'prop-types'
import { Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import UndoIcon from '@mui/icons-material/Undo'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import { filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'

const fecha = (iso) => {
	if (!iso) return ''
	const d = new Date(String(iso).replace('Z', ''))
	return d.toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const Historial = ({ cambios, cargando, error, puedeEditar, ocupado, onDeshacer, onReintentar }) => {
	if (cargando) return <EsqueletoTabla columnas={4} filas={6} />
	if (error) return <EstadoPantalla titulo="No se pudo cargar el historial" descripcion={error} accion={<Button variant="outlined" onClick={onReintentar}>Reintentar</Button>} />
	if (!cambios.length) return <EstadoPantalla titulo="Todavía no hay cambios" descripcion="Aquí aparecerá cada cambio que se haga al menú, con quién lo hizo y la opción de deshacerlo." />
	return (
		<Tarjeta aria-label="Historial del menú" sx={{ pt: 0 }}>
		<TableContainer sx={{ ...tablaAlFinal, borderTop: 'none', borderTopLeftRadius: esquinas.tarjeta, borderTopRightRadius: esquinas.tarjeta }}>
			<Table size="small" aria-label="Historial de cambios del menú" sx={{ minWidth: 640 }}>
				<TableHead>
					<TableRow>
						<TableCell sx={{ width: 150 }}>Cuándo</TableCell>
						<TableCell sx={{ width: 170 }}>Quién</TableCell>
						<TableCell>Cambio</TableCell>
						<TableCell sx={{ width: 230 }}>Deshacer</TableCell>
					</TableRow>
				</TableHead>
				<TableBody>
					{cambios.map((c) => (
						<TableRow key={c.id_cambio} sx={filaSolida}>
							<TableCell sx={{ fontSize: letra.apoyo, color: colores.texto2, whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fecha(c.fecha)}</TableCell>
							<TableCell sx={{ fontSize: letra.apoyo }}>{c.actor}</TableCell>
							<TableCell sx={{ fontSize: letra.apoyo }}>
								<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
									<span>{c.resumen}</span>
									{c.deshecho && <ChipEstado tipo="neutro">Deshecho</ChipEstado>}
								</Box>
								{c.motivo && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Motivo: {c.motivo}</Typography>}
							</TableCell>
							<TableCell sx={{ fontSize: letra.nota, color: colores.texto3 }}>
								{c.puede_deshacer && puedeEditar ? (
									<Button size="small" variant="text" startIcon={<UndoIcon />} disabled={ocupado} onClick={() => onDeshacer(c)}>
										Deshacer
									</Button>
								) : (
									c.motivo_no_deshacer ?? (c.accion === 'deshacer' ? '' : !puedeEditar ? 'Necesitas permiso de editar el menú.' : '')
								)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</TableContainer>
		</Tarjeta>
	)
}

Historial.propTypes = {
	cambios: PropTypes.array.isRequired,
	cargando: PropTypes.bool,
	error: PropTypes.string,
	puedeEditar: PropTypes.bool,
	ocupado: PropTypes.bool,
	onDeshacer: PropTypes.func.isRequired,
	onReintentar: PropTypes.func.isRequired,
}

export default Historial

// S05 Operación (beta), detalle del gestor: lista de sus cuentas asignadas pendientes (id_estatus_asignacion = 1;
// la app las pasa a 0 al registrar la gestión). Se abre desde "Pendientes: N cuentas".
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { colores, esquinas, fuentes, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionPendientesGestorRequest } from '../../../api/operacion'
import { numero } from './utilidades'

const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

const DialogoPendientes = ({ abierto, contexto, idUsuario, nombre, onCerrar }) => {
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [buscar, setBuscar] = useState('')

	useEffect(() => {
		if (!abierto) return undefined
		let vigente = true
		setDatos(null)
		setError('')
		setBuscar('')
		operacionPendientesGestorRequest(contexto, idUsuario)
			.then(({ data }) => vigente && setDatos(data))
			.catch((e) => vigente && setError(mensajeDeError(e, 'No se pudieron cargar las cuentas pendientes.')))
		return () => {
			vigente = false
		}
	}, [abierto, contexto, idUsuario])

	const filtradas = useMemo(() => {
		const q = buscar.trim().toLowerCase()
		return (datos?.cuentas ?? []).filter((c) => !q || c.cuenta.toLowerCase().includes(q) || (c.tarea ?? '').toLowerCase().includes(q))
	}, [datos, buscar])

	return (
		<Dialog open={abierto} onClose={onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-pendientes">
			<DialogTitle id="titulo-pendientes" sx={{ pr: 6 }}>
				<Typography component="span" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta, display: 'block' }}>Cuentas asignadas sin visitar</Typography>
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2, display: 'block' }}>
					{nombre}: cuentas asignadas y todavía sin visita registrada{datos ? ` (${numero(datos.total)} ${datos.total === 1 ? 'cuenta' : 'cuentas'})` : ''}
				</Typography>
				<IconButton onClick={onCerrar} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}>
					<CloseIcon />
				</IconButton>
			</DialogTitle>
			<DialogContent dividers>
				{error && <Typography role="alert" sx={{ color: colores.error }}>{error}</Typography>}
				{!error && !datos && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={32} />)}
				{datos && datos.total === 0 && <Typography sx={{ color: colores.texto2 }}>No tiene cuentas asignadas sin visitar.</Typography>}
				{datos && datos.total > 0 && (
					<>
						<TextField
							size="small"
							fullWidth
							placeholder="Buscar cuenta o tarea"
							value={buscar}
							onChange={(e) => setBuscar(e.target.value)}
							inputProps={{ 'aria-label': 'Buscar cuenta o tarea' }}
							sx={{ mb: 1.5 }}
						/>
						<TableContainer sx={{ maxHeight: 420, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta }}>
							<Table size="small" stickyHeader aria-label="Cuentas asignadas sin visitar" sx={{ '& td, & th': { fontSize: letra.apoyo, py: '6px', px: '12px' } }}>
								<TableHead>
									<TableRow>
										<TableCell>Cuenta</TableCell>
										<TableCell>Tarea</TableCell>
										<TableCell>Asignada</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{filtradas.map((c) => (
										<TableRow key={`${c.cuenta}-${c.asignada}-${c.tarea}`}>
											<TableCell sx={mono}>{c.cuenta}</TableCell>
											<TableCell>{c.tarea ?? '—'}</TableCell>
											<TableCell sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>{c.asignada ?? '—'}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
						{filtradas.length === 0 && <Box sx={{ color: colores.texto2, py: 1 }}>Ninguna cuenta coincide.</Box>}
					</>
				)}
			</DialogContent>
		</Dialog>
	)
}

DialogoPendientes.propTypes = {
	abierto: PropTypes.bool,
	contexto: PropTypes.object,
	idUsuario: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
	nombre: PropTypes.string,
	onCerrar: PropTypes.func.isRequired,
}

export default DialogoPendientes

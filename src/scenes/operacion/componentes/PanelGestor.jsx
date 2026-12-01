// S05-H5.1: panel lateral simple con las visitas del día de un gestor, en orden (hora, cuenta, estatus, ¿completa?).
// El detalle completo del gestor será otra fase.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { Box, ButtonBase, Drawer, IconButton, Skeleton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { colores } from '../../../tema/seroTheme'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { operacionVisitasGestorRequest } from '../../../api/operacion'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { hora, numero } from './utilidades'

const falta = (v) => {
	const lista = []
	if (!v.fachada) lista.push('fachada')
	if (v.requiere_evidencia && !v.evidencia) lista.push('evidencia')
	if (!v.ubicacion) lista.push('ubicación')
	return lista
}

const ChipVisita = ({ visita }) => {
	if (visita.estado === 'completa') return <ChipEstado tipo="exito">Completa</ChipEstado>
	const f = falta(visita)
	if (visita.estado === 'pendiente') return <ChipEstado tipo="neutro">Foto pendiente</ChipEstado>
	return <ChipEstado tipo="advertencia">Falta {f.join(', ') || 'información'}</ChipEstado>
}
ChipVisita.propTypes = { visita: PropTypes.object.isRequired }

const PanelGestor = ({ gestor, contexto, fecha, version, onCerrar }) => {
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const idUsuario = gestor?.id_usuario

	// Al abrir otro gestor: limpia y carga.
	useEffect(() => {
		setDatos(null)
		setError('')
	}, [idUsuario, contexto, fecha])

	// Carga al abrir y otra vez cada que la pantalla se actualiza (version), sin vaciar lo que ya se ve.
	useEffect(() => {
		if (!idUsuario) return undefined
		let vigente = true
		operacionVisitasGestorRequest(contexto, idUsuario, fecha)
			.then(({ data }) => {
				if (!vigente) return
				setDatos(data)
				setError('')
			})
			.catch((e) => vigente && setError(mensajeDeError(e, 'No se pudieron cargar las visitas.')))
		return () => {
			vigente = false
		}
	}, [idUsuario, contexto, fecha, version])

	return (
		<Drawer
			anchor="right"
			open={Boolean(gestor)}
			onClose={onCerrar}
			PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, border: 'none', borderLeft: `1px solid ${colores.linea}`, boxShadow: '0 8px 24px rgba(15,35,64,.10)' } }}
		>
			{gestor && (
				<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
					<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, px: 3, pt: 3, pb: 2, borderBottom: `1px solid ${colores.linea}` }}>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography variant="overline" component="p" sx={{ textTransform: 'uppercase', display: 'block' }}>
								Visitas del día
							</Typography>
							<Typography sx={{ fontSize: 20, fontWeight: 300, color: colores.tinta, mt: 0.5 }}>{gestor.nombre}</Typography>
							<Typography sx={{ color: colores.texto2, mt: 0.5, fontSize: 13 }}>
								Entrada {gestor.entrada ? hora(gestor.entrada) : 'sin registro'}
								{gestor.salida ? ` · Salida ${hora(gestor.salida)}` : ''} · {numero(gestor.visitas)} {gestor.visitas === 1 ? 'visita' : 'visitas'}
							</Typography>
							{/* S05-H5.2: detalle completo (ruta de visitas, fotos y señales) */}
							<ButtonBase
								component={Link}
								to={`/operacion/gestor/${gestor.id_usuario}${fecha ? `?fecha=${fecha}` : ''}`}
								sx={{ mt: 1, color: colores.marino, fontSize: 14, borderRadius: '4px', '&:hover': { textDecoration: 'underline' } }}
							>
								Ver ruta, fotos y señales ›
							</ButtonBase>
						</Box>
						<IconButton onClick={onCerrar} aria-label="Cerrar panel" sx={{ mt: -0.5, mr: -1 }}>
							<CloseIcon />
						</IconButton>
					</Box>
					<Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 1 }}>
						{error && (
							<Box role="alert" sx={{ display: 'flex', gap: 1, alignItems: 'center', color: '#B42318', py: 2 }}>
								<ErrorOutlineIcon sx={{ fontSize: 20 }} />
								<Typography>{error}</Typography>
							</Box>
						)}
						{!error && !datos && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={44} />)}
						{datos && datos.visitas.length === 0 && (
							<Typography sx={{ color: colores.texto2, py: 3 }}>No ha registrado visitas hoy en este proceso.</Typography>
						)}
						{datos && datos.visitas.length > 0 && (
							<Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label="Visitas en orden">
								{datos.visitas.map((v, i) => (
									<Box component="li" key={`${v.fecha}-${v.cuenta}-${i}`} sx={{ display: 'grid', gridTemplateColumns: '48px 1fr', gap: 1.5, py: 1.25, borderTop: i === 0 ? 'none' : `1px solid ${colores.linea}` }}>
										<Typography sx={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12, color: colores.texto2, pt: '2px' }}>
											{hora(v.fecha)}
										</Typography>
										<Box sx={{ minWidth: 0 }}>
											<Typography sx={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12, color: colores.tinta }}>{v.cuenta}</Typography>
											<Typography sx={{ fontSize: 13, color: colores.texto2 }}>
												{v.estatus_predio ?? 'Sin estatus'}
												{v.tarea ? ` · ${v.tarea}` : ''}
											</Typography>
											<Box sx={{ mt: 0.5 }}>
												<ChipVisita visita={v} />
											</Box>
										</Box>
									</Box>
								))}
							</Box>
						)}
					</Box>
				</Box>
			)}
		</Drawer>
	)
}

PanelGestor.propTypes = {
	gestor: PropTypes.object,
	contexto: PropTypes.object.isRequired,
	fecha: PropTypes.string,
	version: PropTypes.number,
	onCerrar: PropTypes.func.isRequired,
}

export default PanelGestor

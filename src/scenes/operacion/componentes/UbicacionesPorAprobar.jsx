// S05-H5.9: bandeja "Ubicaciones por aprobar" y diálogo para aprobar o rechazar una corrección de ubicación (con
// motivo, queda en la auditoría). Quien la pidió no puede resolverla (un Superadmin sí).
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Skeleton, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionAprobarUbicacionRequest, operacionRechazarUbicacionRequest, operacionUbicacionesPendientesRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import MapaPunto from './MapaPunto'
import { distanciaTexto, hora, numero } from './utilidades'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : '')
const pt = (lat, lon) => (lat !== null && lat !== undefined && lon !== null && lon !== undefined ? { lat: Number(lat), lon: Number(lon) } : null)

// Una línea de texto que describe la corrección.
export const textoCorreccion = (c) => {
	if (c.accion === 'restaurar') return 'Volver a la ubicación original'
	const partes = [`${c.motivo_texto}${c.descripcion ? `: ${c.descripcion}` : ''}`, c.fuente === 'domicilio' ? 'ubicación del domicilio, no del gestor' : c.fuente_texto]
	if (c.metros_desde_original !== null && c.metros_desde_original !== undefined) partes.push(`a ${distanciaTexto(c.metros_desde_original).replace('≈ ', '')} de la original`)
	else partes.push('la visita no tenía ubicación')
	return partes.join(' · ')
}

// pedido: { correccion, aprobar }
export const DialogoResolverUbicacion = ({ pedido, contexto, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [errorMotivo, setErrorMotivo] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setMotivo(''); setErrorMotivo(''); setError('') }, [pedido])
	if (!pedido) return null
	const { correccion: c, aprobar } = pedido
	const enviar = async () => {
		const m = motivo.trim()
		if (m.length < 10) return setErrorMotivo('Escribe el motivo (al menos 10 caracteres).')
		setEnviando(true)
		setError('')
		try {
			await (aprobar ? operacionAprobarUbicacionRequest : operacionRechazarUbicacionRequest)(contexto, c.id, m)
			onHecho(aprobar ? 'Corrección aprobada: la visita ya usa la nueva ubicación.' : 'Corrección rechazada.')
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
		return undefined
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-resolver-ubicacion">
			<DialogTitle id="titulo-resolver-ubicacion">
				<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>
					{aprobar ? 'Aprobar corrección de ubicación' : 'Rechazar corrección de ubicación'}
				</Typography>
				<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block', mt: 0.5 }}>
					Cuenta <Box component="span" sx={mono}>{c.cuenta}</Box> · {textoCorreccion(c)}
				</Typography>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
				<Typography sx={{ fontSize: 13, color: colores.texto2 }}>Pedido por {c.hecho_por ?? '—'}: “{c.comentario}”</Typography>
				<LimiteMapa alto={220}>
					<MapaPunto alto={220} original={pt(c.latitud_original, c.longitud_original)} nuevo={c.accion === 'corregir' ? pt(c.latitud, c.longitud) : null} />
				</LimiteMapa>
				<Typography sx={{ fontSize: 12, color: colores.texto3 }}>O = ubicación original de la app{c.accion === 'corregir' ? ' · N = nueva' : ''}</Typography>
				<Campo id="resolver-ubicacion-motivo" etiqueta={aprobar ? 'Motivo de la aprobación' : 'Motivo del rechazo'} error={errorMotivo} ayuda="Queda en la auditoría." obligatorio>
					<TextField id="resolver-ubicacion-motivo" multiline minRows={2} fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} />
				</Campo>
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant={aprobar ? 'contained' : 'outlined'} onClick={enviar} disabled={enviando} sx={aprobar ? undefined : { color: '#B42318', borderColor: '#F3C5C1' }}>
					{enviando ? 'Guardando…' : aprobar ? 'Aprobar' : 'Rechazar'}
				</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoResolverUbicacion.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

// filtro opcional { idGestor, fecha } (desde el detalle del gestor)
const UbicacionesPorAprobar = ({ abierto, contexto, filtro, onCerrar, onCambio }) => {
	const navigate = useNavigate()
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [resolver, setResolver] = useState(null)

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await operacionUbicacionesPendientesRequest(contexto)
			setDatos(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudieron cargar las correcciones por aprobar.'))
		}
	}, [contexto])

	useEffect(() => {
		if (!abierto) return
		setDatos(null)
		setAviso('')
		cargar()
	}, [abierto, cargar])

	const lista = (datos?.correcciones ?? []).filter((c) => !filtro || (c.id_gestor === Number(filtro.idGestor) && c.fecha_gestion.slice(0, 10) === filtro.fecha))

	return (
		<>
			<Dialog open={abierto} onClose={onCerrar} maxWidth="md" fullWidth aria-labelledby="titulo-ubicaciones-por-aprobar">
				<DialogTitle id="titulo-ubicaciones-por-aprobar" sx={{ pr: 6 }}>
					<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>Ubicaciones por aprobar</Typography>
					<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block' }}>
						Correcciones de ubicación pedidas desde Operación{filtro ? ' para este gestor y día' : ''}{datos ? ` · ${numero(lista.length)}` : ''}. Solo cuentan cuando se aprueban; la ubicación de la app no cambia.
					</Typography>
					<IconButton onClick={onCerrar} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}><CloseIcon /></IconButton>
				</DialogTitle>
				<DialogContent dividers>
					{aviso && <Alert severity="success" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
					{error && <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>}>{error}</Alert>}
					{!error && !datos && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height={72} />)}
					{datos && lista.length === 0 && <Typography sx={{ color: colores.texto2, py: 2 }}>No hay correcciones de ubicación por aprobar.</Typography>}
					{lista.map((c) => (
						<Box key={c.id} sx={{ py: 2, borderTop: `1px solid ${colores.linea}` }}>
							<Typography sx={{ fontSize: 14, fontWeight: 500, color: colores.tinta }}>{textoCorreccion(c)}</Typography>
							<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
								<Box component="span" sx={mono}>{c.cuenta}</Box> · {c.gestor ?? `Gestor ${c.id_gestor}`} · visita del {fechaCorta(c.fecha_gestion)} a las {hora(c.fecha_gestion)}
							</Typography>
							<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
								Pedido por {c.hecho_por ?? '—'} el {fechaCorta(c.creado_en)} a las {hora(c.creado_en)}: “{c.comentario}”
							</Typography>
							<Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
								{c.puede_resolver ? (
									<>
										<Button variant="outlined" size="small" sx={{ height: 32 }} onClick={() => setResolver({ correccion: c, aprobar: true })}>Aprobar</Button>
										<Button variant="outlined" size="small" sx={{ height: 32, color: '#B42318', borderColor: '#F3C5C1' }} onClick={() => setResolver({ correccion: c, aprobar: false })}>Rechazar</Button>
									</>
								) : (
									<Typography sx={{ fontSize: 12, color: colores.texto3 }}>Lo pediste tú: debe aprobarlo otra persona.</Typography>
								)}
								{!filtro && (
									<Button size="small" sx={{ height: 32, color: colores.marino }} onClick={() => { onCerrar(); navigate(`/operacion/gestor/${c.id_gestor}?fecha=${c.fecha_gestion.slice(0, 10)}`) }}>
										Ver la visita ›
									</Button>
								)}
							</Box>
						</Box>
					))}
				</DialogContent>
			</Dialog>
			<DialogoResolverUbicacion
				pedido={resolver}
				contexto={contexto}
				onCerrar={() => setResolver(null)}
				onHecho={(texto) => { setResolver(null); setAviso(texto); cargar(); onCambio?.() }}
			/>
		</>
	)
}

UbicacionesPorAprobar.propTypes = { abierto: PropTypes.bool, contexto: PropTypes.object, filtro: PropTypes.object, onCerrar: PropTypes.func.isRequired, onCambio: PropTypes.func }

export default UbicacionesPorAprobar

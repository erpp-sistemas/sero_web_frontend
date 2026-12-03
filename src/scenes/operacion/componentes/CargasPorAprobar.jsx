// S05-H5.7: cargas masivas de fotos pendientes de aprobar (dentro de "Fotos por aprobar"). Cada carga se ve con una
// muestra y se aprueba o rechaza completa (con motivo), o foto por foto. Quien hizo la carga no puede resolverla
// (un Superadmin sí).
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, TextField, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCargasPorAprobarRequest, operacionFotosCargaRequest, operacionResolverCargaRequest } from '../../../api/operacion'
import { Campo, ChipEstado } from '../../usuarios/componentes/comunes'
import { etiquetaFoto, hora, numero } from './utilidades'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : '')

const Foto = ({ f }) => (
	<Box sx={{ width: 112 }}>
		<Box component="img" src={f.url} alt={`${etiquetaFoto(f.tipo)} de la cuenta ${f.cuenta}`} loading="lazy"
			sx={{ width: 112, height: 84, objectFit: 'cover', borderRadius: '4px', border: `1px solid ${colores.linea}`, bgcolor: colores.banda, display: 'block' }} />
		<Typography sx={{ ...mono, fontSize: 11, color: colores.texto2, mt: 0.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={f.cuenta}>{f.cuenta}</Typography>
		<Typography sx={{ fontSize: 11, color: colores.texto3 }}>{etiquetaFoto(f.tipo)} · {fechaCorta(f.fecha)}</Typography>
	</Box>
)
Foto.propTypes = { f: PropTypes.object.isRequired }

// pedido: { carga, aprobar }
const DialogoResolverCarga = ({ pedido, contexto, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [errorMotivo, setErrorMotivo] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setMotivo(''); setErrorMotivo(''); setError('') }, [pedido])
	if (!pedido) return null
	const { carga, aprobar } = pedido
	const enviar = async () => {
		const m = motivo.trim()
		if (m.length < 10) return setErrorMotivo('Escribe el motivo (al menos 10 caracteres).')
		setEnviando(true)
		setError('')
		try {
			const { data } = await operacionResolverCargaRequest(contexto, carga.id, aprobar, m)
			onHecho(`${aprobar ? 'Aprobadas' : 'Rechazadas'} ${numero(data.resueltas)} fotos de la carga #${carga.id}${data.errores.length ? `; ${numero(data.errores.length)} no se pudieron resolver (${data.errores[0].mensaje})` : ''}.`)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
		return undefined
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-resolver-carga">
			<DialogTitle id="titulo-resolver-carga">
				<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>
					{aprobar ? `Aprobar ${numero(carga.pendientes)} fotos` : `Rechazar ${numero(carga.pendientes)} fotos`} de la carga #{carga.id}
				</Typography>
				<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block', mt: 0.5 }}>
					{aprobar ? 'Contarán en Operación como fotos de sus visitas.' : 'No contarán; quedan en el historial.'} Pedido por {carga.hecho_por ?? '—'}: “{carga.motivo}”
				</Typography>
			</DialogTitle>
			<DialogContent dividers>
				<Campo id="carga-resolver-motivo" etiqueta={aprobar ? 'Motivo de la aprobación' : 'Motivo del rechazo'} error={errorMotivo} ayuda="Se guarda en cada foto y en la auditoría." obligatorio>
					<TextField id="carga-resolver-motivo" multiline minRows={2} fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} />
				</Campo>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant={aprobar ? 'contained' : 'outlined'} onClick={enviar} disabled={enviando} sx={aprobar ? undefined : { color: '#B42318', borderColor: '#F3C5C1' }}>
					{enviando ? 'Guardando…' : aprobar ? 'Aprobar todas' : 'Rechazar todas'}
				</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoResolverCarga.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

// onResolverFoto(ajuste): abre el diálogo de H5.3 para una foto; recargar: número que cambia para volver a pedir.
const CargasPorAprobar = ({ contexto, onCambio, onResolverFoto, recargar, onTotal, onAviso }) => {
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [resolver, setResolver] = useState(null)
	const [abierta, setAbierta] = useState(null) // { id, fotos }

	const cargar = useCallback(async () => {
		setError('')
		try {
			const { data } = await operacionCargasPorAprobarRequest(contexto)
			setDatos(data)
			onTotal?.(data.total)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudieron cargar las cargas por aprobar.'))
		}
	}, [contexto, onTotal])

	const abiertaRef = useRef(null)
	abiertaRef.current = abierta

	const verUnaPorUna = useCallback(async (carga, { silenciosa = false } = {}) => {
		if (!silenciosa) setAbierta({ id: carga.id, fotos: null })
		try {
			const { data } = await operacionFotosCargaRequest(contexto, carga.id)
			setAbierta({ id: carga.id, fotos: data.fotos, carga })
		} catch (e) {
			setAbierta(null)
			setError(mensajeDeError(e, 'No se pudieron cargar las fotos de la carga.'))
		}
	}, [contexto])

	// Al resolver una foto suelta (diálogo de H5.3) se recarga la lista y, si está abierta, la carga.
	useEffect(() => {
		cargar()
		if (abiertaRef.current?.carga) verUnaPorUna(abiertaRef.current.carga, { silenciosa: true })
	}, [cargar, recargar, verUnaPorUna])

	if (error) return <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={cargar}>Reintentar</Button>}>{error}</Alert>
	if (!datos) return <Skeleton height={120} />
	if (!datos.lotes.length) return null

	return (
		<Box component="section" aria-labelledby="titulo-cargas" sx={{ mb: 3 }}>
			<Typography id="titulo-cargas" sx={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em', color: colores.texto3, mb: 1 }}>
				Cargas masivas · {numero(datos.total)} {datos.total === 1 ? 'foto' : 'fotos'}
			</Typography>
			{aviso && <Alert severity="success" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
			{datos.lotes.map((c) => (
				<Box key={c.id} sx={{ py: 2, borderTop: `1px solid ${colores.linea}` }}>
					<Typography sx={{ fontSize: 14, fontWeight: 500, color: colores.tinta }}>
						Carga #{c.id} · {numero(c.pendientes)} {c.pendientes === 1 ? 'foto por aprobar' : 'fotos por aprobar'}{c.pendientes !== c.total ? ` de ${numero(c.total)}` : ''}
						{c.estado === 'subiendo' && <ChipEstado tipo="info">Todavía subiendo</ChipEstado>}
					</Typography>
					<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
						Por {c.hecho_por ?? '—'} el {fechaCorta(c.creado_en)} a las {hora(c.creado_en)} · gestores: {c.gestores.join(', ')}
					</Typography>
					<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>“{c.motivo}”</Typography>
					<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
						{c.muestra.map((f) => <Foto key={f.id} f={f} />)}
					</Box>
					<Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
						{c.puede_resolver ? (
							<>
								<Button variant="outlined" size="small" sx={{ height: 32 }} onClick={() => setResolver({ carga: c, aprobar: true })}>Aprobar las {numero(c.pendientes)}</Button>
								<Button variant="outlined" size="small" sx={{ height: 32, color: '#B42318', borderColor: '#F3C5C1' }} onClick={() => setResolver({ carga: c, aprobar: false })}>Rechazar las {numero(c.pendientes)}</Button>
							</>
						) : (
							<Typography sx={{ fontSize: 12, color: colores.texto3 }}>La cargaste tú: debe aprobarla otra persona.</Typography>
						)}
						<Button size="small" sx={{ height: 32, color: colores.marino }} onClick={() => (abierta?.id === c.id ? setAbierta(null) : verUnaPorUna(c))}>
							{abierta?.id === c.id ? 'Ocultar las fotos' : 'Revisar una por una ›'}
						</Button>
					</Box>
					{abierta?.id === c.id && (
						<Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 2 }}>
							{!abierta.fotos ? <Skeleton variant="rectangular" height={120} /> : abierta.fotos.map((f) => (
								<Box key={f.id}>
									<Foto f={f} />
									<Typography sx={{ fontSize: 11, color: colores.texto3 }}>{f.gestor ?? '—'}</Typography>
									{f.estado !== 'pendiente' ? (
										<ChipEstado tipo={f.estado === 'aprobada' ? 'exito' : 'error'}>{f.estado === 'aprobada' ? 'Aprobada' : 'Rechazada'}</ChipEstado>
									) : f.puede_resolver ? (
										<Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
											<Button size="small" sx={{ minWidth: 0, px: 1, height: 26, fontSize: 12 }} variant="outlined" onClick={() => onResolverFoto({ ajuste: { id: f.id, accion: 'agregar', tipo_despues: f.tipo, url: f.url, hecho_por: c.hecho_por, motivo: c.motivo }, aprobar: true, cuenta: f.cuenta })}>Aprobar</Button>
											<Button size="small" sx={{ minWidth: 0, px: 1, height: 26, fontSize: 12, color: '#B42318', borderColor: '#F3C5C1' }} variant="outlined" onClick={() => onResolverFoto({ ajuste: { id: f.id, accion: 'agregar', tipo_despues: f.tipo, url: f.url, hecho_por: c.hecho_por, motivo: c.motivo }, aprobar: false, cuenta: f.cuenta })}>Rechazar</Button>
										</Box>
									) : null}
								</Box>
							))}
						</Box>
					)}
				</Box>
			))}
			<DialogoResolverCarga
				pedido={resolver}
				contexto={contexto}
				onCerrar={() => setResolver(null)}
				onHecho={(texto) => { setResolver(null); if (onAviso) onAviso(texto); else setAviso(texto); setAbierta(null); cargar(); onCambio?.() }}
			/>
		</Box>
	)
}

CargasPorAprobar.propTypes = {
	contexto: PropTypes.object.isRequired,
	onCambio: PropTypes.func,
	onResolverFoto: PropTypes.func.isRequired,
	recargar: PropTypes.number,
	onTotal: PropTypes.func,
	onAviso: PropTypes.func, // mensaje de éxito en la bandeja (la sección desaparece si ya no quedan cargas)
}

export default CargasPorAprobar

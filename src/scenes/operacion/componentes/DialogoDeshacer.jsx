// S05-H5.13-c: deshacer un cambio de foto o de ubicación, o una carga completa ("Deshacer carga").
// S05-H5.17 (2026-12-15): antes de confirmar se muestra qué pasaría: cuántas fotos se deshacen, cuáles no y por qué (en palabras) y,
// si lo bloquea otro cambio de Operación, un botón que lo resuelve (deshace primero ese cambio). Pide motivo (catálogo de deshacer)
// y comentario opcional; crea otro registro que regresa al valor anterior y el original se queda en el historial.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import {
	operacionDeshacerCargaRequest, operacionDeshacerFotoRequest, operacionDeshacerUbicacionRequest,
	operacionRevisarDeshacerCargaRequest, operacionRevisarDeshacerFotoRequest, operacionRevisarDeshacerUbicacionRequest,
} from '../../../api/operacion'
import MotivoCambio from './MotivoCambio'
import { revisarMotivo } from './ajustesFotos'
import { cuandoTexto } from './utilidades'

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
// Qué pasa al deshacer cada cambio, en una línea.
const EFECTO = {
	agregar: 'La foto se quitará de la visita.',
	reemplazar: 'Se quitará la foto nueva y volverá la anterior.',
	cambiar_tipo: 'La foto volverá a su tipo anterior.',
	ocultar: 'La foto volverá a la visita.',
	mover: 'Las fotos recuperarán su orden anterior.',
}
const EFECTO_UBICACION = { corregir: 'La visita volverá a su ubicación anterior.', restaurar: 'La visita volverá a la ubicación corregida.' }

// Agrupa las fotos que no se pueden deshacer por el motivo, para no repetir el mismo texto cien veces.
const agrupar = (lista) => {
	const m = new Map()
	for (const x of lista) {
		if (!m.has(x.motivo)) m.set(x.motivo, { motivo: x.motivo, resolver: Boolean(x.puede_resolver), items: [] })
		m.get(x.motivo).items.push(x)
	}
	return [...m.values()]
}

// pedido: { cambio, cuenta } o { carga: { id, aplicadas } }
const DialogoDeshacer = ({ pedido, contexto, motivos, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [previa, setPrevia] = useState(null) // la respuesta de la revisión
	const [errorPrevia, setErrorPrevia] = useState('')

	const c = pedido?.cambio
	const carga = pedido?.carga

	useEffect(() => {
		setMotivo(''); setComentario(''); setErrores({}); setError(''); setPrevia(null); setErrorPrevia('')
		if (!pedido) return undefined
		let vigente = true
		const pedir = carga
			? operacionRevisarDeshacerCargaRequest(contexto, carga.id)
			: c.tipo === 'ubicacion' ? operacionRevisarDeshacerUbicacionRequest(contexto, c.id) : operacionRevisarDeshacerFotoRequest(contexto, c.id)
		pedir.then(({ data }) => { if (vigente) setPrevia(data) })
			.catch((e) => { if (vigente) setErrorPrevia(mensajeDeError(e, 'No se pudo revisar qué pasaría. Intenta de nuevo.')) })
		return () => { vigente = false }
	}, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps

	const grupos = useMemo(() => (carga && previa ? agrupar(previa.no_se_deshacen) : []), [carga, previa])

	if (!pedido) return null

	const enviar = async (resolver) => {
		const e = revisarMotivo(motivo, comentario)
		if (c?.asistencia && comentario.trim().length < 10) e.comentario = 'Escribe por qué se deshace (al menos 10 caracteres).'
		setErrores(e)
		if (Object.keys(e).length) return
		setEnviando(true)
		setError('')
		try {
			const cuerpo = { motivo, ...(comentario.trim() ? { comentario: comentario.trim() } : {}) }
			if (carga) {
				const { data } = await operacionDeshacerCargaRequest(contexto, carga.id, { ...cuerpo, ...(resolver ? { resolver: true } : {}) })
				const saltadas = data.saltadas ?? []
				onHecho(`Se ${data.deshechas === 1 ? 'deshizo' : 'deshicieron'} ${plural(data.deshechas, 'foto', 'fotos')} de la carga #${carga.id}.`
					+ (data.tambien ? ` También se ${data.tambien === 1 ? 'deshizo' : 'deshicieron'} ${plural(data.tambien, 'cambio', 'cambios')} que ${data.tambien === 1 ? 'las bloqueaba' : 'las bloqueaban'}.` : '')
					+ (saltadas.length ? ` No se ${saltadas.length === 1 ? 'deshizo' : 'deshicieron'} ${plural(saltadas.length, 'foto', 'fotos')}: ${saltadas.slice(0, 5).map((x) => `${x.cuenta} (${x.motivo})`).join('; ')}${saltadas.length > 5 ? '…' : ''}` : ''), data)
				return
			}
			let data
			if (c.tipo === 'ubicacion') ({ data } = await operacionDeshacerUbicacionRequest(contexto, c.id, { ...cuerpo, ...(resolver ? { cascada: true } : {}) }))
			else ({ data } = await operacionDeshacerFotoRequest(contexto, c.id, { ...cuerpo, ...(resolver ? { cascada: true } : {}) }))
			onHecho(`Cambio deshecho.${data.tambien?.length ? ` También se ${data.tambien.length === 1 ? 'deshizo' : 'deshicieron'} ${plural(data.tambien.length, 'cambio', 'cambios')} que ${data.tambien.length === 1 ? 'lo bloqueaba' : 'lo bloqueaban'}.` : ''} Queda en el historial de la visita.`, data)
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo deshacer. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	// Qué botones hay, según la revisión.
	const cargando = !previa && !errorPrevia
	let acciones = null // { solo: N | null, resolver: texto | null }
	let contenido = null
	if (previa && carga) {
		const hay = previa.se_deshacen > 0
		const nResolver = previa.se_pueden_resolver
		acciones = {
			solo: hay ? `Deshacer ${plural(previa.se_deshacen, 'foto', 'fotos')}` : null,
			resolver: nResolver > 0 ? `Resolver y deshacer ${plural(previa.se_deshacen + nResolver, 'foto', 'fotos')}` : null,
			principalResolver: nResolver > 0,
		}
		contenido = (
			<>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>
					{hay ? <>Se {previa.se_deshacen === 1 ? 'deshará' : 'desharán'} <strong>{plural(previa.se_deshacen, 'foto', 'fotos')}</strong> de la carga.</> : 'Ahora no se puede deshacer ninguna foto de esta carga.'}
					{previa.ya_deshechas > 0 ? ` Otras ${previa.ya_deshechas} ya estaban deshechas.` : ''}
				</Typography>
				{grupos.length > 0 && (
					<Box>
						<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontWeight: 500, mb: 0.5 }}>No se {previa.no_se_deshacen.length === 1 ? 'deshace' : 'deshacen'} {plural(previa.no_se_deshacen.length, 'foto', 'fotos')}:</Typography>
						{grupos.map((g) => (
							<Box key={g.motivo} sx={{ mb: 1 }}>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>{plural(g.items.length, 'foto', 'fotos')}: {g.motivo}</Typography>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>
									{g.items.slice(0, 5).map((x) => x.cuenta).join(', ')}{g.items.length > 5 ? ` y ${g.items.length - 5} más` : ''}
								</Typography>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>
									{g.resolver ? 'Se resuelve deshaciendo antes ese cambio (botón de abajo).' : 'No se puede resolver desde aquí: revisa esa foto en Pagos Válidos o el Monitor, o pide el permiso para ese cambio.'}
								</Typography>
							</Box>
						))}
					</Box>
				)}
			</>
		)
	} else if (previa) {
		const efecto = c.tipo === 'ubicacion' ? EFECTO_UBICACION[c.accion] ?? EFECTO_UBICACION.corregir : EFECTO[previa.accion ?? c.accion]
		const resolvible = previa.codigo === 'bloqueado' && previa.bloqueo?.puede_resolver
		acciones = { solo: previa.puede ? 'Deshacer' : null, resolver: resolvible ? 'Deshacer los dos' : null, principalResolver: resolvible }
		contenido = (
			<>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>
					{previa.que ?? c.que} <Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>En la cuenta {pedido.cuenta}; lo hizo {c.hecho_por ?? 'alguien'}.</Typography>
				</Typography>
				{previa.puede && <Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>Al deshacerlo: {efecto ?? 'vuelve al valor anterior.'}</Typography>}
				{!previa.puede && (
					<Alert severity={previa.sin_efecto ? 'info' : 'warning'}>
						{previa.motivo}
						{previa.bloqueo && (
							<Box sx={{ mt: 0.5 }}>
								Primero hay que deshacer: <strong>{previa.bloqueo.que}</strong>{previa.bloqueo.hecho_por ? ` (${previa.bloqueo.hecho_por}${previa.bloqueo.cuando ? `, ${cuandoTexto(previa.bloqueo.cuando)}` : ''})` : ''}.
								{!previa.bloqueo.puede_resolver && ' No tienes permiso para ese cambio: pídeselo a quien lo tenga.'}
							</Box>
						)}
					</Alert>
				)}
				{previa.puede && previa.asistencia && (
					<Alert severity="info">Es la primera o la última visita del día de ese gestor: el reporte de asistencia usa su ubicación y va a cambiar.</Alert>
				)}
			</>
		)
	}
	const puedeConfirmar = Boolean(acciones?.solo || acciones?.resolver)

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-deshacer">
			<DialogTitle id="titulo-deshacer" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>{carga ? `Deshacer carga #${carga.id}` : 'Deshacer cambio'}</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
				{cargando && <Box aria-busy="true" aria-label="Revisando qué pasaría"><Skeleton width="70%" /><Skeleton width="50%" /><Skeleton variant="rounded" height={56} sx={{ mt: 1 }} /></Box>}
				{errorPrevia && <Alert severity="error">{errorPrevia}</Alert>}
				{contenido}
				{puedeConfirmar && (
					<MotivoCambio id="deshacer" motivos={motivos} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={errores} comentarioObligatorio={Boolean(c?.asistencia)} />
				)}
				{puedeConfirmar && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Vuelve al valor anterior. El cambio original se queda en el historial.</Typography>}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>{puedeConfirmar ? 'Cancelar' : 'Cerrar'}</Button>
				{acciones?.solo && (
					<Button variant={acciones.principalResolver ? 'outlined' : 'contained'} onClick={() => enviar(false)} disabled={enviando}>{enviando ? 'Deshaciendo…' : acciones.solo}</Button>
				)}
				{acciones?.resolver && <Button variant="contained" onClick={() => enviar(true)} disabled={enviando}>{enviando ? 'Deshaciendo…' : acciones.resolver}</Button>}
			</DialogActions>
		</Dialog>
	)
}

DialogoDeshacer.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object.isRequired, motivos: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

export default DialogoDeshacer

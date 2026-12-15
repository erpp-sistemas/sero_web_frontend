// S05-H5.13-c: deshacer un cambio de foto o de ubicación. Pide motivo (catálogo de deshacer) y comentario opcional; crea
// otro registro que regresa al valor anterior y el original se queda en el historial. S05-H5.13-d: también "Deshacer
// carga" (pedido.carga): deshace las fotos de la carga que no tuvieron cambios después y dice cuáles se saltaron.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionDeshacerCargaRequest, operacionDeshacerFotoRequest, operacionDeshacerUbicacionRequest } from '../../../api/operacion'
import MotivoCambio from './MotivoCambio'
import { revisarMotivo } from './ajustesFotos'

// pedido: { cambio, cuenta } o { carga: { id, aplicadas } }
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
const DialogoDeshacer = ({ pedido, contexto, motivos, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)

	useEffect(() => {
		setMotivo(''); setComentario(''); setErrores({}); setError('')
	}, [pedido])

	if (!pedido) return null
	const c = pedido.cambio
	const carga = pedido.carga

	const enviar = async () => {
		const e = revisarMotivo(motivo, comentario)
		if (c?.asistencia && comentario.trim().length < 10) e.comentario = 'Escribe por qué se deshace (al menos 10 caracteres).'
		setErrores(e)
		if (Object.keys(e).length) return
		setEnviando(true)
		setError('')
		try {
			const cuerpo = { motivo, ...(comentario.trim() ? { comentario: comentario.trim() } : {}) }
			if (carga) {
				const { data } = await operacionDeshacerCargaRequest(contexto, carga.id, cuerpo)
				const saltadas = data.saltadas ?? []
				onHecho(`Se ${data.deshechas === 1 ? 'deshizo' : 'deshicieron'} ${plural(data.deshechas, 'foto', 'fotos')} de la carga #${carga.id}.`
					+ (saltadas.length ? ` Se ${saltadas.length === 1 ? 'saltó' : 'saltaron'} ${plural(saltadas.length, 'foto', 'fotos')}: ${saltadas.slice(0, 5).map((x) => `${x.cuenta} (${x.motivo})`).join('; ')}${saltadas.length > 5 ? '…' : ''}` : ''), data)
				return
			}
			if (c.tipo === 'ubicacion') await operacionDeshacerUbicacionRequest(contexto, c.id, cuerpo)
			else await operacionDeshacerFotoRequest(contexto, c.id, cuerpo)
			onHecho('Cambio deshecho. Queda en el historial de la visita.')
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo deshacer. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="titulo-deshacer">
			<DialogTitle id="titulo-deshacer" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta }}>{carga ? `Deshacer carga #${carga.id}` : 'Deshacer cambio'}</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
				{carga ? (
					<Typography sx={{ fontSize: 14, color: colores.tinta }}>
						{plural(carga.aplicadas, 'foto aplicada', 'fotos aplicadas')}. Las que tuvieron un cambio después se saltan.
					</Typography>
				) : (
					<Typography sx={{ fontSize: 14, color: colores.tinta }}>
						{c.que} <Typography component="span" sx={{ fontSize: 13, color: colores.texto2 }}>· {pedido.cuenta} · {c.hecho_por ?? '—'}</Typography>
					</Typography>
				)}
				{c?.asistencia && <Alert severity="info">Es la primera o la última visita del día de ese gestor: el reporte de asistencia usa su ubicación y va a cambiar.</Alert>}
				<MotivoCambio id="deshacer" motivos={motivos} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={errores} comentarioObligatorio={Boolean(c?.asistencia)} />
				<Typography sx={{ fontSize: 13, color: colores.texto2 }}>Vuelve al valor anterior. El cambio original se queda en el historial.</Typography>
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Deshaciendo…' : 'Deshacer'}</Button>
			</DialogActions>
		</Dialog>
	)
}

DialogoDeshacer.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object.isRequired, motivos: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

export default DialogoDeshacer

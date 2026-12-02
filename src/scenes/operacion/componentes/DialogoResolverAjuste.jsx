// S05-H5.3: aprobar o rechazar un ajuste de foto, con motivo obligatorio (queda en la auditoría).
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionAprobarAjusteRequest, operacionRechazarAjusteRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import { textoAjuste } from './ajustesFotos'

// pedido: { ajuste, aprobar, cuenta }
const DialogoResolverAjuste = ({ pedido, contexto, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('')
	const [errorMotivo, setErrorMotivo] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)

	useEffect(() => {
		setMotivo('')
		setErrorMotivo('')
		setError('')
	}, [pedido])

	if (!pedido) return null
	const { ajuste, aprobar, cuenta } = pedido

	const enviar = async () => {
		const m = motivo.trim()
		if (m.length < 10) return setErrorMotivo('Escribe el motivo (al menos 10 caracteres).')
		setEnviando(true)
		setError('')
		try {
			await (aprobar ? operacionAprobarAjusteRequest : operacionRechazarAjusteRequest)(contexto, ajuste.id, m)
			onHecho(aprobar ? 'Cambio aprobado: ya cuenta en la visita.' : 'Cambio rechazado.')
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-resolver">
			<DialogTitle id="titulo-resolver">
				<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>
					{aprobar ? 'Aprobar cambio de foto' : 'Rechazar cambio de foto'}
				</Typography>
				<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block', mt: 0.5 }}>
					{textoAjuste(ajuste)} · cuenta <Box component="span" sx={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}>{cuenta}</Box>
				</Typography>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
				<Typography sx={{ fontSize: 13, color: colores.texto2 }}>
					Pedido por {ajuste.hecho_por ?? '—'}: “{ajuste.motivo}”
				</Typography>
				{ajuste.url && (
					<Box component="img" src={ajuste.url} alt="Foto subida desde la web" sx={{ width: '100%', maxHeight: 240, objectFit: 'contain', bgcolor: colores.banda, borderRadius: '4px', border: `1px solid ${colores.linea}` }} />
				)}
				<Campo id="resolver-motivo" etiqueta={aprobar ? 'Motivo de la aprobación' : 'Motivo del rechazo'} error={errorMotivo} ayuda="Queda en la auditoría." obligatorio>
					<TextField id="resolver-motivo" multiline minRows={2} fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} />
				</Campo>
				{aprobar && (
					<Typography sx={{ fontSize: 13, color: colores.texto2 }}>
						Al aprobarlo, cuenta en Operación (visita completa) marcado como hecho desde la web. No cambia lo que guardó la app, ni pagos válidos, ni las fichas.
					</Typography>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				{aprobar ? (
					<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Guardando…' : 'Aprobar'}</Button>
				) : (
					<Button variant="outlined" onClick={enviar} disabled={enviando} sx={{ color: '#B42318', borderColor: '#F3C5C1' }}>{enviando ? 'Guardando…' : 'Rechazar'}</Button>
				)}
			</DialogActions>
		</Dialog>
	)
}

DialogoResolverAjuste.propTypes = {
	pedido: PropTypes.object,
	contexto: PropTypes.object,
	onCerrar: PropTypes.func.isRequired,
	onHecho: PropTypes.func.isRequired,
}

export default DialogoResolverAjuste

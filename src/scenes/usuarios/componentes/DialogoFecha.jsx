// S07-f: pedir la fecha de baja o de reingreso (hoy por defecto, editable, nunca futura) con un comentario opcional.
// S19: con `puedeSinFecha`, una baja también puede guardarse con "Fecha desconocida" y su motivo (obligatorio).
// El error del servidor se muestra dentro del diálogo, sin perder lo escrito.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, TextField, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { hoyMx } from './utilidades'

const DialogoFecha = ({ abierto, titulo, texto, etiqueta, inicial, motivoInicial, puedeSinFecha, confirmar, peligro, onCerrar, onConfirmar }) => {
	const [fecha, setFecha] = useState('')
	const [comentario, setComentario] = useState('')
	const [desconocida, setDesconocida] = useState(false)
	const [motivo, setMotivo] = useState('')
	const [ocupado, setOcupado] = useState(false)
	const [error, setError] = useState('')
	const [revisado, setRevisado] = useState(false)
	useEffect(() => {
		if (!abierto) return
		setFecha(inicial ?? hoyMx())
		setComentario('')
		setDesconocida(Boolean(motivoInicial))
		setMotivo(motivoInicial ?? '')
		setError('')
		setOcupado(false)
		setRevisado(false)
	}, [abierto, inicial, motivoInicial])

	const hoy = hoyMx()
	const futura = !desconocida && fecha > hoy
	const falta = desconocida ? motivo.trim().length < 3 : !fecha || futura
	// El botón no se apaga por lo que falte: se dice al tocarlo.
	const enviar = async () => {
		setRevisado(true)
		if (falta) return
		setOcupado(true)
		setError('')
		try {
			await onConfirmar(desconocida ? { motivo_sin_fecha: motivo.trim() } : { fecha, comentario: comentario.trim() || null })
		} catch (e) {
			setError(mensajeDeError(e))
			setOcupado(false)
		}
	}

	return (
		<Dialog open={abierto} onClose={ocupado ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="fecha-titulo">
			<DialogTitle id="fecha-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>{titulo}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{texto}</Typography>
				{!desconocida && <TextField
					type="date"
					size="small"
					label={etiqueta}
					value={fecha}
					onChange={(e) => setFecha(e.target.value)}
					InputLabelProps={{ shrink: true }}
					inputProps={{ max: hoy }}
					error={futura || (revisado && !fecha)}
					helperText={futura ? 'No puede ser en el futuro.' : revisado && !fecha ? 'Escribe la fecha.' : ' '}
				/>}
				{puedeSinFecha && (
					<FormControlLabel sx={{ mt: -1, mb: desconocida ? 0 : -0.5 }} control={<Checkbox size="small" checked={desconocida} onChange={(e) => setDesconocida(e.target.checked)} />} label="Fecha desconocida" />
				)}
				{desconocida && (
					<TextField size="small" required autoFocus label="Por qué no se sabe" value={motivo} onChange={(e) => setMotivo(e.target.value)} inputProps={{ maxLength: 300 }}
						error={revisado && falta}
						helperText={revisado && falta ? 'Escribe por qué no se sabe (al menos 3 letras).' : "Por ejemplo: Nunca se presentó. En Asistencia (beta), sus días salen como Sin registro con este motivo. Si después se sabe la fecha, se captura aquí mismo."} />
				)}
				{!desconocida && <TextField size="small" label="Comentario (opcional)" value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 300 }} multiline minRows={2} />}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={ocupado}>Cancelar</Button>
				<Button
					variant="contained"
					onClick={enviar}
					disabled={ocupado}
					sx={peligro ? { bgcolor: colores.errorRelleno, color: colores.sobreAccion, '&:hover': { bgcolor: colores.errorHover } } : undefined}
				>
					{ocupado ? 'Un momento…' : confirmar}
				</Button>
			</DialogActions>
		</Dialog>
	)
}

DialogoFecha.propTypes = {
	abierto: PropTypes.bool.isRequired,
	titulo: PropTypes.string,
	texto: PropTypes.string,
	etiqueta: PropTypes.string,
	inicial: PropTypes.string,
	motivoInicial: PropTypes.string,
	puedeSinFecha: PropTypes.bool,
	confirmar: PropTypes.string,
	peligro: PropTypes.bool,
	onCerrar: PropTypes.func.isRequired,
	onConfirmar: PropTypes.func.isRequired,
}

export default DialogoFecha

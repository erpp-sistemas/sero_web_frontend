// S14-a1: pedir una corrección de un día. Solo se escriben las horas que cambian; al lado, lo que registró la app o el checador.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, OutlinedInput, Select, Typography } from '@mui/material'
import { altos, colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { Campo } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import { CAMPOS, fechaLarga, hora, tnum } from './utilidades'

const DialogoPedir = ({ dia, persona, motivos, plazoDias, quienDecide, porOtro, onCerrar, enviar }) => {
	const [horas, setHoras] = useState({})
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [intento, setIntento] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const conComentario = porOtro || motivo === 'otra'
	const faltaHora = !CAMPOS.some((c) => horas[c.clave])
	const faltaComentario = conComentario && !comentario.trim()
	const alEnviar = async (e) => {
		e.preventDefault()
		setIntento(true)
		if (faltaHora || !motivo || faltaComentario) { document.getElementById(faltaHora ? 'pedir-entrada' : !motivo ? 'pedir-motivo' : 'pedir-comentario')?.focus(); return }
		setEnviando(true)
		setError('')
		try {
			await enviar({ fecha: dia.fecha, horas: Object.fromEntries(CAMPOS.map((c) => [c.clave, horas[c.clave] || null])), motivo, comentario: comentario.trim() || null })
		} catch (err) {
			setError(mensajeDeError(err))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-pedir">
			<form onSubmit={alEnviar} noValidate>
				<DialogTitle id="titulo-pedir" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>Pedir corrección</DialogTitle>
				<DialogContent>
					<Typography sx={{ color: colores.texto2, mb: 2 }}>{persona ? `${persona} · ` : ''}{fechaLarga(dia.fecha)}. Escribe solo las horas que hay que corregir. El registro original no se borra.</Typography>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2, alignItems: 'start' }}>
						{CAMPOS.map((c) => (
							<Campo key={c.clave} id={`pedir-${c.clave}`} etiqueta={c.texto} ayuda={dia.vigente[c.clave] ? `${dia.corregidos.includes(c.clave) ? 'Hoy' : 'Registro'}: ${hora(dia.vigente[c.clave], dia.fecha)}` : 'Sin registro'}>
								<OutlinedInput id={`pedir-${c.clave}`} type="time" value={horas[c.clave] ?? ''} onChange={(e) => setHoras((h) => ({ ...h, [c.clave]: e.target.value }))} fullWidth sx={{ ...estiloInput, ...tnum }} inputProps={{ 'aria-describedby': `pedir-${c.clave}-ayuda` }} />
							</Campo>
						))}
					</Box>
					{intento && faltaHora && <Typography role="alert" sx={{ fontSize: letra.nota, color: colores.error, mt: 0.75 }}>Escribe al menos una hora.</Typography>}
					<Campo id="pedir-motivo" etiqueta="Qué pasó" obligatorio sx={{ mt: 2 }} error={intento && !motivo ? 'Elige qué pasó.' : ''}>
						<Select value={motivo} onChange={(e) => setMotivo(e.target.value)} displayEmpty fullWidth size="small" sx={{ height: altos.control }} SelectDisplayProps={{ id: 'pedir-motivo', 'aria-label': 'Qué pasó' }}>
							<MenuItem value="" disabled>Elige una opción</MenuItem>
							{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{porOtro ? m.texto.replace('Se me olvidó', 'Se le olvidó') : m.texto}</MenuItem>)}
						</Select>
					</Campo>
					<Campo id="pedir-comentario" etiqueta={conComentario ? 'Comentario' : 'Comentario (opcional)'} obligatorio={conComentario} sx={{ mt: 2 }} error={intento && faltaComentario ? 'Escribe qué pasó.' : ''} ayuda={porOtro ? 'La pides por otra persona: di cómo sabes la hora.' : undefined}>
						<OutlinedInput id="pedir-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth inputProps={{ maxLength: 500 }} />
					</Campo>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 2 }}>{quienDecide}. Después de {plazoDias} días también se puede pedir, pero sale marcada.</Typography>
					{error && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Volver</Button>
					<Button type="submit" variant="contained" disabled={enviando}>{enviando ? 'Enviando…' : 'Pedir corrección'}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoPedir.propTypes = { dia: PropTypes.object.isRequired, persona: PropTypes.string, motivos: PropTypes.array.isRequired, plazoDias: PropTypes.number.isRequired, quienDecide: PropTypes.string.isRequired, porOtro: PropTypes.bool, onCerrar: PropTypes.func.isRequired, enviar: PropTypes.func.isRequired }
export default DialogoPedir

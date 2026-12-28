// S22-b: justificar una incidencia, un día completo o a varias personas a la vez, y deshacerlo. No cambia lo registrado ni agrega horas.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, OutlinedInput, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { deshacerJustificacionRequest, justificarRequest } from '../../../api/asistencia'
import { Campo } from '../../usuarios/componentes/comunes'
import Opciones from './Opciones'
import { diaTexto } from './utilidades'

const RAZONES = [{ clave: 'vacaciones', texto: 'Vacaciones' }, { clave: 'permiso', texto: 'Permiso' }, { clave: 'incapacidad', texto: 'Incapacidad' }, { clave: 'fallo_app', texto: 'Falló la app o el checador' }, { clave: 'otra', texto: 'Otra razón' }]
const COMO = [{ clave: 'whatsapp', texto: 'WhatsApp' }, { clave: 'persona', texto: 'En persona' }, { clave: 'llamada', texto: 'Llamada' }, { clave: 'nadie', texto: 'Nadie avisó' }]
const DE_TODO_EL_DIA = ['vacaciones', 'permiso', 'incapacidad']
const personas = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`

// personas: [{ id, nombre }]. incidencias: las que se pueden justificar de una sola persona. tipo: fijo cuando son varias (las del aviso del día).
export const DialogoJustificar = ({ fecha, gente, incidencias = [], tipo = null, onCerrar, onListo }) => {
	const [razon, setRazon] = useState('')
	const [elegido, setElegido] = useState('')
	const [como, setComo] = useState('')
	const [comentario, setComentario] = useState('')
	const [intento, setIntento] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const varias = gente.length > 1
	const que = elegido || (!razon ? '' : DE_TODO_EL_DIA.includes(razon) ? 'dia' : incidencias.length === 1 ? incidencias[0].tipo : '')
	const errores = { razon: razon ? '' : 'Elige la razón.', que: varias || que ? '' : 'Elige qué justificas.', como: como ? '' : 'Elige cómo lo reportó.', comentario: comentario.trim() ? '' : 'Escribe un comentario: queda en el historial.' }
	const ver = (k) => (intento ? errores[k] : '')
	const enviar = async (e) => {
		e.preventDefault()
		setIntento(true)
		const falta = ['razon', 'que', 'como', 'comentario'].find((k) => errores[k])
		if (falta) { document.getElementById(`justificar-${falta}`)?.focus(); return }
		setEnviando(true)
		setError('')
		try {
			await justificarRequest({ personas: gente.map((p) => p.id), fecha, tipo: varias ? tipo : que === 'dia' ? null : que, razon, como_reporto: como, comentario: comentario.trim() })
			await onListo(varias ? `Justificado para ${personas(gente.length)}.` : `Justificado: ${gente[0].nombre}, ${diaTexto(fecha)}.`)
		} catch (err) {
			setError(mensajeDeError(err))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-justificar">
			<form onSubmit={enviar} noValidate>
				<DialogTitle id="titulo-justificar" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>{varias ? `Justificar a ${personas(gente.length)}` : `Justificar a ${gente[0].nombre}`}</DialogTitle>
				<DialogContent sx={{ display: 'grid', gap: 2 }}>
					<Typography sx={{ color: colores.texto2 }}>{diaTexto(fecha).replace(/^./, (l) => l.toUpperCase())}{varias ? `: ${gente.map((p) => p.nombre.split(' ')[0]).join(', ')}` : ''}. Deja de contar como incidencia. Lo registrado no cambia, no se agregan horas y se puede deshacer.</Typography>
					<Opciones id="justificar-razon" etiqueta="¿Por qué?" opciones={RAZONES} valor={razon} onCambio={setRazon} error={ver('razon')} />
					{!varias && razon && <Opciones id="justificar-que" etiqueta="¿Qué justificas?" opciones={[...incidencias.map((i) => ({ clave: i.tipo, texto: `Solo "${i.titulo}"` })), { clave: 'dia', texto: 'Todo el día' }]} valor={que} onCambio={setElegido} error={ver('que')} />}
					<Opciones id="justificar-como" etiqueta={varias ? '¿Cómo lo reportaron?' : '¿Cómo lo reportó?'} enLinea opciones={COMO} valor={como} onCambio={setComo} error={ver('como')} />
					<Campo id="justificar-comentario" etiqueta="Comentario" obligatorio error={ver('comentario')}>
						<OutlinedInput id="justificar-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth inputProps={{ maxLength: 500 }} />
					</Campo>
					{error && <Alert severity="error" role="alert">{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Volver</Button>
					<Button type="submit" variant="contained" disabled={enviando}>{enviando ? 'Guardando…' : 'Justificar'}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoJustificar.propTypes = { fecha: PropTypes.string.isRequired, gente: PropTypes.array.isRequired, incidencias: PropTypes.array, tipo: PropTypes.string, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired }

// otras: cuántas personas más se justificaron junto con esta.
export const DialogoDeshacerJustificacion = ({ justificacion, nombre, fecha, otras = 0, onCerrar, onListo }) => {
	const [comentario, setComentario] = useState('')
	const [todas, setTodas] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const enviar = async (e) => {
		e.preventDefault()
		setEnviando(true)
		setError('')
		try {
			const { data } = await deshacerJustificacionRequest(justificacion.id, { todas, comentario: comentario.trim() || null })
			await onListo(data.personas > 1 ? `Se deshizo para ${personas(data.personas)}.` : `Se deshizo la justificación de ${nombre}.`)
		} catch (err) {
			setError(mensajeDeError(err))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="titulo-deshacer">
			<form onSubmit={enviar} noValidate>
				<DialogTitle id="titulo-deshacer" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>Deshacer la justificación</DialogTitle>
				<DialogContent sx={{ display: 'grid', gap: 1.5 }}>
					<Typography sx={{ color: colores.texto2 }}>{nombre}, {diaTexto(fecha)}: {justificacion.razon_texto.toLowerCase()} ({justificacion.de.toLowerCase()}). Vuelve a salir como incidencia si todavía falta algo. La justificación queda en el historial.</Typography>
					{otras > 0 && <FormControlLabel control={<Checkbox size="small" checked={todas} onChange={(e) => setTodas(e.target.checked)} />} label={`También a ${otras === 1 ? 'la otra persona' : `las otras ${otras} personas`} que se justificaron junto con ella`} sx={{ '& .MuiFormControlLabel-label': { fontSize: letra.cuerpo } }} />}
					<Campo id="deshacer-comentario" etiqueta="Por qué (opcional)">
						<OutlinedInput id="deshacer-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth inputProps={{ maxLength: 500 }} />
					</Campo>
					{error && <Alert severity="error" role="alert">{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Volver</Button>
					<Button type="submit" variant="contained" disabled={enviando}>{enviando ? 'Deshaciendo…' : 'Deshacer'}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoDeshacerJustificacion.propTypes = { justificacion: PropTypes.object.isRequired, nombre: PropTypes.string.isRequired, fecha: PropTypes.string.isRequired, otras: PropTypes.number, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired }

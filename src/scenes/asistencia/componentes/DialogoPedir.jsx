// S22-b: pedir una corrección empezando por "¿Qué pasó?" (docs/sprints/S22-claridad-plan.md, 7). El mismo diálogo para la propia persona ("¿Qué te pasó…?")
// y para quien la registra en su nombre ("¿Qué le pasó a Alma…?"), que además dice cómo lo reportó. Solo se muestran las horas que hacen falta.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, OutlinedInput, Typography } from '@mui/material'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { Campo } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import Opciones from './Opciones'
import { FALLOS, cambiosDe, corta, fraseDe, respuestas } from './pedir'
import { CAMPOS, diaTexto, hora, tnum } from './utilidades'

const AVISO = [{ clave: 'whatsapp', texto: 'WhatsApp' }, { clave: 'persona', texto: 'En persona' }, { clave: 'llamada', texto: 'Llamada' }]

const DialogoPedir = ({ dia, persona, plazoDias, quienDecide, porOtro, onCerrar, enviar }) => {
	const [que, setQue] = useState('')
	const [cual, setCual] = useState('')
	const [fallo, setFallo] = useState('')
	const [horas, setHoras] = useState(() => Object.fromEntries(CAMPOS.map((c) => [c.clave, corta(dia.vigente[c.clave])])))
	const [como, setComo] = useState('')
	const [comentario, setComentario] = useState('')
	const [intento, setIntento] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const nombre = porOtro ? persona.split(' ')[0] : ''
	const lista = respuestas(dia.vigente, porOtro)
	const r = lista.find((x) => x.clave === que)
	const registrados = CAMPOS.filter((c) => dia.vigente[c.clave])
	const campos = r?.elige ? (cual ? [cual] : []) : r?.campos ?? []
	const cambios = cambiosDe(campos, horas, dia.vigente)
	const conComentario = porOtro || que === 'otra'
	const sinLlenar = r ? r.piden.filter((c) => !horas[c]) : []
	const errores = {
		que: r ? '' : 'Elige qué pasó.', cual: r?.elige && !cual ? 'Elige cuál.' : '', fallo: r?.fallo && !fallo ? 'Elige qué falló.' : '',
		hora: campos.length && !sinLlenar.length && !Object.keys(cambios).length ? (registrados.some((c) => campos.includes(c.clave)) ? 'Cambia la hora que está mal.' : 'Escribe la hora.') : '',
		como: porOtro && !como ? 'Elige cómo lo reportó.' : '', comentario: conComentario && !comentario.trim() ? (porOtro ? `Escribe qué te dijo ${nombre}.` : 'Escribe qué pasó.') : '',
	}
	const ver = (k) => (intento ? errores[k] : '')
	const alEnviar = async (e) => {
		e.preventDefault()
		setIntento(true)
		const falta = errores.que ? 'pedir-que' : errores.cual ? 'pedir-cual' : errores.fallo ? 'pedir-fallo' : sinLlenar.length ? `pedir-${sinLlenar[0]}` : errores.hora ? `pedir-${campos[0]}` : errores.como ? 'pedir-como' : errores.comentario ? 'pedir-comentario' : null
		if (falta) { document.getElementById(falta)?.focus(); return }
		setEnviando(true)
		setError('')
		try {
			await enviar({ fecha: dia.fecha, horas: Object.fromEntries(CAMPOS.map((c) => [c.clave, cambios[c.clave] ?? null])), motivo: r.fallo ? fallo : r.motivo, comentario: comentario.trim() || null, ...(porOtro ? { como_reporto: como } : {}) })
		} catch (err) {
			setError(mensajeDeError(err))
			setEnviando(false)
		}
	}
	const resto = CAMPOS.filter((c) => !campos.includes(c.clave))
	const decide = quienDecide.replace('Las correcciones las decide', 'La decide').replace('no tiene jefe', porOtro ? 'no tiene jefe' : 'no tienes jefe').replace('su jefe', porOtro ? 'su jefe' : 'tu jefe')
	const frase = !sinLlenar.length && fraseDe(cambios, nombre, diaTexto(dia.fecha))
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-pedir">
			<form onSubmit={alEnviar} noValidate>
				<DialogTitle id="titulo-pedir" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>{porOtro ? `¿Qué le pasó a ${nombre} el ${diaTexto(dia.fecha)}?` : `¿Qué te pasó el ${diaTexto(dia.fecha)}?`}</DialogTitle>
				<DialogContent sx={{ display: 'grid', gap: 2 }}>
					{porOtro && <Typography sx={{ color: colores.texto2 }}>{persona}. La registras en su nombre.</Typography>}
					<Opciones id="pedir-que" etiqueta="Qué pasó" opciones={lista} valor={que} onCambio={(v) => { setQue(v); setCual(registrados.length === 1 ? registrados[0].clave : ''); setHoras(Object.fromEntries(CAMPOS.map((c) => [c.clave, corta(dia.vigente[c.clave])]))) }} error={ver('que')} />
					{r?.elige && registrados.length > 1 && <Opciones id="pedir-cual" etiqueta="¿Cuál está mal?" enLinea opciones={registrados.map((c) => ({ clave: c.clave, texto: `${c.texto} (${corta(dia.vigente[c.clave])})` }))} valor={cual} onCambio={setCual} error={ver('cual')} />}
					{r?.fallo && <Opciones id="pedir-fallo" etiqueta="¿Qué falló?" enLinea opciones={FALLOS} valor={fallo} onCambio={setFallo} error={ver('fallo')} />}
					{campos.length > 0 && (
						<Box>
							<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 2, alignItems: 'start' }}>
								{CAMPOS.filter((c) => campos.includes(c.clave)).map((c) => {
									const antes = dia.vigente[c.clave]
									const vacio = !horas[c.clave] && !antes && r.piden.concat(r.fallo ? campos : []).includes(c.clave)
									return (
										<Campo key={c.clave} id={`pedir-${c.clave}`} etiqueta={c.texto} obligatorio={r.piden.includes(c.clave)} error={intento && sinLlenar.includes(c.clave) ? 'Escribe la hora.' : ''}
											ayuda={antes ? `${dia.corregidos.includes(c.clave) ? 'Ya corregida' : 'Se registró'}: ${hora(antes, dia.fecha)}` : 'Sin registro'}>
											<OutlinedInput id={`pedir-${c.clave}`} type="time" value={horas[c.clave]} onChange={(e) => setHoras((h) => ({ ...h, [c.clave]: e.target.value }))} fullWidth inputProps={{ 'aria-describedby': `pedir-${c.clave}-ayuda` }}
												sx={{ ...estiloInput, ...tnum, borderRadius: esquinas.control, ...(vacio ? { bgcolor: colores.avisoFondo, '& .MuiOutlinedInput-notchedOutline': { borderColor: colores.aviso } } : {}) }} />
										</Campo>
									)
								})}
							</Box>
							{ver('hora') && <Typography role="alert" sx={{ fontSize: letra.nota, color: colores.error, mt: 0.75 }}>{errores.hora}</Typography>}
							{resto.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1, ...tnum }}>Lo demás de ese día se queda igual: {resto.map((c) => `${c.texto.toLowerCase()} ${dia.vigente[c.clave] ? `a las ${hora(dia.vigente[c.clave], dia.fecha)}` : 'sin registro'}`).join(', ')}.</Typography>}
						</Box>
					)}
					{r && porOtro && <Opciones id="pedir-como" etiqueta="¿Cómo lo reportó?" enLinea opciones={AVISO} valor={como} onCambio={setComo} error={ver('como')} />}
					{r && (
						<Campo id="pedir-comentario" etiqueta={porOtro ? `Qué te dijo ${nombre}` : conComentario ? 'Cuéntanos qué pasó' : 'Comentario (opcional)'} obligatorio={conComentario} error={ver('comentario')}>
							<OutlinedInput id="pedir-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth inputProps={{ maxLength: 500 }} />
						</Campo>
					)}
					<Box sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
						{frase && <Typography role="status" sx={{ mb: 0.5, color: colores.tinta, fontWeight: 500, ...tnum }}>{frase}</Typography>}
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{decide}. Lo registrado no se borra. Después de {plazoDias} días también se puede pedir, pero sale marcada.</Typography>
					</Box>
					{error && <Alert severity="error" role="alert">{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Volver</Button>
					<Button type="submit" variant="contained" disabled={enviando}>{enviando ? 'Enviando…' : 'Pedir corrección'}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoPedir.propTypes = { dia: PropTypes.object.isRequired, persona: PropTypes.string, plazoDias: PropTypes.number.isRequired, quienDecide: PropTypes.string.isRequired, porOtro: PropTypes.bool, onCerrar: PropTypes.func.isRequired, enviar: PropTypes.func.isRequired }
export default DialogoPedir

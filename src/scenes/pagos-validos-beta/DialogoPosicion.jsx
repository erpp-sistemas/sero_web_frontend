// S06-d Pagos válidos (beta) › corregir la posición del predio (la que usa la ficha: domicilio_contribuyente) sin salir del
// módulo. Usa las mismas rutas y reglas de Operación › Posiciones de predios (permiso predio_posicion.update, motivo, historial y
// deshacer): clic en el mapa, coordenadas escritas o "Usar sugerencia".
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from '@mui/material'
import { colores, esquinas, letra } from '../../tema/nombres'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { posicionCorregirRequest, posicionDeshacerRequest, posicionesCatalogoRequest } from '../../api/posiciones'
import { Campo } from '../usuarios/componentes/comunes'
import MapaPunto from '../operacion/componentes/MapaPunto'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import { coordenadas, metrosEntre, metrosTexto, revisarCoordenada } from '../operacion/posiciones/comun'

const redondo = (n) => Math.round(Number(n) * 1e6) / 1e6

const DialogoPosicion = ({ abierto, contexto, predio, onCerrar, onHecho }) => {
	const [motivos, setMotivos] = useState([])
	const [lat, setLat] = useState('')
	const [lon, setLon] = useState('')
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)

	useEffect(() => {
		if (!abierto) return
		setLat(''); setLon(''); setMotivo(''); setComentario(''); setErrores({}); setError('')
		posicionesCatalogoRequest(contexto).then(({ data }) => setMotivos(data.motivos ?? [])).catch(() => setMotivos([]))
	}, [abierto, contexto])

	if (!abierto || !predio) return null
	const actual = predio.posicion ? { lat: predio.posicion.latitud, lon: predio.posicion.longitud } : null
	const sug = predio.sugerencia ? { lat: predio.sugerencia.latitud, lon: predio.sugerencia.longitud } : null
	const nuevo = !revisarCoordenada(lat, -90, 90) && !revisarCoordenada(lon, -180, 180) ? { lat: Number(String(lat).replace(',', '.')), lon: Number(String(lon).replace(',', '.')) } : null
	const usandoSugerencia = Boolean(sug && nuevo && redondo(nuevo.lat) === redondo(sug.lat) && redondo(nuevo.lon) === redondo(sug.lon))

	const enviar = async () => {
		const e = { lat: revisarCoordenada(lat, -90, 90), lon: revisarCoordenada(lon, -180, 180), motivo: motivo ? null : 'Elige el motivo.' }
		if (motivo === 'otro' && comentario.trim().length < 5) e.comentario = 'Con "Otro" escribe un comentario (al menos 5 caracteres).'
		setErrores(e)
		if (Object.values(e).some(Boolean)) return
		setEnviando(true)
		setError('')
		try {
			const cuerpo = {
				...(usandoSugerencia ? { usar_sugerencia: true } : { latitud: nuevo.lat, longitud: nuevo.lon }),
				lat_vista: predio.posicion_vista?.latitud ?? 0, lon_vista: predio.posicion_vista?.longitud ?? 0, motivo, comentario: comentario.trim() || undefined,
			}
			const { data } = await posicionCorregirRequest(contexto, predio.cuenta, cuerpo)
			onHecho(data.estado === 'sin_cambio' ? 'La cuenta ya tenía esa posición; no se cambió nada.' : `Posición del predio guardada${data.metros !== null && data.metros !== undefined ? ` (se movió ${metrosTexto(data.metros)})` : ''}.`)
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo guardar la posición.'))
		} finally {
			setEnviando(false)
		}
	}
	const deshacer = async () => {
		setEnviando(true)
		setError('')
		try {
			await posicionDeshacerRequest(contexto, predio.id_cambio_deshacible)
			onHecho('Se deshizo el último cambio de posición del predio.')
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo deshacer.'))
		} finally {
			setEnviando(false)
		}
	}

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="md" fullWidth aria-labelledby="pv-posicion-titulo">
			<DialogTitle id="pv-posicion-titulo">Corregir la posición del predio de la cuenta {predio.cuenta}</DialogTitle>
			<DialogContent dividers sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.3fr) minmax(0, 1fr)' }, gap: 2.5 }}>
				<Box>
					<LimiteMapa alto={320}>
						<MapaPunto domicilio={actual} sugerencia={sug} nuevo={nuevo} alto={320} etiquetaMapa="Mapa para marcar la posición del predio"
							alHacerClic={(p) => { setLat(String(redondo(p.lat))); setLon(String(redondo(p.lon))) }} />
					</LimiteMapa>
					<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.75 }}>En el mapa, el punto D es la posición actual (la que usa la ficha y ve la app), el S es la sugerida y el N es la nueva. Haz clic para marcar la nueva.</Typography>
				</Box>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Actual: {actual ? coordenadas(actual.lat, actual.lon) : 'sin posición'}</Typography>
					{sug && (
						<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, p: 1.5 }}>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>Sugerida: {coordenadas(sug.lat, sug.lon)}{actual ? `, a ${metrosTexto(metrosEntre(actual, sug))} de la actual` : ''}</Typography>
							{predio.sugerencia.texto_origen && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{predio.sugerencia.texto_origen}</Typography>}
							<Button size="small" sx={{ mt: 0.5, ml: -1, height: 32 }} onClick={() => { setLat(String(sug.lat)); setLon(String(sug.lon)); if (!motivo) setMotivo('visitas_coinciden') }}>Usar sugerencia</Button>
						</Box>
					)}
					<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
						<Campo id="pv-pos-lat" etiqueta="Latitud" error={errores.lat} obligatorio>
							<TextField id="pv-pos-lat" size="small" fullWidth value={lat} onChange={(e) => setLat(e.target.value)} inputProps={{ inputMode: 'decimal' }} error={Boolean(errores.lat)} />
						</Campo>
						<Campo id="pv-pos-lon" etiqueta="Longitud" error={errores.lon} obligatorio>
							<TextField id="pv-pos-lon" size="small" fullWidth value={lon} onChange={(e) => setLon(e.target.value)} inputProps={{ inputMode: 'decimal' }} error={Boolean(errores.lon)} />
						</Campo>
					</Box>
					<Campo id="pv-pos-motivo" etiqueta="Motivo" error={errores.motivo} obligatorio>
						<TextField id="pv-pos-motivo" select size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} error={Boolean(errores.motivo)} SelectProps={{ displayEmpty: true }}>
							<MenuItem value="" disabled>Elige el motivo</MenuItem>
							{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
						</TextField>
					</Campo>
					<Campo id="pv-pos-comentario" etiqueta={motivo === 'otro' ? 'Comentario' : 'Comentario (opcional)'} error={errores.comentario} obligatorio={motivo === 'otro'}>
						<TextField id="pv-pos-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
					</Campo>
					{nuevo && actual && <Typography sx={{ fontSize: letra.apoyo, color: metrosEntre(actual, nuevo) > 500 ? colores.aviso : colores.texto2 }}>Se moverá {metrosTexto(metrosEntre(actual, nuevo))}.</Typography>}
					{error && <Alert severity="error">{error}</Alert>}
				</Box>
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				{predio.id_cambio_deshacible && <Button onClick={deshacer} disabled={enviando} sx={{ mr: 'auto' }}>Deshacer el último cambio</Button>}
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar posición'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoPosicion.propTypes = { abierto: PropTypes.bool, contexto: PropTypes.object.isRequired, predio: PropTypes.object, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

export default DialogoPosicion

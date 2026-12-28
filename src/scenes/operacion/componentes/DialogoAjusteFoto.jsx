// S05-H5.3: cambiar una foto de una visita (agregar la que falta, reemplazar, cambiar tipo o quitar).
// S05-H5.13: motivo de catálogo y comentario opcional; se aplica al guardar y se puede deshacer desde el historial de la
// visita. S05-H5.17: el cambio se guarda en registro_foto_movil: lo ven también Pagos Válidos, fichas nuevas y la app.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { colores, esquinas, fuentes, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionAjusteFotoRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import { ACCIONES_AJUSTE, MAX_BYTES, RECORDATORIO_FOTOS, TIPOS_ACEPTADOS, horaSegundos, revisarMotivo } from './ajustesFotos'
import { etiquetaFoto, hora } from './utilidades'
import MotivoCambio from './MotivoCambio'

const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

const leerArchivo = (archivo) => new Promise((resolve, reject) => {
	const lector = new FileReader()
	lector.onload = () => resolve(lector.result)
	lector.onerror = () => reject(new Error('No se pudo leer el archivo.'))
	lector.readAsDataURL(archivo)
})

// pedido: { accion, visita, foto?, tipoSugerido?, archivo? (File ya elegido, S06-d) }
// pideComentario: la visita es de más de 90 días (solo un Superadmin): el comentario es obligatorio.
const DialogoAjusteFoto = ({ pedido, contexto, idUsuario, fecha, motivos, onCerrar, onHecho, pideComentario = false }) => {
	const abierto = Boolean(pedido)
	const def = pedido ? ACCIONES_AJUSTE[pedido.accion] : null
	const [tipo, setTipo] = useState('')
	const [lugar, setLugar] = useState('final') // S05-H5.16-a: 'final' | 'antes|campo-12' | 'despues|campo-14'
	const [imagen, setImagen] = useState(null) // { datos, nombre }
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	const archivoRef = useRef(null)

	useEffect(() => {
		if (!pedido) return
		const actual = pedido.foto ? (String(pedido.foto.tipo).toLowerCase().includes('fachada') ? 'fachada' : 'evidencia') : ''
		setTipo(pedido.accion === 'cambiar_tipo' ? (actual === 'fachada' ? 'evidencia' : 'fachada') : pedido.tipoSugerido ?? actual)
		setLugar('final')
		setImagen(null)
		setMotivo('')
		setComentario('')
		setErrores({})
		setError('')
		// S06-d: la foto puede venir ya elegida (arrastrada al hueco que falta en Pagos válidos beta).
		const archivo = pedido.archivo
		if (archivo) {
			if (!TIPOS_ACEPTADOS.includes(archivo.type)) setErrores({ imagen: 'Solo fotos JPEG, PNG o WEBP.' })
			else if (archivo.size > MAX_BYTES) setErrores({ imagen: 'La foto pasa de 8 MB.' })
			else leerArchivo(archivo).then((datos) => setImagen({ datos, nombre: archivo.name })).catch((err) => setErrores({ imagen: err.message }))
		}
	}, [pedido])

	if (!pedido) return null

	const delTipo = pedido.accion === 'agregar' ? (pedido.visita.fotos ?? []).filter((f) => !f.oculta && f.clase === tipo) : []

	const elegirArchivo = async (e) => {
		const archivo = e.target.files?.[0]
		e.target.value = ''
		if (!archivo) return
		if (!TIPOS_ACEPTADOS.includes(archivo.type)) return setErrores((x) => ({ ...x, imagen: 'Solo fotos JPEG, PNG o WEBP.' }))
		if (archivo.size > MAX_BYTES) return setErrores((x) => ({ ...x, imagen: 'La foto pasa de 8 MB.' }))
		try {
			setImagen({ datos: await leerArchivo(archivo), nombre: archivo.name })
			setErrores((x) => ({ ...x, imagen: undefined }))
		} catch (err) {
			setErrores((x) => ({ ...x, imagen: err.message }))
		}
	}

	const enviar = async () => {
		const nuevos = revisarMotivo(motivo, comentario)
		if (pideComentario && comentario.trim().length < 10) nuevos.comentario = 'Esta visita es de hace más de 90 días: explica por qué se cambia (al menos 10 caracteres).'
		if (def.pideTipo && !tipo) nuevos.tipo = 'Elige fachada o evidencia.'
		if (def.pideImagen && !imagen) nuevos.imagen = 'Elige la foto.'
		setErrores(nuevos)
		if (Object.keys(nuevos).length) return
		setEnviando(true)
		setError('')
		try {
			await operacionAjusteFotoRequest(contexto, {
				id_usuario: Number(idUsuario),
				fecha,
				cuenta: pedido.visita.cuenta,
				accion: pedido.accion,
				id_gestion: pedido.visita.id,
				...(pedido.foto ? { origen: pedido.foto.origen, id_foto: pedido.foto.id_foto } : {}),
				...(def.pideTipo ? { tipo } : {}),
				...(def.pideImagen ? { imagenBase64: imagen.datos } : {}),
				...(delTipo.length && lugar !== 'final' ? { lugar: { lado: lugar.split('|')[0], foto: lugar.split('|')[1] } } : {}),
				motivo,
				...(comentario.trim() ? { comentario: comentario.trim() } : {}),
			})
			onHecho('Cambio aplicado. Puedes deshacerlo desde el historial de la visita.')
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar el cambio. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-ajuste-foto">
			<DialogTitle id="titulo-ajuste-foto" sx={{ pr: 6 }}>
				<Typography component="span" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta, display: 'block' }}>{def.titulo}</Typography>
				<Typography component="span" sx={{ ...mono, color: colores.texto2, display: 'block', mt: 0.5 }}>
					{pedido.visita.cuenta}, visita de las {hora(pedido.visita.hora)}
					{pedido.foto ? `; ${etiquetaFoto(pedido.foto.tipo).toLowerCase()} de las ${hora(pedido.foto.hora)}` : ''}
				</Typography>
				<IconButton onClick={onCerrar} disabled={enviando} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}>
					<CloseIcon />
				</IconButton>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
				{pedido.foto && (
					<Box component="img" src={pedido.foto.url} alt={`${etiquetaFoto(pedido.foto.tipo)} actual`} sx={{ width: '100%', maxHeight: 220, objectFit: 'contain', bgcolor: colores.banda, borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}` }} />
				)}
				{def.pideTipo && (
					<Campo id="ajuste-tipo" etiqueta={pedido.accion === 'cambiar_tipo' ? 'Nuevo tipo' : 'Tipo de foto'} error={errores.tipo} obligatorio>
						<RadioGroup row id="ajuste-tipo" value={tipo} onChange={(e) => { setTipo(e.target.value); setLugar('final') }}>
							<FormControlLabel value="fachada" control={<Radio size="small" />} label="Fachada" />
							<FormControlLabel value="evidencia" control={<Radio size="small" />} label="Evidencia" />
						</RadioGroup>
					</Campo>
				)}
				{delTipo.length > 0 && (
					<Campo id="ajuste-lugar" etiqueta="Lugar entre las fotos de este tipo" ayuda="La última de cada tipo es la principal. Si la foto trae la hora de la cámara, esa hora decide su lugar.">
						<TextField id="ajuste-lugar" select size="small" fullWidth value={lugar} onChange={(e) => setLugar(e.target.value)}>
							<MenuItem value="final">Al final</MenuItem>
							{delTipo.flatMap((f) => [['antes', 'Antes'], ['despues', 'Después']].map(([lado, texto]) => (
								<MenuItem key={`${lado}|${f.id}`} value={`${lado}|${f.id}`}>{texto} de la foto de las {horaSegundos(f.hora)}</MenuItem>
							)))}
						</TextField>
					</Campo>
				)}
				{def.pideImagen && <Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{RECORDATORIO_FOTOS}</Typography>}
				{def.nota && <Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{def.nota}</Typography>}
				{def.pideImagen && (
					<Campo id="ajuste-imagen" etiqueta={pedido.accion === 'reemplazar' ? 'Foto nueva' : 'Foto'} error={errores.imagen} ayuda="JPEG, PNG o WEBP de hasta 8 MB." obligatorio>
						<input ref={archivoRef} id="ajuste-imagen" type="file" accept={TIPOS_ACEPTADOS.join(',')} onChange={elegirArchivo} hidden />
						{imagen ? (
							<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
								<Box component="img" src={imagen.datos} alt="Foto elegida" sx={{ width: 120, height: 90, objectFit: 'cover', borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}` }} />
								<Box sx={{ minWidth: 0 }}>
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, wordBreak: 'break-all' }}>{imagen.nombre}</Typography>
									<Button variant="outlined" size="small" onClick={() => archivoRef.current?.click()} sx={{ mt: 1, height: 32 }}>Elegir otra</Button>
								</Box>
							</Box>
						) : (
							<Button variant="outlined" startIcon={<AddPhotoAlternateOutlinedIcon />} onClick={() => archivoRef.current?.click()}>Elegir foto</Button>
						)}
					</Campo>
				)}
				<MotivoCambio id="ajuste" motivos={motivos} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={errores} comentarioObligatorio={pideComentario} />
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
					Se aplica al guardar, con tu nombre y la hora, y se puede deshacer.{def.nota ? '' : ' También lo verán Pagos Válidos, las fichas nuevas y la app.'}
				</Typography>
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Guardando…' : def.boton ?? 'Guardar cambio'}</Button>
			</DialogActions>
		</Dialog>
	)
}

DialogoAjusteFoto.propTypes = {
	pedido: PropTypes.object,
	contexto: PropTypes.object,
	idUsuario: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
	fecha: PropTypes.string,
	motivos: PropTypes.array.isRequired,
	onCerrar: PropTypes.func.isRequired,
	onHecho: PropTypes.func.isRequired,
	pideComentario: PropTypes.bool,
}

export default DialogoAjusteFoto

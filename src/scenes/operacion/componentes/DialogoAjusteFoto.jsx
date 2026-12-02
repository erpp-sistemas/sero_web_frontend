// S05-H5.3: pedir un ajuste de foto de una visita (agregar la que falta, reemplazar, cambiar tipo, ocultar o volver a
// mostrar). Motivo obligatorio. Queda pendiente hasta que otra persona lo apruebe; no cambia la foto de la app, ni pagos
// válidos, ni fichas.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionAjusteFotoRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import { ACCIONES_AJUSTE, MAX_BYTES, TIPOS_ACEPTADOS } from './ajustesFotos'
import { etiquetaFoto, hora } from './utilidades'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }

const leerArchivo = (archivo) => new Promise((resolve, reject) => {
	const lector = new FileReader()
	lector.onload = () => resolve(lector.result)
	lector.onerror = () => reject(new Error('No se pudo leer el archivo.'))
	lector.readAsDataURL(archivo)
})

// pedido: { accion, visita, foto?, tipoSugerido? }
const DialogoAjusteFoto = ({ pedido, contexto, idUsuario, fecha, onCerrar, onHecho }) => {
	const abierto = Boolean(pedido)
	const def = pedido ? ACCIONES_AJUSTE[pedido.accion] : null
	const [tipo, setTipo] = useState('')
	const [imagen, setImagen] = useState(null) // { datos, nombre }
	const [motivo, setMotivo] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	const archivoRef = useRef(null)

	useEffect(() => {
		if (!pedido) return
		const actual = pedido.foto ? (String(pedido.foto.tipo).toLowerCase().includes('fachada') ? 'fachada' : 'evidencia') : ''
		setTipo(pedido.accion === 'cambiar_tipo' ? (actual === 'fachada' ? 'evidencia' : 'fachada') : pedido.tipoSugerido ?? actual)
		setImagen(null)
		setMotivo('')
		setErrores({})
		setError('')
	}, [pedido])

	if (!pedido) return null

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
		const nuevos = {}
		if (def.pideTipo && !tipo) nuevos.tipo = 'Elige fachada o evidencia.'
		if (def.pideImagen && !imagen) nuevos.imagen = 'Elige la foto.'
		const m = motivo.trim()
		if (m.length < 10) nuevos.motivo = 'Escribe el motivo (al menos 10 caracteres).'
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
				...(pedido.foto ? { origen: pedido.foto.origen, id_foto: pedido.foto.id_foto } : {}),
				...(def.pideTipo ? { tipo } : {}),
				...(def.pideImagen ? { imagenBase64: imagen.datos } : {}),
				motivo: m,
			})
			onHecho('El cambio quedó pendiente de aprobar. Se verá en la visita cuando otra persona lo apruebe.')
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar el cambio. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	return (
		<Dialog open={abierto} onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-ajuste-foto">
			<DialogTitle id="titulo-ajuste-foto" sx={{ pr: 6 }}>
				<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>{def.titulo}</Typography>
				<Typography component="span" sx={{ ...mono, color: colores.texto2, display: 'block', mt: 0.5 }}>
					{pedido.visita.cuenta} · visita de las {hora(pedido.visita.hora)}
					{pedido.foto ? ` · ${etiquetaFoto(pedido.foto.tipo)} de las ${hora(pedido.foto.hora)}` : ''}
				</Typography>
				<IconButton onClick={onCerrar} disabled={enviando} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}>
					<CloseIcon />
				</IconButton>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
				{pedido.foto && (
					<Box component="img" src={pedido.foto.url} alt={`${etiquetaFoto(pedido.foto.tipo)} actual`} sx={{ width: '100%', maxHeight: 220, objectFit: 'contain', bgcolor: colores.banda, borderRadius: '4px', border: `1px solid ${colores.linea}` }} />
				)}
				{def.pideTipo && (
					<Campo id="ajuste-tipo" etiqueta={pedido.accion === 'cambiar_tipo' ? 'Nuevo tipo' : 'Tipo de foto'} error={errores.tipo} obligatorio>
						<RadioGroup row id="ajuste-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
							<FormControlLabel value="fachada" control={<Radio size="small" />} label="Fachada" />
							<FormControlLabel value="evidencia" control={<Radio size="small" />} label="Evidencia" />
						</RadioGroup>
					</Campo>
				)}
				{def.pideImagen && (
					<Campo id="ajuste-imagen" etiqueta={pedido.accion === 'reemplazar' ? 'Foto nueva' : 'Foto'} error={errores.imagen} ayuda="JPEG, PNG o WEBP de hasta 8 MB." obligatorio>
						<input ref={archivoRef} id="ajuste-imagen" type="file" accept={TIPOS_ACEPTADOS.join(',')} onChange={elegirArchivo} hidden />
						{imagen ? (
							<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
								<Box component="img" src={imagen.datos} alt="Foto elegida" sx={{ width: 120, height: 90, objectFit: 'cover', borderRadius: '4px', border: `1px solid ${colores.linea}` }} />
								<Box sx={{ minWidth: 0 }}>
									<Typography sx={{ fontSize: 13, color: colores.texto2, wordBreak: 'break-all' }}>{imagen.nombre}</Typography>
									<Button variant="outlined" size="small" onClick={() => archivoRef.current?.click()} sx={{ mt: 1, height: 32 }}>Elegir otra</Button>
								</Box>
							</Box>
						) : (
							<Button variant="outlined" startIcon={<AddPhotoAlternateOutlinedIcon />} onClick={() => archivoRef.current?.click()}>Elegir foto</Button>
						)}
					</Campo>
				)}
				<Campo id="ajuste-motivo" etiqueta="Motivo" error={errores.motivo} ayuda={`${motivo.trim().length}/300 · Queda en la auditoría.`} obligatorio>
					<TextField
						id="ajuste-motivo"
						multiline
						minRows={2}
						fullWidth
						value={motivo}
						onChange={(e) => setMotivo(e.target.value.slice(0, 300))}
						placeholder={pedido.accion === 'ocultar' ? 'Ej. La foto es de otra cuenta' : 'Ej. La foto no subió desde la app; el gestor la mandó por WhatsApp'}
						inputProps={{ 'aria-describedby': errores.motivo ? 'ajuste-motivo-error' : 'ajuste-motivo-ayuda' }}
					/>
				</Campo>
				<Typography sx={{ fontSize: 13, color: colores.texto2 }}>
					Quedará <b style={{ fontWeight: 500 }}>pendiente de aprobar</b> hasta que otra persona lo revise. Se marca como hecho desde la web, con tu nombre y la hora.
					{pedido.accion === 'ocultar' ? ' Ocultar no borra la foto.' : ''} No cambia lo que guardó la app, ni pagos válidos, ni las fichas.
				</Typography>
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar para aprobar'}</Button>
			</DialogActions>
		</Dialog>
	)
}

DialogoAjusteFoto.propTypes = {
	pedido: PropTypes.object,
	contexto: PropTypes.object,
	idUsuario: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
	fecha: PropTypes.string,
	onCerrar: PropTypes.func.isRequired,
	onHecho: PropTypes.func.isRequired,
}

export default DialogoAjusteFoto

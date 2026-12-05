// S05-H5.9: corregir la ubicación de una visita (o volver a la original). La corrección queda pendiente hasta que otra
// persona con permiso la apruebe; la ubicación original de la app nunca se cambia. Fuentes: un punto marcado en el mapa
// o el domicilio de la cuenta (no si ese punto lo comparten muchas cuentas). Motivo de catálogo y comentario obligatorio.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Radio, RadioGroup, Skeleton, TextField, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCorregirUbicacionRequest, operacionDatosUbicacionRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import MapaPunto from './MapaPunto'
import { distanciaTexto, hora } from './utilidades'

const metrosEntre = (a, b) => {
	if (!a || !b) return null
	const r = Math.PI / 180
	const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
	return Math.round(6371000 * 2 * Math.asin(Math.sqrt(h)))
}
const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }

// pedido: { visita, accion: 'corregir' | 'restaurar' }
const DialogoUbicacion = ({ pedido, contexto, onCerrar, onHecho }) => {
	const [datos, setDatos] = useState(null)
	const [errorCarga, setErrorCarga] = useState('')
	const [fuente, setFuente] = useState('mapa')
	const [nuevo, setNuevo] = useState(null)
	const [motivo, setMotivo] = useState('')
	const [descripcion, setDescripcion] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)

	useEffect(() => {
		if (!pedido) return
		setDatos(null); setErrorCarga(''); setFuente('mapa'); setNuevo(null); setMotivo(''); setDescripcion(''); setComentario(''); setErrores({}); setError('')
		operacionDatosUbicacionRequest(contexto, pedido.visita.id)
			.then(({ data }) => setDatos(data))
			.catch((e) => setErrorCarga(mensajeDeError(e, 'No se pudieron cargar los datos de la visita.')))
	}, [pedido, contexto])

	const domicilio = datos?.domicilio ?? null
	const domicilioUsable = Boolean(domicilio && !domicilio.compartido)
	const actual = datos?.vigente ?? datos?.original ?? null
	const punto = pedido?.accion === 'restaurar' ? datos?.original : fuente === 'domicilio' ? (domicilioUsable ? { lat: domicilio.lat, lon: domicilio.lon } : null) : nuevo
	const restringido = fuente === 'domicilio' && Boolean(datos?.original)
	const motivosPermitidos = useMemo(() => (datos?.motivos ?? []).filter((m) => !restringido || datos.motivos_domicilio_con_gps.includes(m.clave)), [datos, restringido])
	useEffect(() => {
		if (motivo && !motivosPermitidos.some((m) => m.clave === motivo)) setMotivo('')
	}, [motivosPermitidos, motivo])

	if (!pedido) return null
	const restaurar = pedido.accion === 'restaurar'

	const enviar = async () => {
		const e = {}
		if (!restaurar) {
			if (!punto) e.punto = fuente === 'mapa' ? 'Haz clic en el mapa donde está el predio.' : 'El domicilio no se puede usar.'
			if (!motivo) e.motivo = 'Elige el motivo.'
			if (motivo === 'otro' && descripcion.trim().length < 10) e.descripcion = 'Describe el motivo (al menos 10 caracteres).'
		}
		if (comentario.trim().length < 10) e.comentario = 'Escribe el comentario (al menos 10 caracteres).'
		setErrores(e)
		if (Object.keys(e).length) return
		setEnviando(true)
		setError('')
		try {
			await operacionCorregirUbicacionRequest(contexto, {
				id_gestion: pedido.visita.id,
				accion: restaurar ? 'restaurar' : 'corregir',
				fuente: restaurar ? undefined : fuente,
				latitud: !restaurar && fuente === 'mapa' ? punto.lat : undefined,
				longitud: !restaurar && fuente === 'mapa' ? punto.lon : undefined,
				motivo: restaurar ? undefined : motivo,
				descripcion: motivo === 'otro' ? descripcion.trim() : undefined,
				comentario: comentario.trim(),
			})
			onHecho(restaurar ? 'Pediste volver a la ubicación original: queda pendiente de aprobar.' : 'Corrección de ubicación enviada: queda pendiente de que otra persona la apruebe.')
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo guardar. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	const desdeOriginal = metrosEntre(datos?.original, punto)
	const alDomicilio = metrosEntre(domicilio, punto)

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="md" fullWidth aria-labelledby="titulo-ubicacion">
			<DialogTitle id="titulo-ubicacion">
				<Typography component="span" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta, display: 'block' }}>
					{restaurar ? 'Volver a la ubicación original' : 'Corregir la ubicación de la visita'}
				</Typography>
				<Typography component="span" sx={{ fontSize: 13, color: colores.texto2, display: 'block', mt: 0.5 }}>
					Cuenta <Box component="span" sx={mono}>{pedido.visita.cuenta}</Box> · visita de las {hora(pedido.visita.hora)}. La ubicación que mandó la app no se borra: la corrección se guarda aparte y cuenta cuando otra persona la aprueba.
				</Typography>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
				{errorCarga && <Alert severity="error">{errorCarga}</Alert>}
				{!datos && !errorCarga && <Skeleton variant="rectangular" height={300} />}
				{datos && (
					<>
						{!restaurar && (
							<Campo id="ubicacion-fuente" etiqueta="¿De dónde sale la ubicación correcta?" obligatorio>
								<RadioGroup id="ubicacion-fuente" row value={fuente} onChange={(e) => setFuente(e.target.value)}>
									<FormControlLabel value="mapa" control={<Radio size="small" />} label="Marcarla en el mapa" />
									<FormControlLabel value="domicilio" disabled={!domicilioUsable} control={<Radio size="small" />} label="Usar el domicilio de la cuenta" />
								</RadioGroup>
								{!domicilio && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>La cuenta no tiene coordenadas en su domicilio.</Typography>}
								{domicilio?.compartido && (
									<Typography sx={{ fontSize: 12, color: '#9A5B00' }}>
										El domicilio está en un punto que comparten {domicilio.cuentas_en_el_punto} cuentas: no sirve como ubicación del predio.
									</Typography>
								)}
								{fuente === 'domicilio' && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>Se marcará como “ubicación del domicilio, no del gestor”.</Typography>}
							</Campo>
						)}
						<LimiteMapa alto={300}>
							<MapaPunto
								original={datos.original}
								domicilio={domicilio}
								nuevo={restaurar ? null : punto}
								alHacerClic={!restaurar && fuente === 'mapa' ? setNuevo : undefined}
							/>
						</LimiteMapa>
						<Typography sx={{ fontSize: 12, color: colores.texto3 }}>
							O = ubicación original de la app{datos.vigente ? ' · la visita hoy usa una corrección aprobada' : ''} · D = domicilio de la cuenta{!restaurar ? ' · N = nueva' : ''}
							{!restaurar && fuente === 'mapa' ? '. Haz clic donde está el predio.' : '.'}
						</Typography>
						{errores.punto && <Typography sx={{ fontSize: 12, color: '#B42318' }}>{errores.punto}</Typography>}
						<Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', fontSize: 13, color: colores.texto2 }} aria-live="polite">
							{!datos.original && <span>La visita no tiene ubicación original.</span>}
							{restaurar && datos.vigente && <span>Corrección vigente: {datos.vigente.motivo_texto} · {datos.vigente.fuente_texto}; a {distanciaTexto(metrosEntre(datos.original, datos.vigente)).replace('≈ ', '')} de la original.</span>}
							{!restaurar && punto && desdeOriginal !== null && <span>A {distanciaTexto(desdeOriginal).replace('≈ ', '')} de la ubicación original</span>}
							{!restaurar && punto && alDomicilio !== null && <span>A {distanciaTexto(alDomicilio).replace('≈ ', '')} del domicilio</span>}
							{!restaurar && actual && punto && metrosEntre(actual, punto) > 5000 && <Box component="span" sx={{ color: '#9A5B00' }}>Más de 5 km: revisa que el punto sea correcto.</Box>}
						</Box>
						{!restaurar && (
							<>
								<Campo id="ubicacion-motivo" etiqueta="Motivo" error={errores.motivo} obligatorio
									ayuda={restringido ? 'La visita sí tiene ubicación: para usar el domicilio el motivo debe ser “Predio localizado después” o “Falla del GPS del teléfono”.' : undefined}>
									<TextField id="ubicacion-motivo" select fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} SelectProps={{ displayEmpty: true }}>
										<MenuItem value="" disabled>Elige el motivo</MenuItem>
										{motivosPermitidos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
									</TextField>
								</Campo>
								{motivo === 'otro' && (
									<Campo id="ubicacion-descripcion" etiqueta="Describe el motivo" error={errores.descripcion} obligatorio>
										<TextField id="ubicacion-descripcion" fullWidth value={descripcion} onChange={(e) => setDescripcion(e.target.value.slice(0, 300))} />
									</Campo>
								)}
							</>
						)}
						<Campo id="ubicacion-comentario" etiqueta="Comentario" error={errores.comentario} ayuda="Qué revisaste y por qué. Queda en la auditoría y lo ve quien aprueba." obligatorio>
							<TextField id="ubicacion-comentario" multiline minRows={2} fullWidth value={comentario} onChange={(e) => setComentario(e.target.value.slice(0, 300))} />
						</Campo>
						{error && <Alert severity="error">{error}</Alert>}
					</>
				)}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando || !datos}>{enviando ? 'Enviando…' : restaurar ? 'Pedir volver a la original' : 'Enviar para aprobar'}</Button>
			</DialogActions>
		</Dialog>
	)
}

DialogoUbicacion.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

export default DialogoUbicacion

// S05-H5.9: corregir la ubicación de una visita (o volver a la original). S05-H5.17: la corrección se guarda en la gestión y
// solo es para errores del teléfono; el original queda en la bitácora y solo lo ve quien tiene Auditoría de evidencia (D5).
// La primera y la última visita del día (reporte de asistencia) solo las corrige un Superadmin, con comentario (D6).
// Fuentes: un punto marcado en el mapa o el domicilio de la cuenta (no si ese punto lo comparten muchas cuentas).
// S05-H5.13: se aplica al guardar y se puede deshacer; motivo de catálogo (también para volver a la original) y
// comentario opcional (obligatorio con "Otro").
// S05-H5.14-e (decisión D6): en una visita con "Predio localizado", casilla opcional "También actualizar la posición del
// predio" (domicilio_contribuyente, la que ve la app), con permiso predio_posicion.update. Historiales separados.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, fuentes, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCorregirUbicacionRequest, operacionDatosUbicacionRequest } from '../../../api/operacion'
import { Campo } from '../../usuarios/componentes/comunes'
import MotivoCambio from './MotivoCambio'
import { revisarMotivo } from './ajustesFotos'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import MapaPunto from './MapaPunto'
import { distanciaTexto, hora } from './utilidades'
import useMisPermisos from '../../../hooks/useMisPermisos'

const metrosEntre = (a, b) => {
	if (!a || !b) return null
	const r = Math.PI / 180
	const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
	return Math.round(6371000 * 2 * Math.asin(Math.sqrt(h)))
}
const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

// pedido: { visita, accion: 'corregir' | 'restaurar' }
const DialogoUbicacion = ({ pedido, contexto, onCerrar, onHecho }) => {
	const [datos, setDatos] = useState(null)
	const [errorCarga, setErrorCarga] = useState('')
	const [fuente, setFuente] = useState('mapa')
	const [nuevo, setNuevo] = useState(null)
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [actualizarPosicion, setActualizarPosicion] = useState(false)
	const { puede } = useMisPermisos()

	useEffect(() => {
		if (!pedido) return
		setDatos(null); setErrorCarga(''); setFuente('mapa'); setNuevo(null); setMotivo(''); setComentario(''); setErrores({}); setError(''); setActualizarPosicion(false)
		operacionDatosUbicacionRequest(contexto, pedido.visita.id)
			.then(({ data }) => setDatos(data))
			.catch((e) => setErrorCarga(mensajeDeError(e, 'No se pudieron cargar los datos de la visita.')))
	}, [pedido, contexto])

	const domicilio = datos?.domicilio ?? null
	const domicilioUsable = Boolean(domicilio && !domicilio.compartido)
	const actual = datos?.actual ?? null
	const punto = pedido?.accion === 'restaurar' ? null : fuente === 'domicilio' ? (domicilioUsable ? { lat: domicilio.lat, lon: domicilio.lon } : null) : nuevo
	const restaurando = pedido?.accion === 'restaurar'
	const restringido = !restaurando && fuente === 'domicilio' && Boolean(datos?.tiene_original)
	const motivosPermitidos = useMemo(() => (restaurando ? datos?.motivos_restaurar ?? [] : (datos?.motivos ?? []).filter((m) => !restringido || datos.motivos_domicilio_con_gps.includes(m.clave))), [datos, restringido, restaurando])
	useEffect(() => {
		if (motivo && !motivosPermitidos.some((m) => m.clave === motivo)) setMotivo('')
	}, [motivosPermitidos, motivo])

	if (!pedido) return null
	const restaurar = pedido.accion === 'restaurar'

	const enviar = async () => {
		const e = revisarMotivo(motivo, comentario)
		if (!restaurar && !punto) e.punto = fuente === 'mapa' ? 'Haz clic en el mapa donde fue la visita.' : 'El domicilio no se puede usar.'
		if (datos?.asistencia && comentario.trim().length < 10) e.comentario = 'Escribe por qué se cambia (al menos 10 caracteres).'
		setErrores(e)
		if (Object.keys(e).length) return
		setEnviando(true)
		setError('')
		try {
			const { data } = await operacionCorregirUbicacionRequest(contexto, {
				id_gestion: pedido.visita.id,
				accion: restaurar ? 'restaurar' : 'corregir',
				fuente: restaurar ? undefined : fuente,
				latitud: !restaurar && fuente === 'mapa' ? punto.lat : undefined,
				longitud: !restaurar && fuente === 'mapa' ? punto.lon : undefined,
				motivo,
				comentario: comentario.trim() || undefined,
				...(ofrecerPosicion && actualizarPosicion ? { actualizar_posicion: true } : {}),
			})
			const pos = data?.posicion
			const textoPosicion = !pos ? '' : pos.estado === 'aplicada' ? ' También se actualizó la posición del predio (se deshace en Posiciones de predios).'
				: pos.estado === 'sin_cambio' ? ' La posición del predio ya era esa.' : ` La posición del predio no se actualizó: ${pos.mensaje}`
			onHecho(restaurar ? 'La visita volvió a su ubicación original. Puedes deshacerlo desde el historial.' : `Ubicación corregida. Puedes deshacerlo desde el historial de la visita.${textoPosicion}`)
		} catch (err) {
			setError(mensajeDeError(err, 'No se pudo guardar. Intenta de nuevo.'))
		} finally {
			setEnviando(false)
		}
	}

	const ofrecerPosicion = !restaurar && datos?.estatus_predio === 'Predio localizado' && puede('predio_posicion', 'update')
	const desdeActual = metrosEntre(actual, punto)
	const bloqueada = datos ? !datos.puede_corregir : false
	const alDomicilio = metrosEntre(domicilio, punto)

	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="md" fullWidth aria-labelledby="titulo-ubicacion">
			<DialogTitle id="titulo-ubicacion">
				<Typography component="span" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta, display: 'block' }}>
					{restaurar ? 'Volver a la ubicación original' : 'Corregir la ubicación de la visita'}
				</Typography>
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2, display: 'block', mt: 0.5 }}>
					Cuenta <Box component="span" sx={mono}>{pedido.visita.cuenta}</Box>, visita de las {hora(pedido.visita.hora)}
				</Typography>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
				{errorCarga && <Alert severity="error">{errorCarga}</Alert>}
				{!datos && !errorCarga && <Skeleton variant="rectangular" height={300} />}
				{!restaurar && (
					<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>
						Corrige la ubicación solo si el GPS del teléfono falló: brincó a otro lugar o marca un punto imposible. Si el predio está mal ubicado, corrige la posición del predio.
					</Typography>
				)}
				{datos?.asistencia && (
					<Alert severity={bloqueada ? 'warning' : 'info'}>
						Es {datos.asistencia_texto} de este gestor. El reporte de asistencia mide con ella la distancia a su entrada o salida, así que solo un Superadmin puede cambiarla, con comentario.
						{bloqueada ? ' Pídeselo a un Superadmin.' : ' El reporte cambiará y quedará marcado en Auditoría de evidencia.'}
					</Alert>
				)}
				{datos && !bloqueada && (
					<>
						{!restaurar && (
							<Campo id="ubicacion-fuente" etiqueta="¿De dónde sale la ubicación correcta?" obligatorio>
								<RadioGroup id="ubicacion-fuente" row value={fuente} onChange={(e) => setFuente(e.target.value)}>
									<FormControlLabel value="mapa" control={<Radio size="small" />} label="Marcarla en el mapa" />
									<FormControlLabel value="domicilio" disabled={!domicilioUsable} control={<Radio size="small" />} label="Usar el domicilio de la cuenta" />
								</RadioGroup>
								{!domicilio && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>La cuenta no tiene coordenadas en su domicilio.</Typography>}
								{domicilio?.compartido && (
									<Typography sx={{ fontSize: letra.nota, color: colores.aviso }}>
										El domicilio está en un punto que comparten {domicilio.cuentas_en_el_punto} cuentas: no sirve como ubicación del predio.
									</Typography>
								)}
								{fuente === 'domicilio' && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Se marcará como “ubicación del domicilio, no del gestor”.</Typography>}
							</Campo>
						)}
						<LimiteMapa alto={300}>
							<MapaPunto
								original={datos.corregida ? datos.original : null}
								actual={actual}
								domicilio={domicilio}
								sugerencia={datos.predio}
								nuevo={restaurar ? null : punto}
								alHacerClic={!restaurar && fuente === 'mapa' ? setNuevo : undefined}
							/>
						</LimiteMapa>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>
							En el mapa, el punto V es la visita hoy{datos.corregida ? ' (corregida)' : ''}{datos.original && datos.corregida ? ', el O la original del teléfono' : ''}, el D la posición del predio (el domicilio, la que ve la app){datos.predio ? `, el S la posición sugerida (${datos.predio.verificada ? 'confiable' : 'de una visita'})` : ''}{!restaurar ? ' y el N la nueva' : ''}.
							{!restaurar && fuente === 'mapa' ? ' Haz clic donde fue la visita.' : ''}
						</Typography>
						{errores.punto && <Typography sx={{ fontSize: letra.nota, color: colores.error }}>{errores.punto}</Typography>}
						<Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', fontSize: letra.apoyo, color: colores.texto2 }} aria-live="polite">
							{!datos.tiene_original && <span>El teléfono no mandó ubicación.</span>}
							{restaurar && datos.vigente && <span>Corrección de hoy: {datos.vigente.motivo_texto} ({datos.vigente.fuente_texto}){datos.vigente.metros_desde_original !== null ? `, a ${distanciaTexto(datos.vigente.metros_desde_original).replace(/^≈ /, '')} de la original` : ''}.</span>}
							{!restaurar && punto && desdeActual !== null && <span>A {distanciaTexto(desdeActual).replace(/^≈ /, '')} de donde está hoy</span>}
							{!restaurar && punto && alDomicilio !== null && <span>A {distanciaTexto(alDomicilio).replace(/^≈ /, '')} del domicilio</span>}
							{!restaurar && actual && punto && metrosEntre(actual, punto) > 5000 && <Box component="span" sx={{ color: colores.aviso }}>Más de 5 km: revisa que el punto sea correcto.</Box>}
						</Box>
						{restringido && (
							<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>La visita sí tiene ubicación: para usar el domicilio el motivo debe ser que el GPS brincó o que la ubicación es imposible.</Typography>
						)}
						<MotivoCambio id="ubicacion" motivos={motivosPermitidos} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={errores} comentarioObligatorio={Boolean(datos.asistencia)} ayudaComentario="Qué revisaste y por qué. Queda en el historial." />
						{ofrecerPosicion && (
							<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, px: 2, py: 1 }}>
								<FormControlLabel
									control={<Checkbox size="small" checked={actualizarPosicion} onChange={(e) => setActualizarPosicion(e.target.checked)} />}
									label={<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>También actualizar la posición del predio</Typography>}
								/>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto3, ml: 4 }}>
									La posición del predio es la que ve la app de los gestores{alDomicilio !== null && punto ? `; hoy está a ${distanciaTexto(alDomicilio).replace('≈ ', '')} de este punto` : ''}. Se guarda en su propio historial: deshacer esta corrección no la regresa.
								</Typography>
							</Box>
						)}
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Se aplica al guardar, con tu nombre y la hora, y se puede deshacer. La original queda guardada para Auditoría.</Typography>
						{error && <Alert severity="error">{error}</Alert>}
					</>
				)}
			</DialogContent>
			<DialogActions sx={{ px: 3, py: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				{!bloqueada && <Button variant="contained" onClick={enviar} disabled={enviando || !datos}>{enviando ? 'Guardando…' : restaurar ? 'Volver a la original' : 'Guardar ubicación'}</Button>}
			</DialogActions>
		</Dialog>
	)
}

DialogoUbicacion.propTypes = { pedido: PropTypes.object, contexto: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

export default DialogoUbicacion

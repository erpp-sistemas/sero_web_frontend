// S05-H5.14-b Posiciones de predios › Buscar cuenta: posición actual (domicilio_contribuyente), sugerencia de visitas,
// corregir (mapa o latitud/longitud, motivo y comentario; se aplica al guardar), historial y "Deshacer" del más reciente.
// Con `cuentaFija` es la misma pantalla dentro de un panel (ficha de la cuenta, detalle del gestor): sin buscador ni enlaces que saquen.
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useSearchParams } from 'react-router-dom'
import {
	Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Skeleton, Table, TableBody, TableCell,
	TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import BuscarCuentaIcon from '@mui/icons-material/PlaceOutlined'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { posicionCorregirRequest, posicionCuentaRequest, posicionDeshacerRequest } from '../../../api/posiciones'
import { Campo, ChipEstado, EstadoPantalla } from '../../usuarios/componentes/comunes'
import useMisPermisos from '../../../hooks/useMisPermisos'
import MapaPunto from '../componentes/MapaPunto'
import { Tarjeta } from '../../../components/piezas'
import { RELLENO, estiloTarjeta, fijaDerecha, fijaDerechaEncabezado, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal } from '../../../components/piezas/estilos'
import { ESTADOS_POSICION, compacta, coordenadas, cuando, metrosEntre, metrosTexto, mono, revisarCoordenada } from './comun'
import EnlaceFicha from '../../../components/cuenta/EnlaceFicha'
import PanelFotos from '../../../components/cuenta/PanelFotos'

const AVISO_METROS = 500

const DialogoDeshacerPosicion = ({ cambio, contexto, onCerrar, onHecho }) => {
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setComentario(''); setError('') }, [cambio])
	if (!cambio) return null
	const enviar = async () => {
		setEnviando(true)
		setError('')
		try {
			await posicionDeshacerRequest(contexto, cambio.id, comentario.trim() || undefined)
			onHecho()
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo deshacer.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-deshacer-posicion">
			<DialogTitle id="titulo-deshacer-posicion">Deshacer el cambio de posición</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 2 }}>
					La posición vuelve a <Box component="span" sx={mono}>{coordenadas(cambio.latitud_antes, cambio.longitud_antes)}</Box>. El cambio original se queda en el historial.
				</Typography>
				<Campo id="deshacer-comentario" etiqueta="Comentario (opcional)">
					<TextField id="deshacer-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
				</Campo>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Deshaciendo…' : 'Deshacer'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoDeshacerPosicion.propTypes = { cambio: PropTypes.object, contexto: PropTypes.object, onCerrar: PropTypes.func, onHecho: PropTypes.func }

const BuscarCuenta = ({ contexto, motivos, puedeCorregir, onCambio, cuentaFija }) => {
	const { puede } = useMisPermisos()
	const [busqueda, setBusqueda] = useSearchParams()
	const cuentaUrl = cuentaFija ?? busqueda.get('cuenta') ?? ''
	// "Ver visitas y fotos" abre aquí mismo un panel (?panel=fotos); Atrás lo cierra.
	const panelFotos = !cuentaFija && busqueda.get('panel') === 'fotos' && Boolean(contexto.idProceso) && puede('operacion_fotos', 'read')
	const ponerPanel = (abrir) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		if (abrir) p.set('panel', 'fotos')
		else p.delete('panel')
		return p
	}, { replace: true })
	const [texto, setTexto] = useState(cuentaUrl)
	const [datos, setDatos] = useState(null)
	const [estado, setEstado] = useState(cuentaUrl ? 'cargando' : 'vacio') // vacio | cargando | listo | no_existe | error
	const [errorCarga, setErrorCarga] = useState('')
	const [lat, setLat] = useState('')
	const [lon, setLon] = useState('')
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [errores, setErrores] = useState({})
	const [aviso, setAviso] = useState(null)
	const [guardando, setGuardando] = useState(false)
	const [deshacer, setDeshacer] = useState(null)
	const vigente = useRef('')

	// silencioso: se vuelve a leer sin quitar lo que se ve (un panel abierto sobre la cuenta no se pierde).
	const cargar = useCallback(async (cuenta, { mantenerAviso = false, silencioso = false } = {}) => {
		if (!cuenta) return
		const clave = `${contexto.idPlaza}|${contexto.idServicio}|${cuenta}`
		vigente.current = clave
		if (!silencioso) setEstado('cargando')
		if (!mantenerAviso) setAviso(null)
		try {
			const { data } = await posicionCuentaRequest(contexto, cuenta)
			if (vigente.current !== clave) return
			setDatos(data)
			setLat(data.posicion ? String(data.posicion.latitud) : '')
			setLon(data.posicion ? String(data.posicion.longitud) : '')
			setMotivo('')
			setComentario('')
			setErrores({})
			setEstado('listo')
		} catch (e) {
			if (vigente.current !== clave) return
			setDatos(null)
			setEstado(e?.response?.status === 404 ? 'no_existe' : 'error')
			setErrorCarga(mensajeDeError(e, 'No se pudo cargar la cuenta.'))
		}
	}, [contexto])

	useEffect(() => {
		setTexto(cuentaUrl)
		if (cuentaUrl) cargar(cuentaUrl)
		else { setDatos(null); setEstado('vacio') }
	}, [cuentaUrl, cargar])

	const buscar = (e) => {
		e?.preventDefault()
		const c = texto.trim()
		if (!c) return
		const p = new URLSearchParams(busqueda)
		p.set('cuenta', c)
		if (c === cuentaUrl) cargar(c)
		else setBusqueda(p, { replace: false })
	}

	const nuevo = (() => {
		if (revisarCoordenada(lat, -90, 90) || revisarCoordenada(lon, -180, 180)) return null
		return { lat: Number(String(lat).replace(',', '.')), lon: Number(String(lon).replace(',', '.')) }
	})()
	const actual = datos?.posicion ? { lat: datos.posicion.latitud, lon: datos.posicion.longitud } : null
	const cambia = nuevo && (!actual || nuevo.lat !== actual.lat || nuevo.lon !== actual.lon)
	const distancia = cambia && actual ? metrosEntre(actual, nuevo) : null
	const usandoSugerencia = Boolean(datos?.sugerencia && nuevo && nuevo.lat === datos.sugerencia.latitud && nuevo.lon === datos.sugerencia.longitud)

	const guardar = async () => {
		const e = {}
		const el = revisarCoordenada(lat, -90, 90)
		const eo = revisarCoordenada(lon, -180, 180)
		if (el) e.lat = el
		if (eo) e.lon = eo
		if (!motivo) e.motivo = 'Elige un motivo.'
		if (motivo === 'otro' && comentario.trim().length < 5) e.comentario = 'Con "Otro" escribe un comentario (al menos 5 caracteres).'
		setErrores(e)
		if (Object.keys(e).length) return
		setGuardando(true)
		setAviso(null)
		try {
			const cuerpo = {
				lat_vista: datos.posicion_vista.latitud,
				lon_vista: datos.posicion_vista.longitud,
				motivo,
				comentario: comentario.trim() || undefined,
				...(usandoSugerencia ? { usar_sugerencia: true } : { latitud: nuevo.lat, longitud: nuevo.lon }),
			}
			const { data } = await posicionCorregirRequest(contexto, datos.cuenta, cuerpo)
			setAviso(data.estado === 'sin_cambio'
				? { tipo: 'info', texto: 'La cuenta ya tenía esa posición; no se cambió nada.' }
				: { tipo: 'success', texto: `Posición guardada${data.metros !== null ? ` (se movió ${metrosTexto(data.metros)})` : ''}. La app la mostrará a los gestores la próxima vez que descarguen sus cuentas.` })
			await cargar(datos.cuenta, { mantenerAviso: true })
			onCambio?.()
		} catch (err) {
			setAviso({ tipo: 'error', texto: mensajeDeError(err, 'No se pudo guardar la posición.') })
			if (err?.response?.status === 409) cargar(datos.cuenta, { mantenerAviso: true })
		} finally {
			setGuardando(false)
		}
	}

	const formulario = !cuentaFija && (
		<Box component="form" data-ayuda="posiciones-buscar" onSubmit={buscar} sx={{ ...estiloTarjeta, p: RELLENO, display: 'flex', gap: 1.5, alignItems: 'flex-end', mb: 2, flexWrap: 'wrap' }}>
			<Campo id="buscar-cuenta" etiqueta="Cuenta" sx={{ width: 260 }}>
				<TextField id="buscar-cuenta" size="small" fullWidth value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej. 101-1-100800" inputProps={{ style: mono, maxLength: 50 }} />
			</Campo>
			{/* Revisión UX 2026-12: "Buscar" es la acción principal cuando hay texto; con la cuenta ya abierta lo es "Guardar posición" (S13-3) */}
			<Button type="submit" variant={texto.trim() && !(datos && texto.trim() === datos.cuenta) ? 'contained' : 'outlined'} startIcon={<SearchIcon />} disabled={!texto.trim()}>Buscar</Button>
		</Box>
	)

	if (estado === 'vacio') return <>{formulario}<EstadoPantalla icono={BuscarCuentaIcon} titulo="Busca una cuenta" descripcion="Escribe la cuenta para ver y corregir la posición de su predio." /></>
	if (estado === 'cargando' && !datos) return <>{formulario}<Skeleton variant="rectangular" height={360} sx={{ borderRadius: esquinas.tarjeta }} /></>
	if (estado === 'no_existe') return <>{formulario}<EstadoPantalla icono={BuscarCuentaIcon} titulo="No encontramos esa cuenta" descripcion={errorCarga} /></>
	if (estado === 'error') return <>{formulario}<EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar la cuenta" descripcion={errorCarga} accion={<Button variant="outlined" onClick={() => cargar(cuentaUrl)}>Reintentar</Button>} /></>

	const d = datos
	const hayDeshacer = puedeCorregir && d.historial.some((c) => c.id === d.id_cambio_deshacible)
	const est = ESTADOS_POSICION[d.estado] ?? ESTADOS_POSICION.con_posicion
	return (
		<>
			{formulario}
			<Box sx={{ ...estiloTarjeta, p: RELLENO, mb: 2 }}>
				<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}>
					<Typography component="h2" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, ...mono }}>{d.cuenta}</Typography>
					<ChipEstado tipo={est.tipo}>{est.texto}</ChipEstado>
					{!cuentaFija && <EnlaceFicha cuenta={d.cuenta} />}
					{!cuentaFija && contexto.idProceso && puede('operacion_fotos', 'read') && (
						<Button size="small" sx={{ height: 32 }} onClick={() => ponerPanel(true)}>Ver visitas y fotos</Button>
					)}
				</Box>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{d.domicilio || 'Sin domicilio en texto'}</Typography>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.5 }}>
					Posición actual: <Box component="span" sx={mono}>{coordenadas(d.posicion?.latitud, d.posicion?.longitud)}</Box>
					{d.cuentas_en_el_punto >= 5 && ` · la comparten ${d.cuentas_en_el_punto} cuentas`}
					{d.metros_al_centro !== null && ` · a ${metrosTexto(d.metros_al_centro)} del centro de la plaza`}
				</Typography>

				<Box sx={{ display: 'grid', gridTemplateColumns: cuentaFija ? 'minmax(0, 1fr)' : { xs: '1fr', md: 'minmax(0, 1.4fr) minmax(0, 1fr)' }, gap: 3, mt: 2.5 }}>
					<Box>
						<MapaPunto
							domicilio={actual}
							sugerencia={d.sugerencia ? { lat: d.sugerencia.latitud, lon: d.sugerencia.longitud } : null}
							nuevo={cambia ? nuevo : null}
							alHacerClic={puedeCorregir ? (p) => { setLat(String(Math.round(p.lat * 1e6) / 1e6)); setLon(String(Math.round(p.lon * 1e6) / 1e6)) } : undefined}
							alto={340}
							etiquetaMapa="Mapa de la posición del predio"
						/>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
							D = posición actual (la que ve la app) · S = posición sugerida · N = nueva.{puedeCorregir ? ' Haz clic en el mapa o arrastra N para marcar la nueva.' : ''}
							{d.sugerencia?.texto_origen && <Box component="span" sx={{ display: 'block', color: colores.texto2 }}>S: {d.sugerencia.texto_origen}</Box>}
						</Typography>
					</Box>
					<Box>
						{d.sugerencia ? (
							<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, p: 2, mb: 2 }}>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto3, fontWeight: 500 }}>Posición sugerida</Typography>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, mt: 0.5 }}>
									<Box component="span" sx={mono}>{coordenadas(d.sugerencia.latitud, d.sugerencia.longitud)}</Box>
								</Typography>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
									{d.sugerencia.verificada ? 'Confiable' : 'De una visita: revisa el mapa antes de usarla'}
									{d.sugerencia.metros !== null && ` · a ${metrosTexto(d.sugerencia.metros)} de la actual`}
								</Typography>
								{d.sugerencia.texto_origen && <Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, mt: 0.5 }}>{d.sugerencia.texto_origen}</Typography>}
								{d.sugerencia.detalle_origen && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{d.sugerencia.detalle_origen}</Typography>}
								<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>Dónde estaba el gestor cuando encontró el predio, en una visita completa con foto de fachada.</Typography>
								{puedeCorregir && (
									<Button size="small" sx={{ mt: 1, height: 32, ml: -2 }} onClick={() => { setLat(String(d.sugerencia.latitud)); setLon(String(d.sugerencia.longitud)); if (!motivo) setMotivo('visitas_coinciden') }}>
										Usar sugerencia
									</Button>
								)}
							</Box>
						) : (
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mb: 2 }}>Esta cuenta no tiene posición sugerida: ninguna visita completa encontró el predio.</Typography>
						)}
						{puedeCorregir ? (
							<>
								<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
									<Campo id="pos-lat" etiqueta="Latitud" error={errores.lat} obligatorio>
										<TextField id="pos-lat" size="small" fullWidth value={lat} onChange={(e) => setLat(e.target.value)} inputProps={{ style: mono, inputMode: 'decimal' }} error={Boolean(errores.lat)} />
									</Campo>
									<Campo id="pos-lon" etiqueta="Longitud" error={errores.lon} obligatorio>
										<TextField id="pos-lon" size="small" fullWidth value={lon} onChange={(e) => setLon(e.target.value)} inputProps={{ style: mono, inputMode: 'decimal' }} error={Boolean(errores.lon)} />
									</Campo>
								</Box>
								<Campo id="pos-motivo" etiqueta="Motivo" error={errores.motivo} obligatorio sx={{ mt: 1.5 }}>
									<TextField id="pos-motivo" select size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} error={Boolean(errores.motivo)} SelectProps={{ displayEmpty: true }}>
										<MenuItem value="" disabled>Elige el motivo</MenuItem>
										{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
									</TextField>
								</Campo>
								<Campo id="pos-comentario" etiqueta={motivo === 'otro' ? 'Comentario' : 'Comentario (opcional)'} error={errores.comentario} obligatorio={motivo === 'otro'} sx={{ mt: 1.5 }}>
									<TextField id="pos-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} error={Boolean(errores.comentario)} />
								</Campo>
								{distancia !== null && distancia > AVISO_METROS && (
									<Alert severity="warning" sx={{ mt: 1.5 }}>La nueva posición está a {metrosTexto(distancia)} de la actual. Revisa que sea el predio correcto.</Alert>
								)}
								{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mt: 1.5 }}>{aviso.texto}</Alert>}
								<Box sx={{ display: 'flex', gap: 1.5, mt: 2, flexWrap: 'wrap' }}>
									<Button variant="contained" onClick={guardar} disabled={guardando || !cambia}>{guardando ? 'Guardando…' : 'Guardar posición'}</Button>
									{cambia && (
										<Button variant="outlined" onClick={() => { setLat(actual ? String(actual.lat) : ''); setLon(actual ? String(actual.lon) : '') }} disabled={guardando}>Descartar</Button>
									)}
								</Box>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>Se aplica al guardar y se puede deshacer. Solo cambia la latitud y la longitud de la cuenta.</Typography>
							</>
						) : (
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Para corregir posiciones pide el permiso “Operación › Posiciones de predios: corregir”.</Typography>
						)}
					</Box>
				</Box>
			</Box>

			<Tarjeta id="titulo-historial" titulo="Historial de la cuenta">
			{d.historial.length === 0 ? (
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>Sin cambios desde esta pantalla.</Typography>
			) : (
				<TableContainer sx={tablaAlFinal}>
					<Table size="small" aria-label="Historial de la cuenta" sx={compacta}>
						<TableHead>
							<TableRow>
								<TableCell sx={fijaIzquierdaEncabezado}>Cuándo</TableCell>
								<TableCell>Quién</TableCell>
								<TableCell>Origen</TableCell>
								<TableCell>Antes → después</TableCell>
								<TableCell align="right">Metros</TableCell>
								<TableCell>Motivo</TableCell>
								<TableCell>Comentario</TableCell>
								<TableCell sx={hayDeshacer ? fijaDerechaEncabezado : undefined} />
							</TableRow>
						</TableHead>
						<TableBody>
							{d.historial.map((c) => (
								<TableRow key={c.id} sx={filaSolida}>
									<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"', ...fijaIzquierda }}>{cuando(c.aplicado_en)}</TableCell>
									<TableCell>{c.usuario}</TableCell>
									<TableCell>{c.origen_texto}{c.id_lote ? ` · carga ${c.id_lote}` : ''}{c.deshecho ? ' (deshecho)' : ''}</TableCell>
									<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{coordenadas(c.latitud_antes, c.longitud_antes)} → {coordenadas(c.latitud_despues, c.longitud_despues)}</TableCell>
									<TableCell align="right" sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{metrosTexto(c.metros)}</TableCell>
									<TableCell>{c.motivo_texto}</TableCell>
									<TableCell sx={{ maxWidth: 260 }}>{c.comentario ?? ''}</TableCell>
									<TableCell align="right" sx={hayDeshacer ? fijaDerecha : undefined}>
										{puedeCorregir && c.id === d.id_cambio_deshacible && (
											<Button size="small" sx={{ height: 32 }} onClick={() => setDeshacer(c)}>Deshacer</Button>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			)}
			</Tarjeta>
			<DialogoDeshacerPosicion
				cambio={deshacer}
				contexto={contexto}
				onCerrar={() => setDeshacer(null)}
				onHecho={async () => { setDeshacer(null); setAviso({ tipo: 'success', texto: 'Cambio deshecho: la posición volvió a la anterior.' }); await cargar(d.cuenta, { mantenerAviso: true }); onCambio?.() }}
			/>
			{panelFotos && (
				<PanelFotos cuenta={d.cuenta} idPlaza={contexto.idPlaza} idServicio={contexto.idServicio} idProceso={contexto.idProceso} onCerrar={() => ponerPanel(false)}
					onCambio={() => cargar(cuentaUrl, { mantenerAviso: true, silencioso: true })} />
			)}
		</>
	)
}
BuscarCuenta.propTypes = { contexto: PropTypes.object.isRequired, motivos: PropTypes.array.isRequired, puedeCorregir: PropTypes.bool, onCambio: PropTypes.func, cuentaFija: PropTypes.string }

export default BuscarCuenta

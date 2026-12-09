// S05-H5.5 Operación › Descargar gestiones (/operacion/descargas). Plan: docs/sprints/S05-H5.5-operacion-unificada-plan.md (c).
// Todas las gestiones del periodo y del proceso elegido arriba, con cada campo del formulario como columna, el estado de
// la visita y si sus fotos ya están sincronizadas. Se preparan en segundo plano (Excel o CSV) y se bajan cuando están
// listas; cada persona ve solo las suyas. Permiso operacion.export.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, FormControlLabel, LinearProgress, Radio, RadioGroup, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores } from '../../tema/seroTheme'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionArchivoDescargaRequest, operacionDescargasRequest, operacionPedirDescargaRequest } from '../../api/operacion'
import { Campo, ChipEstado, EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import { numero } from './componentes/utilidades'

const CADA_MS = 5000
const dos = (n) => String(n).padStart(2, '0')
const fechaLocal = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
const fechaHora = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)} ${f.slice(11, 16)}` : '')
const tamano = (b) => (b === null || b === undefined ? '—' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

const periodos = () => {
	const hoy = new Date()
	const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
	const inicioAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
	const finAnterior = new Date(hoy.getFullYear(), hoy.getMonth(), 0)
	const hace7 = new Date(hoy)
	hace7.setDate(hoy.getDate() - 6)
	return [
		{ clave: 'mes', texto: 'Este mes', desde: fechaLocal(inicioMes), hasta: fechaLocal(hoy) },
		{ clave: 'anterior', texto: 'Mes anterior', desde: fechaLocal(inicioAnterior), hasta: fechaLocal(finAnterior) },
		{ clave: 'semana', texto: 'Últimos 7 días', desde: fechaLocal(hace7), hasta: fechaLocal(hoy) },
	]
}

const ESTADOS = {
	en_cola: { tipo: 'info', texto: 'En espera' },
	preparando: { tipo: 'info', texto: 'Preparando' },
	lista: { tipo: 'exito', texto: 'Lista' },
	fallo: { tipo: 'error', texto: 'No se pudo preparar' },
	vencida: { tipo: 'neutro', texto: 'Vencida' },
}

const Descargas = () => {
	const navigate = useNavigate()
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	// S05-H5.14-d: el padrón con coordenadas (plantilla de posiciones) también con predio_posicion.export; gestiones, solo operacion.export.
	const puedeGestiones = puede('operacion', 'export')
	const puedeExportar = puedeGestiones || puede('predio_posicion', 'export')
	const atajos = useMemo(periodos, [])
	const [desde, setDesde] = useState(atajos[0].desde)
	const [hasta, setHasta] = useState(atajos[0].hasta)
	const [formato, setFormato] = useState('xlsx')
	const [formatoPadron, setFormatoPadron] = useState('xlsx') // S05-H5.12-d
	const [enviandoPadron, setEnviandoPadron] = useState(false)
	const [errores, setErrores] = useState({})
	const [enviando, setEnviando] = useState(false)
	const [aviso, setAviso] = useState(null) // { tipo, texto }
	const [lista, setLista] = useState(null)
	const [espacio, setEspacio] = useState(null) // S05-H5.7: espacio de la carpeta de descargas del servidor
	const [errorLista, setErrorLista] = useState('')
	const [bajando, setBajando] = useState(null)

	const cargar = useCallback(async () => {
		try {
			const { data } = await operacionDescargasRequest()
			setLista(data.descargas)
			setEspacio(data.espacio ?? null)
			setErrorLista('')
		} catch (e) {
			setErrorLista(mensajeDeError(e, 'No se pudieron cargar tus descargas.'))
		}
	}, [])

	useEffect(() => {
		if (!cargandoPermisos && puedeExportar) cargar()
	}, [cargandoPermisos, puedeExportar, cargar])

	// Mientras haya una en preparación, se revisa cada 5 s (sin WebSocket).
	const hayEnCurso = (lista ?? []).some((d) => d.estado === 'en_cola' || d.estado === 'preparando')
	useEffect(() => {
		if (!hayEnCurso) return undefined
		const t = setInterval(() => document.visibilityState === 'visible' && cargar(), CADA_MS)
		return () => clearInterval(t)
	}, [hayEnCurso, cargar])

	const pedir = async () => {
		const nuevos = {}
		if (!desde) nuevos.desde = 'Elige la fecha inicial.'
		if (!hasta) nuevos.hasta = 'Elige la fecha final.'
		if (desde && hasta && hasta < desde) nuevos.hasta = 'Debe ser igual o posterior a la inicial.'
		setErrores(nuevos)
		if (Object.keys(nuevos).length) return
		setEnviando(true)
		setAviso(null)
		try {
			await operacionPedirDescargaRequest(contexto, { desde, hasta, formato })
			setAviso({ tipo: 'success', texto: 'Se está preparando. Aparece abajo y puedes seguir trabajando; te avisa aquí cuando esté lista.' })
			cargar()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo pedir la descarga.') })
		} finally {
			setEnviando(false)
		}
	}

	// S05-H5.12-d: padrón con coordenadas (sin periodo; la fecha de corte es hoy).
	const pedirPadron = async () => {
		setEnviandoPadron(true)
		setAviso(null)
		try {
			await operacionPedirDescargaRequest(contexto, { tipo: 'padron', formato: formatoPadron })
			setAviso({ tipo: 'success', texto: 'Se está preparando el padrón. Aparece abajo y puedes seguir trabajando; te avisa aquí cuando esté listo.' })
			cargar()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo pedir la descarga.') })
		} finally {
			setEnviandoPadron(false)
		}
	}

	const bajar = async (d) => {
		setBajando(d.id)
		try {
			const { data } = await operacionArchivoDescargaRequest(d.id)
			const url = URL.createObjectURL(data)
			const a = document.createElement('a')
			a.href = url
			a.download = d.tipo === 'padron' ? `padron-con-coordenadas-${d.desde}.${d.formato}` : `gestiones-${d.desde}-a-${d.hasta}.${d.formato}`
			a.click()
			URL.revokeObjectURL(url)
			cargar()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo bajar el archivo.') })
			cargar()
		} finally {
			setBajando(null)
		}
	}

	let contenido
	if (cargandoPermisos) contenido = <Skeleton variant="rectangular" height={240} sx={{ borderRadius: '4px' }} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeExportar) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para descargar" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: exportar” o “Posiciones de predios: exportar”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else {
		const enCurso = hayEnCurso
		contenido = (
			<>
				{puedeGestiones && (
				<Box component="section" aria-labelledby="titulo-pedir" sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', p: 3, mb: 5 }}>
					<Typography id="titulo-pedir" sx={{ fontSize: 16, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>
						Gestiones de {proceso.nombre_proceso} · {servicio.nombre_servicio} · {plaza.nombre_plaza}
					</Typography>
					<Typography sx={{ fontSize: 13, color: colores.texto2, mb: 2.5, maxWidth: 760 }}>
						Una fila por gestión, con cada campo del formulario como columna, el gestor, la tarea, el estatus del predio, si la visita está completa y si sus fotos ya están sincronizadas o siguen por sincronizar. De las fotos va el nombre del archivo y su tipo (no los enlaces).
					</Typography>
					<Box role="group" aria-label="Periodos rápidos" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
						{atajos.map((p) => {
							const activo = p.desde === desde && p.hasta === hasta
							return (
								<ButtonBase
									key={p.clave}
									onClick={() => { setDesde(p.desde); setHasta(p.hasta) }}
									aria-pressed={activo}
									sx={{ height: 28, px: 1.25, borderRadius: 9999, fontSize: 13, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.blanco, color: activo ? colores.tinta : colores.texto2 }}
								>
									{p.texto}
								</ButtonBase>
							)
						})}
					</Box>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px 180px minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
						<Campo id="descarga-desde" etiqueta="Desde" error={errores.desde} obligatorio>
							<TextField id="descarga-desde" type="date" size="small" fullWidth value={desde} onChange={(e) => setDesde(e.target.value)} />
						</Campo>
						<Campo id="descarga-hasta" etiqueta="Hasta" error={errores.hasta} obligatorio>
							<TextField id="descarga-hasta" type="date" size="small" fullWidth value={hasta} onChange={(e) => setHasta(e.target.value)} />
						</Campo>
						<Campo id="descarga-formato" etiqueta="Formato" ayuda="CSV para periodos grandes: se abre en Excel y pesa menos de preparar.">
							<RadioGroup row id="descarga-formato" value={formato} onChange={(e) => setFormato(e.target.value)}>
								<FormControlLabel value="xlsx" control={<Radio size="small" />} label="Excel (.xlsx)" />
								<FormControlLabel value="csv" control={<Radio size="small" />} label="CSV" />
							</RadioGroup>
						</Campo>
					</Box>
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2, flexWrap: 'wrap' }}>
						<Button variant="contained" onClick={pedir} disabled={enviando || enCurso}>
							{enviando ? 'Pidiendo…' : 'Preparar descarga'}
						</Button>
						<Typography sx={{ fontSize: 13, color: colores.texto3 }}>
							{enCurso ? 'Tienes una descarga en preparación; espera a que termine para pedir otra.' : 'Hasta 366 días. Se prepara en segundo plano: puedes seguir trabajando.'}
						</Typography>
					</Box>
					{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mt: 2 }}>{aviso.texto}</Alert>}
					{espacio && espacio.estado !== 'ok' && (
						<Alert severity={espacio.estado === 'lleno' ? 'error' : 'warning'} sx={{ mt: 2 }}>
							{espacio.estado === 'lleno'
								? `El servidor no tiene espacio para preparar más descargas ahora (${espacio.usado_mb} de ${espacio.limite_mb} MB en uso). Intenta más tarde: los archivos se borran solos a las ${espacio.horas_conservar} h.`
								: `El espacio para descargas está casi lleno (${espacio.pct} %: ${espacio.usado_mb} de ${espacio.limite_mb} MB). Si una descarga grande no cabe, pide un periodo más corto.`}
						</Alert>
					)}
				</Box>
				)}

				<Box component="section" aria-labelledby="titulo-padron" sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', p: 3, mb: 5 }}>
					<Typography id="titulo-padron" sx={{ fontSize: 16, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>
						Padrón con coordenadas · {servicio.nombre_servicio} · {plaza.nombre_plaza}
					</Typography>
					<Typography sx={{ fontSize: 13, color: colores.texto2, mb: 2.5, maxWidth: 760 }}>
						Una fila por cuenta del padrón con su posición oficial (la de domicilio_contribuyente, la que ve la app) y, de ayuda, la sugerencia de visitas con sus metros. Sirve tal cual como plantilla de la carga masiva de Posiciones de predios: edita latitud, longitud, motivo y comentario.
					</Typography>
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', flexWrap: 'wrap' }}>
						<Campo id="descarga-padron-formato" etiqueta="Formato">
							<RadioGroup row id="descarga-padron-formato" value={formatoPadron} onChange={(e) => setFormatoPadron(e.target.value)}>
								<FormControlLabel value="xlsx" control={<Radio size="small" />} label="Excel (.xlsx)" />
								<FormControlLabel value="csv" control={<Radio size="small" />} label="CSV" />
							</RadioGroup>
						</Campo>
						<Button variant="outlined" onClick={pedirPadron} disabled={enviandoPadron || enCurso} sx={{ mb: 0.5 }}>
							{enviandoPadron ? 'Pidiendo…' : 'Preparar padrón'}
						</Button>
					</Box>
				</Box>

				<Typography variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>Tus descargas</Typography>
				{errorLista && <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>} sx={{ mb: 2 }}>{errorLista}</Alert>}
				{!lista && !errorLista && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height={40} />)}
				{lista && lista.length === 0 && (
					<EstadoPantalla icono={FileDownloadOutlinedIcon} titulo="Todavía no has pedido descargas" descripcion="Elige el periodo y el formato arriba." />
				)}
				{lista && lista.length > 0 && (
					<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px' }}>
						<Table size="small" aria-label="Tus descargas">
							<TableHead>
								<TableRow>
									<TableCell>Pedida</TableCell>
									<TableCell>Proceso</TableCell>
									<TableCell>Periodo</TableCell>
									<TableCell>Formato</TableCell>
									<TableCell>Estado</TableCell>
									<TableCell align="right">Filas</TableCell>
									<TableCell align="right">Tamaño</TableCell>
									<TableCell />
								</TableRow>
							</TableHead>
							<TableBody>
								{lista.map((d) => {
									const e = ESTADOS[d.estado] ?? ESTADOS.fallo
									return (
										<TableRow key={d.id}>
											<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fechaHora(d.creada_en)}</TableCell>
											<TableCell>
												{d.tipo === 'padron' ? 'Padrón con coordenadas' : d.proceso ?? d.id_proceso}
												<Box component="span" sx={{ display: 'block', fontSize: 12, color: colores.texto3 }}>{d.plaza} · {d.servicio}</Box>
											</TableCell>
											<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{d.tipo === 'padron' ? `Corte al ${fechaCorta(d.desde)}` : `${fechaCorta(d.desde)} – ${fechaCorta(d.hasta)}`}</TableCell>
											<TableCell>{d.formato === 'csv' ? 'CSV' : 'Excel'}</TableCell>
											<TableCell sx={{ minWidth: 160 }}>
												<ChipEstado tipo={e.tipo}>{e.texto}{d.estado === 'preparando' ? ` · ${d.avance_pct}%` : ''}</ChipEstado>
												{d.estado === 'preparando' && <LinearProgress variant="determinate" value={d.avance_pct} sx={{ mt: 0.75, height: 4, borderRadius: 2, bgcolor: colores.seleccion, '& .MuiLinearProgress-bar': { bgcolor: colores.marino } }} aria-label="Avance" />}
												{d.estado === 'fallo' && d.error && <Box sx={{ fontSize: 12, color: '#B42318', mt: 0.5 }}>{d.error}</Box>}
											</TableCell>
											<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{d.filas === null ? '—' : numero(d.filas)}</TableCell>
											<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>{tamano(d.tamano_bytes)}</TableCell>
											<TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
												{d.estado === 'lista' && (
													<>
														<Button variant="outlined" size="small" startIcon={<FileDownloadOutlinedIcon />} onClick={() => bajar(d)} disabled={bajando === d.id} sx={{ height: 32 }}>
															{bajando === d.id ? 'Bajando…' : 'Descargar'}
														</Button>
														<Box sx={{ fontSize: 12, color: colores.texto3, mt: 0.5 }}>Disponible hasta el {fechaCorta(d.vence)} a las {d.vence.slice(11, 16)}</Box>
													</>
												)}
											</TableCell>
										</TableRow>
									)
								})}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Descargar gestiones"
					descripcion="Todas las gestiones de un periodo, con cada campo del formulario y el estado de sus fotos, o el padrón con la ubicación de cada predio."
					acciones={<Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/operacion')}>Hoy en campo</Button>}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default Descargas

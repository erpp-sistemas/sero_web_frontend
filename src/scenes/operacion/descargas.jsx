// S05-H5.5 Operación › Descargar gestiones (/operacion/descargas). Plan: docs/sprints/S05-H5.5-operacion-unificada-plan.md (c).
// Todas las gestiones del periodo y del proceso elegido arriba, con cada campo del formulario como columna, el estado de
// la visita y si sus fotos ya están sincronizadas. Se preparan en segundo plano (Excel o CSV) y se bajan cuando están
// listas; cada persona ve solo las suyas. Permiso operacion.export.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, FormControlLabel, LinearProgress, Radio, RadioGroup, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import useAnterior from '../../hooks/useAnterior'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, letra } from '../../tema/nombres'
import { Pill, Tarjeta } from '../../components/piezas'
import { RELLENO, compacta, estiloTarjeta, fijaDerecha, fijaDerechaEncabezado, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { conDias, diasDeTexto } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionArchivoDescargaRequest, operacionCatalogoDescargaRequest, operacionDescargasRequest, operacionPedirDescargaRequest } from '../../api/operacion'
import SelectorCampos, { EsqueletoSelector } from './componentes/SelectorCampos'
import { Campo, ChipEstado, EncabezadoPagina, EsqueletoCampos, EstadoPantalla } from '../usuarios/componentes/comunes'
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
	// S08: ?desde= y ?hasta= llegan puestos desde el tablero de Gerente; ?dias= solo se lleva de regreso a Hoy en campo.
	const [busqueda] = useSearchParams()
	// Si arriba ya dice "‹ Volver a…" hacia ahí, no se repite el botón.
	const vieneDeHoy = useAnterior().anterior?.pathname === '/operacion'
	const fechaUrl = (k) => (/^20\d{2}-\d{2}-\d{2}$/.test(busqueda.get(k) ?? '') ? busqueda.get(k) : null)
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	// S05-H5.14 (ajustes 2026-12-10): el padrón con coordenadas ya no se ofrece aquí; la plantilla está en Posiciones de
	// predios › Carga masiva. La lista sigue mostrando (y dejando bajar) los padrones que ya se habían pedido.
	const puedeExportar = puede('operacion', 'export')
	const atajos = useMemo(periodos, [])
	const [desde, setDesde] = useState(() => fechaUrl('desde') ?? atajos[0].desde)
	const [hasta, setHasta] = useState(() => fechaUrl('hasta') ?? atajos[0].hasta)
	const [formato, setFormato] = useState('xlsx')
	const [errores, setErrores] = useState({})
	const [enviando, setEnviando] = useState(false)
	const [aviso, setAviso] = useState(null) // { tipo, texto }
	const [lista, setLista] = useState(null)
	const [espacio, setEspacio] = useState(null) // S05-H5.7: espacio de la carpeta de descargas del servidor
	const [errorLista, setErrorLista] = useState('')
	const [bajando, setBajando] = useState(null)
	// S05-H5.15: catálogo de columnas y la selección (la última de esta persona en esta plaza y servicio, o el básico).
	const [catalogo, setCatalogo] = useState(null)
	const [errorCatalogo, setErrorCatalogo] = useState('')
	const [campos, setCampos] = useState([])
	const cargarCatalogo = useCallback(async (inicial = false) => {
		if (!contexto) return
		try {
			const { data } = await operacionCatalogoDescargaRequest(contexto)
			setCatalogo(data)
			setErrorCatalogo('')
			if (inicial) setCampos(data.ultima ?? data.basico)
		} catch (e) {
			setErrorCatalogo(mensajeDeError(e, 'No se pudieron cargar las columnas.'))
		}
	}, [contexto])
	useEffect(() => {
		if (!cargandoPermisos && puedeExportar) cargarCatalogo(true)
	}, [cargandoPermisos, puedeExportar, cargarCatalogo])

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
		if (catalogo && !campos.length) nuevos.campos = 'Elige al menos una columna.'
		setErrores(nuevos)
		if (Object.keys(nuevos).length) return
		setEnviando(true)
		setAviso(null)
		try {
			await operacionPedirDescargaRequest(contexto, { desde, hasta, formato, ...(catalogo ? { campos } : {}) })
			setAviso({ tipo: 'success', texto: 'Se está preparando. Aparece abajo y puedes seguir trabajando; te avisa aquí cuando esté lista.' })
			cargar()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo pedir la descarga.') })
		} finally {
			setEnviando(false)
		}
	}

	const bajar = async (d) => {
		setBajando(d.id)
		try {
			const { data } = await operacionArchivoDescargaRequest(d.id)
			const url = URL.createObjectURL(data)
			const a = document.createElement('a')
			a.href = url
			a.download = d.tipo === 'asignar' ? `cuentas-para-asignar-${d.desde}.xlsx` : d.tipo === 'padron' ? `padron-con-coordenadas-${d.desde}.${d.formato}` : `gestiones-${d.desde}-a-${d.hasta}.${d.formato}`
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
	if (cargandoPermisos) contenido = <EsqueletoCampos campos={4} columnas={2} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeExportar) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para descargar" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: exportar”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else {
		const enCurso = hayEnCurso
		contenido = (
			<>
				<Box component="section" aria-labelledby="titulo-pedir" sx={{ ...estiloTarjeta, p: RELLENO, mb: 2 }}>
					<Typography id="titulo-pedir" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 0.5 }}>
						Gestiones de {proceso.nombre_proceso} · {servicio.nombre_servicio} · {plaza.nombre_plaza}
					</Typography>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2.5, maxWidth: 760 }}>
						Una fila por gestión con las columnas que elijas abajo: de la gestión y su formulario, de la cuenta y el contribuyente, del domicilio y la posición del predio, del servicio, del adeudo (con permiso) y de la asignación. Empieza con lo básico o con una plantilla.
					</Typography>
					<Box role="group" aria-label="Periodos rápidos" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
						{atajos.map((p) => {
							const activo = p.desde === desde && p.hasta === hasta
							return <Pill key={p.clave} activo={activo} texto={p.texto} onClick={() => { setDesde(p.desde); setHasta(p.hasta) }} />
						})}
					</Box>
					<Box data-ayuda="descargas-periodo" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px 180px minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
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
					{errorCatalogo && <Alert severity="error" sx={{ mt: 2 }} action={<Button onClick={() => cargarCatalogo(true)}>Reintentar</Button>}>{errorCatalogo}</Alert>}
					{!catalogo && !errorCatalogo && <EsqueletoSelector />}
					{catalogo && <Box data-ayuda="descargas-columnas"><SelectorCampos contexto={contexto} catalogo={catalogo} valor={campos} onChange={setCampos} onRecargarCatalogo={() => cargarCatalogo(false)} /></Box>}
					{errores.campos && <Typography sx={{ fontSize: letra.nota, color: colores.error, mt: 1 }}>{errores.campos}</Typography>}
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mt: 2, flexWrap: 'wrap' }}>
						<Button variant="contained" onClick={pedir} disabled={enviando || enCurso || !catalogo}>
							{enviando ? 'Pidiendo…' : 'Preparar descarga'}
						</Button>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>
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

				<Tarjeta id="titulo-tus-descargas" data-ayuda="descargas-lista" titulo="Tus descargas">
				{errorLista && <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>} sx={{ mb: 2 }}>{errorLista}</Alert>}
				{!lista && !errorLista && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height={40} />)}
				{lista && lista.length === 0 && (
					<Typography sx={{ color: colores.texto2 }}>Todavía no has pedido descargas. Elige el periodo y el formato arriba.</Typography>
				)}
				{lista && lista.length > 0 && (
					<TableContainer sx={tablaAlFinal}>
						<Table size="small" aria-label="Tus descargas" sx={compacta}>
							<TableHead>
								<TableRow>
									<TableCell sx={fijaIzquierdaEncabezado}>Pedida</TableCell>
									<TableCell>Proceso</TableCell>
									<TableCell>Periodo</TableCell>
									<TableCell>Formato</TableCell>
									<TableCell>Estado</TableCell>
									<TableCell align="right">Filas</TableCell>
									<TableCell align="right">Tamaño</TableCell>
									<TableCell sx={fijaDerechaEncabezado} />
								</TableRow>
							</TableHead>
							<TableBody>
								{lista.map((d) => {
									const e = ESTADOS[d.estado] ?? ESTADOS.fallo
									return (
										<TableRow key={d.id} sx={filaSolida}>
											<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"', ...fijaIzquierda }}>{fechaHora(d.creada_en)}</TableCell>
											<TableCell>
												{d.tipo === 'asignar' ? 'Cuentas para asignar (Tablero de Gerente)' : d.tipo === 'padron' ? 'Padrón con coordenadas' : d.proceso ?? d.id_proceso}{d.columnas ? ` · ${d.columnas} columnas` : ''}
												<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{d.plaza} · {d.servicio}</Box>
											</TableCell>
											<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{d.tipo !== 'gestiones' ? `Corte al ${fechaCorta(d.desde)}` : `${fechaCorta(d.desde)} – ${fechaCorta(d.hasta)}`}</TableCell>
											<TableCell>{d.formato === 'csv' ? 'CSV' : 'Excel'}</TableCell>
											<TableCell sx={{ minWidth: 160 }}>
												<ChipEstado tipo={e.tipo}>{e.texto}{d.estado === 'preparando' ? ` · ${d.avance_pct}%` : ''}</ChipEstado>
												{d.estado === 'preparando' && <LinearProgress variant="determinate" value={d.avance_pct} sx={{ mt: 0.75, height: 4, borderRadius: esquinas.avance, bgcolor: colores.seleccion, '& .MuiLinearProgress-bar': { bgcolor: colores.marino } }} aria-label="Avance" />}
												{d.estado === 'fallo' && d.error && <Box sx={{ fontSize: letra.nota, color: colores.error, mt: 0.5 }}>{d.error}</Box>}
											</TableCell>
											<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{d.filas === null ? '—' : numero(d.filas)}</TableCell>
											<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>{tamano(d.tamano_bytes)}</TableCell>
											<TableCell align="right" sx={{ whiteSpace: 'nowrap', ...fijaDerecha }}>
												{d.estado === 'lista' && (
													<>
														<Button size="small" startIcon={<FileDownloadOutlinedIcon />} onClick={() => bajar(d)} disabled={bajando === d.id} sx={{ height: 32 }}>
															{bajando === d.id ? 'Bajando…' : 'Descargar'}
														</Button>
														<Box sx={{ fontSize: letra.nota, color: colores.texto3, whiteSpace: 'normal', maxWidth: 150, ml: 'auto' }}>Disponible hasta el {fechaCorta(d.vence)} a las {d.vence.slice(11, 16)}</Box>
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
				</Tarjeta>
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Descargar gestiones"
					descripcion="Todas las gestiones de un periodo, con cada campo del formulario y el estado de sus fotos."
					acciones={vieneDeHoy ? null : <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(conDias('/operacion', diasDeTexto(busqueda.get('dias'))), { state: { desdeMenu: true } })}>Hoy en campo</Button>}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default Descargas

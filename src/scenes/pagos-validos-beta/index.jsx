// S06 Pagos válidos (beta) (/pagos-validos-beta). Plan: docs/sprints/S06-pagos-validos-beta-plan.md (parte c).
// Módulo nuevo en paralelo: Reportes › Pagos válidos (el actual) no se toca (regla 12). Mismo cálculo que el actual,
// comparado campo por campo; aquí se ve como lista de trabajo: focos con contador y monto, válidos incompletos con lo que
// les falta y "Descargar Excel para Fichas" con el formato de siempre. Plaza y servicio del selector de arriba.
import { useEffect, useMemo, useState } from 'react'
import { Link as LinkRouter } from 'react-router-dom'
import {
	Alert, Box, Button, ButtonBase, Checkbox, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link,
	Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography,
} from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import TemaSero from '../../tema/TemaSero'
import { colores } from '../../tema/seroTheme'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { pagosBetaExcelRequest, pagosBetaTableroRequest } from '../../api/pagosValidosBeta'
import { ChipEstado, EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'

const numero = (n) => new Intl.NumberFormat('es-MX').format(n ?? 0)
const pesos = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n ?? 0)
const pesosCortos = (n) => (n >= 1e6 ? `$${(n / 1e6).toLocaleString('es-MX', { maximumFractionDigits: 2 })} M` : n >= 1e4 ? `$${Math.round(n / 1e3).toLocaleString('es-MX')} k` : pesos(n))
const tnum = { fontFeatureSettings: '"tnum"' }
// Hoy en México (regla 11): nunca toISOString().
const hoyMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const fechaHora = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)} ${t.slice(11, 16)}` : '—')
const fechaCorta = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}` : '')
const DIAS = [60, 90, 120]
const POR_PAGINA = 50
const FALTA_TEXTO = { fachada: 'Falta fachada', evidencia: 'Falta evidencia', ubicacion: 'Falta ubicación' }
const ESTADO_FOCO = {
	listos: ['exito', 'Lista para ficha'],
	incompletos: ['advertencia', 'Incompleta'],
	fuera_de_rango: ['neutro', 'Fuera de rango'],
	posterior: ['neutro', 'Gestión posterior'],
	sin_gestion: ['neutro', 'Nunca gestionado'],
	no_cartera: ['error', 'No existe en cartera'],
	periodo_no_valido: ['neutro', 'Periodo no válido'],
}

// El nombre se arma aquí (el navegador no deja leer Content-Disposition entre dominios): el mismo que pone el servidor.
const descargarBlob = (data, nombre) => {
	const url = URL.createObjectURL(data)
	const a = document.createElement('a')
	a.href = url
	a.download = nombre
	a.click()
	URL.revokeObjectURL(url)
}
// Un error de una petición blob trae el JSON del mensaje dentro del blob.
const mensajeDeBlob = async (e, porDefecto) => {
	try {
		const texto = await e?.response?.data?.text?.()
		if (texto) return JSON.parse(texto).message ?? porDefecto
	} catch {
		// sin mensaje legible
	}
	return mensajeDeError(e, porDefecto)
}

const PagosValidosBeta = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const procesosServicio = useMemo(() => servicio?.procesos ?? [], [servicio])
	const puedeVer = puede('pagos_validos_beta', 'read')
	const puedeExportar = puede('pagos_validos_beta', 'export')

	const hoy = hoyMexico()
	const [desde, setDesde] = useState(`${hoy.slice(0, 8)}01`)
	const [hasta, setHasta] = useState(hoy)
	const [dias, setDias] = useState(60)
	const [otroDias, setOtroDias] = useState('')
	const [procesos, setProcesos] = useState([])
	const [datos, setDatos] = useState(null)
	const [cargando, setCargando] = useState(false)
	const [error, setError] = useState(null)
	const [foco, setFoco] = useState('incompletos')
	const [falta, setFalta] = useState('')
	const [buscar, setBuscar] = useState('')
	const [pagina, setPagina] = useState(0)
	const [ayuda, setAyuda] = useState(false)
	const [descarga, setDescarga] = useState(null) // { estado, texto }
	const [confirmarExcel, setConfirmarExcel] = useState(false)

	// Al cambiar de servicio: todos sus procesos marcados y sin resultados viejos.
	useEffect(() => {
		setProcesos(procesosServicio.map((p) => p.id_proceso))
		setDatos(null)
		setError(null)
	}, [procesosServicio, plaza?.id_plaza])

	const diasElegidos = dias === 'otro' ? Number(otroDias) : dias
	const errorFiltros = (() => {
		if (!desde || !hasta) return 'Elige las dos fechas.'
		if (desde > hasta) return 'La fecha inicial va antes que la final.'
		if (desde.slice(0, 7) !== hasta.slice(0, 7)) return 'El periodo debe quedar dentro de un mes (completo o del día X al Y).'
		if (!Number.isInteger(diasElegidos) || diasElegidos < 1 || diasElegidos > 730) return 'Escribe los días válidos (de 1 a 730).'
		if (!procesos.length) return 'Elige al menos un proceso.'
		return null
	})()
	const filtros = plaza && servicio ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, procesos, dias: diasElegidos, desde, hasta } : null

	const calcular = async () => {
		if (!filtros || errorFiltros) return
		setCargando(true)
		setError(null)
		setDescarga(null)
		try {
			const { data } = await pagosBetaTableroRequest(filtros)
			setDatos(data)
			const n = Object.fromEntries(data.focos.map((f) => [f.clave, f.n]))
			setFoco(n.incompletos ? 'incompletos' : n.listos ? 'listos' : 'todos')
			setFalta('')
			setBuscar('')
			setPagina(0)
		} catch (e) {
			setDatos(null)
			setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo calcular. Intenta de nuevo.') })
		} finally {
			setCargando(false)
		}
	}

	const bajar = async (tipo, clave) => {
		if (!datos) return
		setConfirmarExcel(false)
		setDescarga({ estado: 'bajando', tipo })
		const p = datos.parametros
		try {
			const r = await pagosBetaExcelRequest({ idPlaza: p.place_id, idServicio: p.service_id, procesos: p.procesos, dias: p.dias, desde: p.desde, hasta: p.hasta }, tipo, clave)
			descargarBlob(r.data, tipo === 'fichas' ? `pagos-validos-${hoyMexico()}.xlsx` : `pagos-${String(clave).replace(/_/g, '-')}-${hoyMexico()}.xlsx`)
			setDescarga(null)
		} catch (e) {
			setDescarga({ estado: 'error', texto: await mensajeDeBlob(e, 'No se pudo descargar el Excel.') })
		}
	}

	const focoActual = datos?.focos.find((f) => f.clave === foco)
	const delFoco = useMemo(() => (datos ? datos.grupos.filter((g) => foco === 'todos' || g.foco === foco) : []), [datos, foco])
	const conteoFalta = useMemo(() => Object.fromEntries(Object.keys(FALTA_TEXTO).map((k) => [k, delFoco.filter((g) => g.falta.includes(k)).length])), [delFoco])
	const visibles = useMemo(() => {
		const q = buscar.trim().toUpperCase()
		return delFoco.filter((g) => (!falta || g.falta.includes(falta)) && (!q || g.cuenta.toUpperCase().includes(q) || String(g.propietario ?? '').toUpperCase().includes(q)))
	}, [delFoco, falta, buscar])
	const pagina0 = visibles.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
	const incompletos = datos?.focos.find((f) => f.clave === 'incompletos')?.n ?? 0

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={5} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Pagos válidos (beta)" descripcion="Pide a un administrador el permiso “Pagos válidos (beta) · Ver”." />
	else if (!plaza || !servicio) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior. Los procesos se eligen aquí." />
	else {
		contenido = (
			<>
				{/* Filtros: periodo (un mes), días válidos y procesos. "Calcular" es la acción de esta sección. */}
				<Box component="section" aria-label="Qué calcular" sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', p: 2.5, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'flex-end' }}>
						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end' }}>
							<TextField id="pv-desde" type="date" size="small" label="Pagos desde" value={desde} onChange={(e) => setDesde(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: 170 }} />
							<TextField id="pv-hasta" type="date" size="small" label="hasta" value={hasta} onChange={(e) => setHasta(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: 170 }} />
						</Box>
						<Box role="group" aria-labelledby="pv-dias-titulo">
							<Typography id="pv-dias-titulo" sx={{ fontSize: 13, color: colores.texto2, mb: 0.5 }}>Días válidos</Typography>
							<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
								{DIAS.map((d) => (
									<ButtonBase key={d} aria-pressed={dias === d} onClick={() => setDias(d)}
										sx={{ height: 32, px: 1.5, borderRadius: 9999, fontSize: 13, border: `1px solid ${dias === d ? colores.marino : colores.borde}`, bgcolor: dias === d ? colores.seleccion : colores.blanco, color: dias === d ? colores.tinta : colores.texto2 }}>
										{d}
									</ButtonBase>
								))}
								<ButtonBase aria-pressed={dias === 'otro'} onClick={() => setDias('otro')}
									sx={{ height: 32, px: 1.5, borderRadius: 9999, fontSize: 13, border: `1px solid ${dias === 'otro' ? colores.marino : colores.borde}`, bgcolor: dias === 'otro' ? colores.seleccion : colores.blanco, color: dias === 'otro' ? colores.tinta : colores.texto2 }}>
									Otro
								</ButtonBase>
								{dias === 'otro' && <TextField size="small" value={otroDias} onChange={(e) => setOtroDias(e.target.value.replace(/\D/g, ''))} inputProps={{ 'aria-label': 'Otro número de días', inputMode: 'numeric', style: { width: 56 } }} autoFocus />}
							</Box>
						</Box>
					</Box>
					<Box role="group" aria-labelledby="pv-procesos-titulo">
						<Typography id="pv-procesos-titulo" sx={{ fontSize: 13, color: colores.texto2 }}>Procesos de {servicio.nombre_servicio}</Typography>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
							{procesosServicio.map((p) => (
								<FormControlLabel key={p.id_proceso} label={p.nombre_proceso}
									control={<Checkbox size="small" checked={procesos.includes(p.id_proceso)} onChange={(e) => setProcesos((l) => (e.target.checked ? [...l, p.id_proceso] : l.filter((x) => x !== p.id_proceso)))} />} />
							))}
						</Box>
					</Box>
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
						<Button variant="contained" onClick={calcular} disabled={cargando || Boolean(errorFiltros)}>{cargando ? 'Calculando…' : 'Calcular'}</Button>
						{errorFiltros && <Typography sx={{ fontSize: 13, color: '#9A5B00' }}>{errorFiltros}</Typography>}
						{datos && !cargando && <Typography sx={{ fontSize: 12, color: colores.texto3, ...tnum }}>Calculado en {(datos.ms / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} s</Typography>}
					</Box>
				</Box>

				{cargando && <EsqueletoTabla columnas={5} filas={6} />}
				{!cargando && error && (
					<EstadoPantalla
						icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
						titulo={error.status === 409 ? 'Pagos válidos (beta) aún no está disponible en esta plaza' : 'No se pudo calcular'}
						descripcion={error.status === 409 ? 'Por ahora funciona solo en las plazas donde ya está Operación. Elige otra plaza en el selector de arriba.' : error.mensaje}
						accion={error.status >= 500 || error.status === 0 ? <Button variant="outlined" onClick={calcular}>Reintentar</Button> : null}
					/>
				)}
				{!cargando && !error && !datos && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="Elige el periodo y presiona Calcular" descripcion="Verás cuántos pagos hay en cada estado, con su monto, y la lista de los válidos a los que les falta algo para la ficha." />
				)}
				{!cargando && datos && datos.focos[0].n === 0 && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="No hay pagos en ese periodo" descripcion="El municipio no reportó pagos entre esas fechas. Prueba con otro periodo." />
				)}
				{!cargando && datos && datos.focos[0].n > 0 && (
					<>
						{/* Focos: botones con contador y monto (regla e). */}
						<Box role="group" aria-label="Focos" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5, mb: 1.5 }}>
							{datos.focos.filter((f) => f.clave !== 'periodo_no_valido' || f.n > 0).map((f) => {
								const activo = foco === f.clave
								return (
									<ButtonBase key={f.clave} aria-pressed={activo} onClick={() => { setFoco(f.clave); setFalta(''); setPagina(0) }}
										sx={{ display: 'block', textAlign: 'left', p: 1.5, borderRadius: '4px', border: `1px solid ${activo ? colores.marino : colores.linea}`, bgcolor: activo ? colores.seleccion : colores.blanco, '&:hover': { borderColor: colores.borde } }}>
										<Typography sx={{ fontSize: 12.5, color: colores.texto2, minHeight: 34, lineHeight: 1.35 }}>{f.texto}</Typography>
										<Typography sx={{ fontSize: 22, fontWeight: 300, color: colores.tinta, ...tnum }}>{numero(f.n)}</Typography>
										<Typography sx={{ fontSize: 12.5, color: colores.texto3, ...tnum }}>{pesosCortos(f.monto)}</Typography>
									</ButtonBase>
								)
							})}
						</Box>
						<Typography sx={{ fontSize: 13, color: colores.texto2, mb: 0.5 }}>{focoActual?.explica}</Typography>
						<Typography sx={{ fontSize: 13, color: colores.texto2 }}>
							Completa = predio localizado: fachada + evidencia + ubicación de la visita · otro estatus: evidencia + ubicación.{' '}
							<Link component="button" type="button" onClick={() => setAyuda((v) => !v)} sx={{ fontSize: 13, verticalAlign: 'baseline' }}>
								¿Cómo se calcula?<ExpandMoreIcon sx={{ fontSize: 16, verticalAlign: 'middle', transform: ayuda ? 'rotate(180deg)' : 'none' }} />
							</Link>
						</Typography>
						<Collapse in={ayuda}>
							<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: '4px', p: 2, mt: 1, fontSize: 13, color: colores.texto2, '& p': { m: 0, mb: 0.75 } }}>
								<p><b>Pago válido:</b> la cuenta tuvo una visita de los procesos elegidos en los {datos.parametros.dias} días anteriores al pago. Se toma la visita más cercana antes del pago; si la más cercana es de hace más días, el pago queda “fuera de rango”.</p>
								<p><b>Gestión posterior:</b> la cuenta no tiene visitas antes del pago, solo después. <b>Nunca gestionados:</b> no tiene visitas de esos procesos.</p>
								<p><b>Fotos:</b> las de la cuenta del día de la visita; de cada tipo, la de hora más reciente (las mismas que usa la ficha). <b>Ubicación:</b> la de la visita, sin vacíos ni ceros.</p>
								<p>Es el mismo cálculo de Reportes › Pagos válidos. Un válido incompleto sale en el Excel igual que hoy, sin lo que le falta.</p>
							</Box>
						</Collapse>

						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mt: 2.5, mb: 1.5 }}>
							<Typography variant="h2" component="h2" sx={{ color: colores.tinta, mr: 1 }}>{focoActual?.texto} ({numero(delFoco.length)})</Typography>
							{(foco === 'incompletos' || foco === 'listos' || foco === 'todos') && Object.values(conteoFalta).some(Boolean) && (
								<Box role="group" aria-label="Qué falta" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
									<Typography sx={{ fontSize: 13, color: colores.texto2 }}>Falta:</Typography>
									{Object.entries(FALTA_TEXTO).filter(([k]) => conteoFalta[k] > 0).map(([k, t]) => (
										<ButtonBase key={k} aria-pressed={falta === k} onClick={() => { setFalta(falta === k ? '' : k); setPagina(0) }}
											sx={{ height: 28, px: 1.25, borderRadius: 9999, fontSize: 13, border: `1px solid ${falta === k ? colores.marino : colores.borde}`, bgcolor: falta === k ? colores.seleccion : colores.blanco, color: falta === k ? colores.tinta : colores.texto2, ...tnum }}>
											{t.replace('Falta ', '').replace(/^./, (c) => c.toUpperCase())} ({numero(conteoFalta[k])})
										</ButtonBase>
									))}
								</Box>
							)}
							<Box sx={{ flex: 1 }} />
							<TextField size="small" placeholder="Buscar cuenta o propietario" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(0) }} inputProps={{ 'aria-label': 'Buscar cuenta o propietario' }} sx={{ width: 240 }} />
							{puedeExportar && (
								<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} disabled={descarga?.estado === 'bajando' || !delFoco.length} onClick={() => bajar('foco', foco)}>
									{descarga?.estado === 'bajando' && descarga.tipo === 'foco' ? 'Descargando…' : 'Descargar esta lista'}
								</Button>
							)}
						</Box>
						{descarga?.estado === 'error' && <Alert severity="error" onClose={() => setDescarga(null)} sx={{ mb: 1.5 }}>{descarga.texto}</Alert>}

						{visibles.length === 0 ? (
							<EstadoPantalla icono={PaidOutlinedIcon} titulo={delFoco.length ? 'Nada con ese filtro' : 'Nada en este foco'} descripcion={delFoco.length ? 'Quita la búsqueda o el filtro de lo que falta.' : 'No hay pagos en este estado para el periodo elegido.'} />
						) : (
							<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', overflowX: 'auto' }}>
								<Table size="small" aria-label={focoActual?.texto} sx={{ minWidth: 860, '& td, & th': { py: '8px', px: '12px', fontSize: 13, verticalAlign: 'top' } }}>
									<TableHead>
										<TableRow>
											<TableCell>Cuenta</TableCell>
											<TableCell>Gestión</TableCell>
											<TableCell align="right">Pagos</TableCell>
											<TableCell>Estatus del predio</TableCell>
											<TableCell>Estado</TableCell>
											<TableCell />
										</TableRow>
									</TableHead>
									<TableBody>
										{pagina0.map((g) => {
											const [tono, texto] = ESTADO_FOCO[g.foco] ?? ['neutro', g.estatus]
											return (
												<TableRow key={g.clave} hover>
													<TableCell>
														<Typography sx={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 13, color: colores.tinta }}>{g.cuenta}</Typography>
														<Typography sx={{ fontSize: 12, color: colores.texto3, maxWidth: 240 }}>{g.propietario}</Typography>
													</TableCell>
													<TableCell>
														{g.fecha_gestion ? (
															<>
																<Typography sx={{ fontSize: 13, ...tnum }}>{fechaHora(g.fecha_gestion)} · {g.gestor}</Typography>
																<Typography sx={{ fontSize: 12, color: colores.texto3 }}>{g.tarea}</Typography>
															</>
														) : <Typography sx={{ fontSize: 13, color: colores.texto3 }}>Sin gestión</Typography>}
													</TableCell>
													<TableCell align="right" sx={{ whiteSpace: 'nowrap', ...tnum }}>
														<Typography sx={{ fontSize: 13 }}>{g.pagos.length === 1 ? pesos(g.monto) : `${g.pagos.length} pagos · ${pesos(g.monto)}`}</Typography>
														<Typography sx={{ fontSize: 12, color: colores.texto3 }}>{g.pagos.length === 1 ? `${fechaCorta(g.pagos[0].fecha)} · recibo ${g.pagos[0].recibo}` : `del ${fechaCorta(g.pagos[0].fecha)} al ${fechaCorta(g.pagos.at(-1).fecha)}`}</Typography>
													</TableCell>
													<TableCell>{g.estatus_predio ?? '—'}</TableCell>
													<TableCell>
														<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
															{g.foco === 'incompletos'
																? g.falta.map((k) => <ChipEstado key={k} tipo="advertencia">{FALTA_TEXTO[k]}</ChipEstado>)
																: <ChipEstado tipo={tono}>{texto}</ChipEstado>}
														</Box>
														{g.foco === 'fuera_de_rango' && g.entraria_con !== undefined && <Typography sx={{ fontSize: 12, color: colores.texto3, mt: 0.25, ...tnum }}>La visita fue {numero(g.entraria_con)} días antes del pago</Typography>}
														{g.foco === 'posterior' && <Typography sx={{ fontSize: 12, color: colores.texto3, mt: 0.25 }}>La visita fue después del pago</Typography>}
													</TableCell>
													<TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
														{g.fecha_gestion && (
															<Link component={LinkRouter} to={`/operacion/fotos?cuenta=${encodeURIComponent(g.cuenta)}`} sx={{ fontSize: 13 }}>Ver fotos ›</Link>
														)}
													</TableCell>
												</TableRow>
											)
										})}
									</TableBody>
								</Table>
								{visibles.length > POR_PAGINA && (
									<TablePagination component="div" count={visibles.length} page={pagina} rowsPerPage={POR_PAGINA} rowsPerPageOptions={[POR_PAGINA]} onPageChange={(_, p) => setPagina(p)}
										labelDisplayedRows={({ from, to, count }) => `${numero(from)}–${numero(to)} de ${numero(count)}`} />
								)}
							</TableContainer>
						)}
					</>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina
					eyebrow="Reportes · beta"
					titulo="Pagos válidos"
					descripcion={`Pagos del municipio${servicio ? ` de ${servicio.nombre_servicio}` : ''} contra las visitas: cuáles son válidos, cuáles ya están listos para ficha y qué les falta a los demás.`}
					acciones={puedeExportar && datos && datos.focos[0].n > 0 ? (
						<Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} disabled={descarga?.estado === 'bajando'} onClick={() => (incompletos ? setConfirmarExcel(true) : bajar('fichas'))}>
							{descarga?.estado === 'bajando' && descarga.tipo === 'fichas' ? 'Descargando…' : 'Descargar Excel para Fichas'}
						</Button>
					) : null}
				/>
				{contenido}
				<Dialog open={confirmarExcel} onClose={() => setConfirmarExcel(false)} maxWidth="xs" fullWidth aria-labelledby="pv-confirmar-titulo">
					<DialogTitle id="pv-confirmar-titulo">Quedan {numero(incompletos)} válidos incompletos</DialogTitle>
					<DialogContent>
						<Typography sx={{ fontSize: 14, color: colores.texto2 }}>
							Saldrán en el Excel como hoy, sin lo que les falta (las que no tienen foto quedarán como “SIN FOTO” en Fichas). Puedes completarlos antes o descargar igual.
						</Typography>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2 }}>
						<Button onClick={() => { setConfirmarExcel(false); setFoco('incompletos'); setFalta(''); setPagina(0) }}>Ver incompletos</Button>
						<Button variant="contained" onClick={() => bajar('fichas')}>Descargar igual</Button>
					</DialogActions>
				</Dialog>
			</Box>
		</TemaSero>
	)
}

export default PagosValidosBeta

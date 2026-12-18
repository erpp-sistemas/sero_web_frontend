// S06 Pagos válidos (beta) (/pagos-validos-beta). Plan: docs/sprints/S06-pagos-validos-beta-plan.md (partes c, d y e).
// Módulo nuevo en paralelo: Reportes › Pagos válidos (el actual) no se toca (regla 12). Mismo cálculo que el actual, comparado
// campo por campo; aquí se ve como lista de trabajo: focos con contador y monto, válidos incompletos con lo que les falta, la
// revisión de cada cuenta DENTRO del módulo y "Descargar Excel para Fichas" con el formato de siempre.
// Filtros, foco, búsqueda, página y la fila abierta viven en la URL (se puede recargar o compartir el enlace). Al volver de la
// revisión (botón o "Atrás" del navegador) la lista conserva el cálculo y la posición; solo se recalcula la cuenta que cambió.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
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
import { setContexto } from '../../features/contexto/contextoSlice'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { pagosBetaCuentaRequest, pagosBetaExcelRequest, pagosBetaTableroRequest } from '../../api/pagosValidosBeta'
import { ChipEstado, EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import Revision from './Revision'
import { ESTADO_FOCO, FALTA_TEXTO, claveFila, fechaCorta, fechaHora, focosDe, hoyMexico, mono, numero, pesos, tnum } from './comun'

const DIAS = [60, 90, 120]
const POR_PAGINA = 50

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
const ordenGrupos = (a, b) => (a.cuenta < b.cuenta ? -1 : a.cuenta > b.cuenta ? 1 : String(a.fecha_gestion ?? '').localeCompare(String(b.fecha_gestion ?? '')))
const contenedor = () => document.querySelector('main.content') ?? document.scrollingElement

const PagosValidosBeta = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const dispatch = useDispatch()
	const navigate = useNavigate()
	const location = useLocation()
	const [busqueda, setBusqueda] = useSearchParams()
	const procesosServicio = useMemo(() => servicio?.procesos ?? [], [servicio])
	const puedeVer = puede('pagos_validos_beta', 'read')
	const puedeExportar = puede('pagos_validos_beta', 'export')

	// --- Lo que dice la URL
	const url = {
		plaza: Number(busqueda.get('plaza')) || null,
		servicio: Number(busqueda.get('servicio')) || null,
		desde: busqueda.get('desde'),
		hasta: busqueda.get('hasta'),
		dias: Number(busqueda.get('dias')) || null,
		procesos: (busqueda.get('procesos') ?? '').split(',').map(Number).filter((x) => Number.isInteger(x) && x > 0),
		foco: busqueda.get('foco'),
		falta: busqueda.get('falta') ?? '',
		q: busqueda.get('q') ?? '',
		p: Math.max(0, Number(busqueda.get('p')) || 0),
		cuenta: busqueda.get('cuenta'),
		g: busqueda.get('g') ?? '',
	}
	const hayCalculo = Boolean(url.plaza && url.servicio && url.desde && url.hasta && url.dias && url.procesos.length)
	const claveUrl = hayCalculo ? `${url.plaza}|${url.servicio}|${url.procesos.join(',')}|${url.dias}|${url.desde}|${url.hasta}` : null
	const cambiarUrl = useCallback((cambios, opciones = { replace: true }) => {
		setBusqueda((previa) => {
			const n = new URLSearchParams(previa)
			for (const [k, v] of Object.entries(cambios)) {
				if (v === null || v === undefined || v === '' || (k === 'p' && v === 0)) n.delete(k)
				else n.set(k, String(v))
			}
			return n
		}, opciones)
	}, [setBusqueda])

	// --- Formulario (borrador): se llena con la URL y se aplica con "Calcular"
	const hoy = hoyMexico()
	const [desde, setDesde] = useState(url.desde ?? `${hoy.slice(0, 8)}01`)
	const [hasta, setHasta] = useState(url.hasta ?? hoy)
	const [dias, setDias] = useState(url.dias && !DIAS.includes(url.dias) ? 'otro' : url.dias ?? 60)
	const [otroDias, setOtroDias] = useState(url.dias && !DIAS.includes(url.dias) ? String(url.dias) : '')
	const [procesos, setProcesos] = useState(url.procesos)

	const [datos, setDatos] = useState(null) // { clave, parametros, focosServidor, grupos, ms }
	const [cargando, setCargando] = useState(false)
	const [error, setError] = useState(null)
	const [ayuda, setAyuda] = useState(false)
	const [descarga, setDescarga] = useState(null) // { estado, tipo, texto }
	const [confirmarExcel, setConfirmarExcel] = useState(false)
	const scrollLista = useRef(null)
	const indiceRevision = useRef(0)

	// Plaza y servicio: un enlace compartido trae los suyos y se ponen en el selector; si después la persona cambia el selector,
	// el cálculo anterior ya no aplica.
	const primera = useRef(true)
	useEffect(() => {
		if (!plaza || !servicio) return
		if (primera.current) {
			primera.current = false
			if (url.plaza && url.servicio && (url.plaza !== plaza.id_plaza || url.servicio !== servicio.id_servicio)) {
				dispatch(setContexto({ id_plaza: url.plaza, id_servicio: url.servicio, id_proceso: null }))
				return
			}
			if (!url.procesos.length) setProcesos(procesosServicio.map((p) => p.id_proceso))
			return
		}
		if (url.plaza !== plaza.id_plaza || url.servicio !== servicio.id_servicio) {
			setDatos(null)
			setError(null)
			setProcesos(procesosServicio.map((p) => p.id_proceso))
			if (hayCalculo) setBusqueda(new URLSearchParams(), { replace: true })
		}
	}, [plaza?.id_plaza, servicio?.id_servicio]) // eslint-disable-line react-hooks/exhaustive-deps

	const filtrosDe = (u) => ({ idPlaza: u.plaza, idServicio: u.servicio, procesos: u.procesos, dias: u.dias, desde: u.desde, hasta: u.hasta })
	const filtros = useMemo(() => (hayCalculo ? filtrosDe(url) : null), [claveUrl]) // eslint-disable-line react-hooks/exhaustive-deps

	// Calcula lo que dice la URL (al presionar Calcular, al recargar o al abrir un enlace). Si ya está calculado, no repite.
	const pedida = useRef(null)
	useEffect(() => {
		if (!claveUrl || !puedeVer || !plaza || url.plaza !== plaza.id_plaza || url.servicio !== servicio?.id_servicio) return
		if (datos?.clave === claveUrl || pedida.current === claveUrl) return
		pedida.current = claveUrl
		setCargando(true)
		setError(null)
		setDescarga(null)
		pagosBetaTableroRequest(filtros)
			.then(({ data }) => {
				if (pedida.current !== claveUrl) return
				setDatos({ clave: claveUrl, parametros: data.parametros, focosServidor: data.focos, grupos: data.grupos, ms: data.ms })
				if (!url.foco) {
					const n = Object.fromEntries(data.focos.map((f) => [f.clave, f.n]))
					cambiarUrl({ foco: n.incompletos ? 'incompletos' : n.listos ? 'listos' : 'todos' })
				}
			})
			.catch((e) => {
				if (pedida.current !== claveUrl) return
				setDatos(null)
				setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo calcular. Intenta de nuevo.') })
			})
			.finally(() => { if (pedida.current === claveUrl) { setCargando(false); pedida.current = null } })
	}, [claveUrl, puedeVer, plaza?.id_plaza, servicio?.id_servicio]) // eslint-disable-line react-hooks/exhaustive-deps

	const diasElegidos = dias === 'otro' ? Number(otroDias) : dias
	const errorFiltros = (() => {
		if (!desde || !hasta) return 'Elige las dos fechas.'
		if (desde > hasta) return 'La fecha inicial va antes que la final.'
		if (desde.slice(0, 7) !== hasta.slice(0, 7)) return 'El periodo debe quedar dentro de un mes (completo o del día X al Y).'
		if (!Number.isInteger(diasElegidos) || diasElegidos < 1 || diasElegidos > 730) return 'Escribe los días válidos (de 1 a 730).'
		if (!procesos.length) return 'Elige al menos un proceso.'
		return null
	})()
	const calcular = () => {
		if (!plaza || !servicio || errorFiltros) return
		const nueva = { plaza: plaza.id_plaza, servicio: servicio.id_servicio, desde, hasta, dias: diasElegidos, procesos: [...procesos].sort((a, b) => a - b).join(',') }
		const clave = `${nueva.plaza}|${nueva.servicio}|${nueva.procesos}|${nueva.dias}|${nueva.desde}|${nueva.hasta}`
		if (clave === datos?.clave) { setDatos(null); pedida.current = null } // "Calcular" otra vez: vuelve a pedir
		setBusqueda(new URLSearchParams(Object.entries(nueva).map(([k, v]) => [k, String(v)])), { replace: false })
	}

	// Recalcula solo una cuenta (tras arreglar sus fotos, su ubicación o su posición) y la pone en la lista.
	const recalcularCuenta = useCallback(async (cuenta) => {
		if (!filtros) return
		try {
			const { data } = await pagosBetaCuentaRequest(filtros, cuenta)
			setDatos((d) => (d ? { ...d, grupos: [...d.grupos.filter((g) => g.cuenta !== cuenta), ...data.grupos].sort(ordenGrupos) } : d))
		} catch {
			// la lista se queda como estaba; la revisión ya muestra el cambio
		}
	}, [filtros])

	const bajar = async (tipo, clave) => {
		if (!filtros) return
		setConfirmarExcel(false)
		setDescarga({ estado: 'bajando', tipo })
		try {
			const r = await pagosBetaExcelRequest(filtros, tipo, clave)
			descargarBlob(r.data, tipo === 'fichas' ? `pagos-validos-${hoyMexico()}.xlsx` : `pagos-${String(clave).replace(/_/g, '-')}-${hoyMexico()}.xlsx`)
			setDescarga(null)
		} catch (e) {
			setDescarga({ estado: 'error', texto: await mensajeDeBlob(e, 'No se pudo descargar el Excel.') })
		}
	}

	// --- Lista del foco actual (con lo que falta y la búsqueda)
	const listo = datos && datos.clave === claveUrl
	const focos = useMemo(() => (listo ? focosDe(datos.focosServidor, datos.grupos) : []), [listo, datos])
	const foco = focos.some((f) => f.clave === url.foco) ? url.foco : 'todos'
	const focoActual = focos.find((f) => f.clave === foco)
	const delFoco = useMemo(() => (listo ? datos.grupos.filter((g) => foco === 'todos' || g.foco === foco) : []), [listo, datos, foco])
	const conteoFalta = useMemo(() => Object.fromEntries(Object.keys(FALTA_TEXTO).map((k) => [k, delFoco.filter((g) => g.falta.includes(k)).length])), [delFoco])
	const visibles = useMemo(() => {
		const q = url.q.trim().toUpperCase()
		return delFoco.filter((g) => (!url.falta || g.falta.includes(url.falta)) && (!q || g.cuenta.toUpperCase().includes(q) || String(g.propietario ?? '').toUpperCase().includes(q)))
	}, [delFoco, url.falta, url.q])
	const pagina = Math.min(url.p, Math.max(0, Math.ceil(visibles.length / POR_PAGINA) - 1))
	const paginaFilas = visibles.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
	const incompletos = focos.find((f) => f.clave === 'incompletos')?.n ?? 0

	// --- Revisión: abrir (guarda la posición), volver (Atrás si se llegó desde la lista) y recorrer el foco
	const abrir = (g) => {
		scrollLista.current = contenedor()?.scrollTop ?? 0
		cambiarUrl({ cuenta: g.cuenta, g: g.fecha_gestion ?? '' }, { replace: false, state: { desdeLista: true } })
		requestAnimationFrame(() => { const c = contenedor(); if (c) c.scrollTop = 0 })
	}
	const volver = () => {
		if (location.state?.desdeLista) navigate(-1)
		else cambiarUrl({ cuenta: null, g: null })
	}
	useLayoutEffect(() => {
		if (!url.cuenta && scrollLista.current !== null && listo) {
			const y = scrollLista.current
			scrollLista.current = null
			requestAnimationFrame(() => { const c = contenedor(); if (c) c.scrollTop = y })
		}
	}, [url.cuenta, listo])

	const claveAbierta = url.cuenta ? `${url.cuenta}|${url.g}` : null
	const filaAbierta = listo && claveAbierta ? datos.grupos.find((g) => claveFila(g) === claveAbierta) ?? null : null
	const indiceEnFoco = claveAbierta ? visibles.findIndex((g) => claveFila(g) === claveAbierta) : -1
	if (indiceEnFoco >= 0) indiceRevision.current = indiceEnFoco
	// Si la fila salió del foco (p. ej. ya quedó lista), "Siguiente" es la que ahora ocupa su lugar.
	const anterior = indiceEnFoco >= 0 ? visibles[indiceEnFoco - 1] : visibles[indiceRevision.current - 1]
	const siguiente = indiceEnFoco >= 0 ? visibles[indiceEnFoco + 1] : visibles[indiceRevision.current]
	const irA = (g) => cambiarUrl({ cuenta: g.cuenta, g: g.fecha_gestion ?? '' })

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={5} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Pagos válidos (beta)" descripcion="Pide a un administrador el permiso “Pagos válidos (beta) · Ver”." />
	else if (!plaza || !servicio) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior. Los procesos se eligen aquí." />
	else if (url.cuenta) {
		// Revisión dentro del módulo
		if (cargando || (!listo && !error)) contenido = <EsqueletoTabla columnas={4} filas={6} />
		else if (error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo calcular" descripcion={error.mensaje} />
		else if (!filaAbierta) {
			contenido = <EstadoPantalla icono={PaidOutlinedIcon} titulo="Esa cuenta ya no está en la lista" descripcion="Con el cálculo actual no tiene pagos con esa gestión." accion={<Button variant="outlined" onClick={volver}>Volver a la lista</Button>} />
		} else {
			contenido = (
				<>
					{filaAbierta.foco !== foco && foco !== 'todos' && (
						<Alert severity="success" sx={{ mb: 2 }}>Esta cuenta pasó a “{focos.find((f) => f.clave === filaAbierta.foco)?.texto}”. Ya no está en “{focoActual?.texto}”.</Alert>
					)}
					<Revision
						key={claveAbierta}
						filtros={filtros}
						fila={filaAbierta}
						posicion={{ i: indiceEnFoco >= 0 ? indiceEnFoco : indiceRevision.current, total: visibles.length }}
						onAnterior={anterior ? () => irA(anterior) : undefined}
						onSiguiente={siguiente ? () => irA(siguiente) : undefined}
						onVolver={volver}
						onCambio={recalcularCuenta}
					/>
				</>
			)
		}
	} else {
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
								{[...DIAS, 'otro'].map((d) => (
									<ButtonBase key={d} aria-pressed={dias === d} onClick={() => setDias(d)}
										sx={{ height: 32, px: 1.5, borderRadius: 9999, fontSize: 13, border: `1px solid ${dias === d ? colores.marino : colores.borde}`, bgcolor: dias === d ? colores.seleccion : colores.blanco, color: dias === d ? colores.tinta : colores.texto2 }}>
										{d === 'otro' ? 'Otro' : d}
									</ButtonBase>
								))}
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
						{listo && !cargando && <Typography sx={{ fontSize: 12, color: colores.texto3, ...tnum }}>Calculado en {(datos.ms / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} s</Typography>}
					</Box>
				</Box>

				{cargando && <EsqueletoTabla columnas={5} filas={6} />}
				{!cargando && error && (
					<EstadoPantalla
						icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
						titulo={error.status === 409 ? 'Pagos válidos (beta) aún no está disponible en esta plaza' : 'No se pudo calcular'}
						descripcion={error.status === 409 ? 'Por ahora funciona solo en las plazas donde ya está Operación. Elige otra plaza en el selector de arriba.' : error.mensaje}
						accion={error.status >= 500 || error.status === 0 ? <Button variant="outlined" onClick={() => { pedida.current = null; setError(null); setDatos(null) }}>Reintentar</Button> : null}
					/>
				)}
				{!cargando && !error && !listo && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="Elige el periodo y presiona Calcular" descripcion="Verás cuántos pagos hay en cada estado, con su monto, y la lista de los válidos a los que les falta algo para la ficha." />
				)}
				{!cargando && listo && focos[0].n === 0 && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="No hay pagos en ese periodo" descripcion="El municipio no reportó pagos entre esas fechas. Prueba con otro periodo." />
				)}
				{!cargando && listo && focos[0].n > 0 && (
					<>
						{/* Focos: botones con contador y monto completo (reglas e y f). */}
						<Box role="group" aria-label="Focos" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 1.5, mb: 1.5 }}>
							{focos.filter((f) => f.clave !== 'periodo_no_valido' || f.n > 0).map((f) => {
								const activo = foco === f.clave
								return (
									<ButtonBase key={f.clave} aria-pressed={activo} onClick={() => cambiarUrl({ foco: f.clave, falta: null, p: null })}
										sx={{ display: 'block', textAlign: 'left', p: 1.5, borderRadius: '4px', border: `1px solid ${activo ? colores.marino : colores.linea}`, bgcolor: activo ? colores.seleccion : colores.blanco, '&:hover': { borderColor: colores.borde } }}>
										<Typography sx={{ fontSize: 12.5, color: colores.texto2, minHeight: 34, lineHeight: 1.35 }}>{f.texto}</Typography>
										<Typography sx={{ fontSize: 22, fontWeight: 300, color: colores.tinta, ...tnum }}>{numero(f.n)}</Typography>
										<Typography sx={{ fontSize: 13, color: colores.texto2, ...tnum }}>{pesos(f.monto)}</Typography>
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
							{['incompletos', 'listos', 'todos'].includes(foco) && Object.values(conteoFalta).some(Boolean) && (
								<Box role="group" aria-label="Qué falta" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
									<Typography sx={{ fontSize: 13, color: colores.texto2 }}>Falta:</Typography>
									{Object.entries(FALTA_TEXTO).filter(([k]) => conteoFalta[k] > 0).map(([k, t]) => (
										<ButtonBase key={k} aria-pressed={url.falta === k} onClick={() => cambiarUrl({ falta: url.falta === k ? null : k, p: null })}
											sx={{ height: 28, px: 1.25, borderRadius: 9999, fontSize: 13, border: `1px solid ${url.falta === k ? colores.marino : colores.borde}`, bgcolor: url.falta === k ? colores.seleccion : colores.blanco, color: url.falta === k ? colores.tinta : colores.texto2, ...tnum }}>
											{t.replace('Falta ', '').replace(/^./, (c) => c.toUpperCase())} ({numero(conteoFalta[k])})
										</ButtonBase>
									))}
								</Box>
							)}
							<Box sx={{ flex: 1 }} />
							<TextField size="small" placeholder="Buscar cuenta o propietario" value={url.q} onChange={(e) => cambiarUrl({ q: e.target.value, p: null })} inputProps={{ 'aria-label': 'Buscar cuenta o propietario' }} sx={{ width: 240 }} />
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
								<Table size="small" aria-label={focoActual?.texto} sx={{ minWidth: 900, '& td, & th': { py: '8px', px: '12px', fontSize: 13, verticalAlign: 'top' } }}>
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
										{paginaFilas.map((g) => {
											const [tono, texto] = ESTADO_FOCO[g.foco] ?? ['neutro', g.estatus]
											return (
												<TableRow key={g.clave} hover>
													<TableCell>
														<Typography sx={{ ...mono, color: colores.tinta }}>{g.cuenta}</Typography>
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
														<Typography sx={{ fontSize: 13 }}>{g.pagos.length === 1 ? pesos(g.monto) : `${numero(g.pagos.length)} pagos · ${pesos(g.monto)}`}</Typography>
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
														{g.fecha_gestion && <Link component="button" type="button" onClick={() => abrir(g)} sx={{ fontSize: 13 }}>{g.foco === 'incompletos' ? 'Revisar ›' : 'Ver fotos ›'}</Link>}
													</TableCell>
												</TableRow>
											)
										})}
									</TableBody>
								</Table>
								{visibles.length > POR_PAGINA && (
									<TablePagination component="div" count={visibles.length} page={pagina} rowsPerPage={POR_PAGINA} rowsPerPageOptions={[POR_PAGINA]} onPageChange={(_, p) => cambiarUrl({ p })}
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
					titulo={url.cuenta ? 'Revisión de la cuenta' : 'Pagos válidos'}
					descripcion={url.cuenta
						? `Pagos válidos (beta) · ${focoActual?.texto ?? ''} · del ${listo ? `${fechaCorta(datos.parametros.desde)} al ${fechaCorta(datos.parametros.hasta)} · ${datos.parametros.dias} días` : ''}`
						: `Pagos del municipio${servicio ? ` de ${servicio.nombre_servicio}` : ''} contra las visitas: cuáles son válidos, cuáles ya están listos para ficha y qué les falta a los demás.`}
					acciones={!url.cuenta && puedeExportar && listo && focos[0].n > 0 ? (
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
						<Button onClick={() => { setConfirmarExcel(false); cambiarUrl({ foco: 'incompletos', falta: null, p: null }) }}>Ver incompletos</Button>
						<Button variant="contained" onClick={() => bajar('fichas')}>Descargar igual</Button>
					</DialogActions>
				</Dialog>
			</Box>
		</TemaSero>
	)
}

export default PagosValidosBeta

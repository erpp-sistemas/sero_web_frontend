// S05-H5.6 Operación › Desempeño (/operacion/desempeno?desde=AAAA-MM-DD&hasta=AAAA-MM-DD). Plan:
// docs/sprints/S05-H5.5-operacion-unificada-plan.md (b). Semana, mes o rango (hasta 92 días) del proceso elegido arriba:
// indicadores, gestiones por día contra el periodo anterior, tabla por gestor (clic → su periodo → su día), asistencia,
// "Para revisar", distribuciones, batería y domicilios verificados. Lee del resumen por día (rápido); los pagos válidos
// vienen aparte del SP oficial (tarda) y se muestran "Calculando…" mientras tanto. Permiso operacion.read.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography, Link } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, letra } from '../../tema/nombres'
import { Cifra, Pill, SelectorVista, Tarjeta } from '../../components/piezas'
import { compacta, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal, tablaEnTarjeta } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import useDiasPagos, { conDias, enDias } from '../../hooks/useDiasPagos'
import SelectorDias from '../../components/pagos/SelectorDias'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDesempenoRequest, operacionPagosPeriodoRequest } from '../../api/operacion'
import { incidenciasRequest } from '../../api/asistencia'
import PanelIncidencias from './componentes/PanelIncidencias'
import { ChipEstado, EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import GraficaBarras from './componentes/GraficaBarras'
import { montoTablero, motivoSinPagos, numero, tiempoCorto } from './componentes/utilidades'
import { pesos } from '../../utils/dinero'

const DIAS_MAXIMO = 92
const dos = (n) => String(n).padStart(2, '0')
const fechaLocal = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : '')
const fechaCompleta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1
const pctTexto = (v) => (v === null || v === undefined ? '—' : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v)}%`)
const montoCompleto = (m) => pesos(m ?? 0) // DESIGN.md › "Dinero siempre completo"
// Mismo criterio que el backend para emparejar el nombre del gestor que trae el SP de pagos.
const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()

const atajos = () => {
	const hoy = new Date()
	const hace6 = new Date(hoy)
	hace6.setDate(hoy.getDate() - 6)
	return [
		{ clave: 'semana', texto: 'Últimos 7 días', desde: fechaLocal(hace6), hasta: fechaLocal(hoy) },
		{ clave: 'mes', texto: 'Este mes', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: fechaLocal(hoy) },
		{ clave: 'anterior', texto: 'Mes anterior', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)), hasta: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 0)) },
	]
}

const DIMENSIONES = [
	{ clave: 'estatus_predio', titulo: 'Estatus del predio' },
	{ clave: 'tipo_servicio', titulo: 'Tipo de servicio' },
	{ clave: 'tipo_predio', titulo: 'Tipo de predio' },
	{ clave: 'tarea', titulo: 'Tareas' },
	{ clave: 'motivo_no_pago', titulo: 'Motivos de no pago' },
]

const Seccion = (props) => <Tarjeta {...props} sx={{ mb: 2 }} />

const Variacion = ({ actual, anterior }) => {
	if (!anterior) return <span>Sin gestiones en el periodo anterior</span>
	const v = Math.round(((actual - anterior) / anterior) * 100)
	const arriba = v >= 0
	return (
		<span>
			<Box component="span" sx={{ color: arriba ? colores.exito : colores.error, fontWeight: 500 }}>{arriba ? '▲' : '▼'} {Math.abs(v)}%</Box> vs. periodo anterior ({numero(anterior)})
		</span>
	)
}
Variacion.propTypes = { actual: PropTypes.number, anterior: PropTypes.number }

const celdaNumero = { textAlign: 'right', fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }
const tenue = (texto = '—') => <Box component="span" sx={{ color: colores.texto3 }}>{texto}</Box>

const Desempeno = () => {
	const navigate = useNavigate()
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const accesos = useMemo(atajos, [])
	const [busqueda, setBusqueda] = useSearchParams()
	const desde = busqueda.get('desde') || accesos[1].desde
	const hasta = busqueda.get('hasta') || accesos[1].hasta
	const atajo = accesos.find((a) => a.desde === desde && a.hasta === hasta)?.clave ?? 'rango'
	const [rango, setRango] = useState({ abierto: atajo === 'rango', desde, hasta, error: '' })

	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}-${desde}-${hasta}` : ''
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null) // { clave, data }
	const [error, setError] = useState(null)
	const [pagos, setPagos] = useState(null) // { clave, data } | { clave, error }
	const [exportando, setExportando] = useState(false)
	const [verTodos, setVerTodos] = useState(false)
	const puedeVer = puede('operacion', 'read')

	// S08: con cuántos días se calculan los pagos válidos. Los elige la persona y van en la dirección (?dias=).
	const dias = useDiasPagos({ idPlaza: contexto?.idPlaza, idServicio: contexto?.idServicio, activo: puedeVer })
	const clavePagos = clave && dias.dias ? `${clave}-${dias.dias}` : ''
	const pagosVigente = useRef(clavePagos)
	pagosVigente.current = clavePagos

	const elegir = (d, h) => {
		setBusqueda((previa) => {
			const n = new URLSearchParams(previa)
			n.set('desde', d)
			n.set('hasta', h)
			return n
		}, { replace: true })
		setVerTodos(false)
	}

	// S08: solo quienes tienen visitas incompletas, de más a menos (?filtro=incompletas; así llega del tablero de Gerente).
	const soloIncompletas = busqueda.get('filtro') === 'incompletas'
	const filtrarIncompletas = (si) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		if (si) n.set('filtro', 'incompletas')
		else n.delete('filtro')
		return n
	}, { replace: true })

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		setError(null)
		try {
			const { data } = await operacionDesempenoRequest(contexto, desde, hasta)
			if (vigente.current === pedida) setDatos({ clave: pedida, data })
		} catch (e) {
			if (vigente.current === pedida) setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo cargar el desempeño.') })
		}
	}, [contexto, clave, desde, hasta])

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	// S22-b: las incidencias de asistencia, solo para quien tiene el permiso y si en el periodo era obligatorio checar. Si fallan, la columna queda como antes.
	const [incidencias, setIncidencias] = useState(null) // { clave, lista }
	const exigeChecar = datos?.clave === clave && datos.data.checar.obligatorio !== 'nada'
	useEffect(() => {
		if (!exigeChecar || !puede('asistencia_incidencia', 'read')) return
		incidenciasRequest({ desde, hasta }).then(({ data }) => { if (vigente.current === clave) setIncidencias({ clave, lista: data.incidencias }) }).catch(() => {})
	}, [clave, exigeChecar]) // eslint-disable-line react-hooks/exhaustive-deps

	// Los pagos van aparte (tardan más y cambian con los días): elegir otros días solo recalcula esta cifra.
	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !clavePagos) return
		const pedida = clavePagos
		operacionPagosPeriodoRequest(contexto, desde, hasta, dias.dias)
			.then(({ data }) => { if (pagosVigente.current === pedida) setPagos({ clave: pedida, data }) })
			.catch(() => { if (pagosVigente.current === pedida) setPagos({ clave: pedida, error: true }) })
	}, [clavePagos, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	const d = datos?.clave === clave ? datos.data : null
	const p = clavePagos && pagos?.clave === clavePagos ? pagos : null
	const pagosDe = useMemo(() => new Map((p?.data?.por_gestor ?? []).map((g) => [g.clave, g])), [p])

	const aplicarRango = () => {
		const { desde: rd, hasta: rh } = rango
		let msg = ''
		if (!rd || !rh) msg = 'Elige las dos fechas.'
		else if (rh < rd) msg = 'La fecha final debe ser igual o posterior a la inicial.'
		else if (diasEntre(rd, rh) > DIAS_MAXIMO) msg = `El periodo puede ser de hasta ${DIAS_MAXIMO} días.`
		setRango((r) => ({ ...r, error: msg }))
		if (!msg) elegir(rd, rh)
	}

	const incidenciasDe = useMemo(() => {
		if (!incidencias || incidencias.clave !== clave) return null
		const m = new Map()
		for (const x of incidencias.lista) m.set(x.id_usuario, [...(m.get(x.id_usuario) ?? []), x])
		return m
	}, [incidencias, clave])

	const verGestor = (g) => navigate(conDias(`/operacion/desempeno/gestor/${g.id_usuario}?desde=${desde}&hasta=${hasta}`, dias.dias))

	const exportar = async () => {
		setExportando(true)
		try {
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Desempeño')
			hoja.columns = [
				{ header: 'Gestor', key: 'nombre', width: 34 },
				{ header: 'Asignado al proceso', key: 'asignado', width: 18 },
				{ header: 'Días trabajados', key: 'dias_trabajados', width: 14 },
				{ header: 'Gestiones', key: 'gestiones', width: 11 },
				{ header: 'Completas', key: 'completas', width: 11 },
				{ header: 'Incompletas', key: 'incompletas', width: 12 },
				{ header: 'Fotos por sincronizar', key: 'por_sincronizar', width: 18 },
				{ header: '% completas', key: 'pct_completas', width: 12 },
				{ header: 'Predios localizados', key: 'localizados', width: 18 },
				{ header: 'Domicilios verificados', key: 'domicilios_verificados', width: 20 },
				{ header: 'Horas promedio por día', key: 'horas_promedio', width: 20 },
				{ header: 'Promedio entre visitas', key: 'entre', width: 20 },
				{ header: 'Veces con más de 45 min entre visitas', key: 'huecos_45', width: 30 },
				{ header: 'Pagos válidos', key: 'pagos', width: 13 },
				{ header: 'Monto de pagos válidos', key: 'monto', width: 20 },
				{ header: 'Días con entrada', key: 'con_entrada', width: 15 },
				{ header: 'Días hábiles', key: 'dias_habiles', width: 12 },
				{ header: 'Días que le tocaba checar', key: 'le_tocaba', width: 22 },
				{ header: 'Días que checó de los que le tocaba', key: 'cumplio', width: 30 },
				{ header: 'Días sin salida', key: 'sin_salida', width: 14 },
				...(incidenciasDe ? [{ header: 'Incidencias por revisar', key: 'incidencias', width: 22 }] : []),
				{ header: 'Para revisar', key: 'revisar', width: 60 },
			]
			d.gestores.forEach((g) => {
				const pg = pagosDe.get(normalizar(g.nombre))
				hoja.addRow({
					...g,
					asignado: g.asignado ? 'Sí' : 'No',
					entre: tiempoCorto(g.prom_entre_seg),
					pagos: p?.data ? pg?.pagos ?? 0 : '',
					monto: p?.data ? pg?.monto ?? 0 : '',
					con_entrada: g.asistencia.con_entrada,
					dias_habiles: g.asistencia.dias_habiles,
					le_tocaba: g.asistencia.le_tocaba,
					cumplio: g.asistencia.cumplio,
					sin_salida: g.asistencia.sin_salida,
					incidencias: incidenciasDe ? porRevisar(incidenciasDe.get(g.id_usuario)) : undefined,
					revisar: g.para_revisar.join('; '),
				})
			})
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = `desempeno-${desde}-a-${hasta}${p?.data ? `-pagos-${p.data.ventana_dias}-dias` : ''}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} finally {
			setExportando(false)
		}
	}

	// --- Encabezado
	const acciones = (
		<>
			<SelectorVista
				actual="desempeno"
				vistas={[{ clave: 'hoy', texto: 'Hoy', onClick: () => navigate(conDias('/operacion', dias.dias), { state: { desdeMenu: true } }) }, { clave: 'desempeno', texto: 'Desempeño' }]}
			/>
			{puede('operacion', 'export') && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={!d || (!p && !dias.error) || exportando}>
					{exportando ? 'Exportando…' : 'Exportar'}
				</Button>
			)}
		</>
	)

	const filtros = (
		<Tarjeta sx={{ mb: 2, py: { xs: 1.5, md: 1.75 } }}>
			<Box role="group" aria-label="Periodo" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
				{accesos.map((a) => (
					<Pill key={a.clave} activo={atajo === a.clave && !rango.abierto} texto={a.texto} onClick={() => { setRango({ abierto: false, desde: a.desde, hasta: a.hasta, error: '' }); elegir(a.desde, a.hasta) }} />
				))}
				<Pill activo={atajo === 'rango' || rango.abierto} texto="Rango" onClick={() => setRango((r) => ({ ...r, abierto: true }))} />
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto3, ml: 1 }}>
					{fechaCompleta(desde)} – {fechaCompleta(hasta)} · {numero(diasEntre(desde, hasta))} días
				</Typography>
			</Box>
			{rango.abierto && (
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start', mt: 2 }}>
					<TextField type="date" size="small" label="Desde" value={rango.desde} onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))} InputLabelProps={{ shrink: true }} />
					<TextField type="date" size="small" label="Hasta" value={rango.hasta} onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))} InputLabelProps={{ shrink: true }}
						error={Boolean(rango.error)} helperText={rango.error || `Hasta ${DIAS_MAXIMO} días.`} />
					<Button variant="outlined" onClick={aplicarRango} >Ver periodo</Button>
				</Box>
			)}
		</Tarjeta>
	)

	// --- Contenido
	let contenido
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Operación" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior para ver el desempeño." />
	else if (error) {
		const sinPlaza = error.status === 409
		contenido = (
			<EstadoPantalla
				icono={sinPlaza ? PlaceOutlinedIcon : error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={sinPlaza ? 'Operación aún no está disponible en esta plaza' : error.status === 403 ? 'No tienes acceso a este proceso' : error.status === 400 ? 'Revisa el periodo' : 'No se pudo cargar el desempeño'}
				descripcion={sinPlaza ? 'Por ahora solo funciona en Morelia. Elige otra plaza en el selector.' : error.mensaje}
				accion={!sinPlaza && error.status !== 403 && error.status !== 400 ? <Button variant="outlined" onClick={cargar}>Reintentar</Button> : null}
			/>
		)
	} else if (!d) contenido = <Esqueleto />
	else if (d.gestores.length === 0) {
		contenido = <EstadoPantalla icono={GroupsOutlinedIcon} titulo="Sin gestiones en este periodo" descripcion="Nadie está asignado a este proceso ni registró visitas en esas fechas. Prueba con otro periodo." />
	} else {
		contenido = <Contenido d={d} pagos={p} dias={dias} pagosDe={pagosDe} incidenciasDe={incidenciasDe} desde={desde} hasta={hasta} verGestor={verGestor} verTodos={verTodos} setVerTodos={setVerTodos} soloIncompletas={soloIncompletas} onIncompletas={filtrarIncompletas} puedeCompletar={puede('operacion_completar', 'read')} />
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Desempeño"
					descripcion="Cómo trabajó cada gestor en el periodo: gestiones, visitas completas, asistencia y pagos válidos."
					acciones={puedeVer ? acciones : null}
				/>
				{puedeVer && contexto && filtros}
				{contenido}
			</Box>
		</TemaSero>
	)
}

// S22-a: solo se marca a quien le tocaba checar 3 días o más y no llega al mínimo; antes de la fecha capturada nadie sale en ámbar.
const bajaChecada = (a, u) => a.le_tocaba >= u.asistencia_minimo && a.pct < u.asistencia_pct

// "Todo bien" o "3 incidencias", que abre el detalle.
const Checadas = ({ gestor, lista = [], onVer }) => {
	const n = porRevisar(lista)
	if (!lista.length) return <Box component="span" sx={{ color: colores.texto2 }}>Todo bien</Box>
	return (
		<ButtonBase onClick={onVer} aria-label={`Ver las incidencias de ${gestor.nombre}`} sx={{ minHeight: 32, px: 0.75, mr: -0.75, borderRadius: esquinas.control, color: colores.accion, fontWeight: 500, fontSize: letra.apoyo, '&:hover': { textDecoration: 'underline', bgcolor: colores.banda } }}>
			{n ? `${numero(n)} ${n === 1 ? 'incidencia' : 'incidencias'}` : 'Nada por revisar'} ›
		</ButtonBase>
	)
}
Checadas.propTypes = { gestor: PropTypes.object.isRequired, lista: PropTypes.array, onVer: PropTypes.func.isRequired }

// S22-b: las que todavía hay que aclarar (sin las justificadas, las que esperan aprobación ni las de un aviso del día).
const porRevisar = (lista = []) => lista.filter((x) => x.estado === 'por_revisar').length

const Contenido = ({ d, pagos, dias, pagosDe, incidenciasDe, desde, hasta, verGestor, verTodos, setVerTodos, soloIncompletas, onIncompletas, puedeCompletar }) => {
	const [panel, setPanel] = useState(null)
	const i = d.indicadores
	const exige = d.checar.obligatorio !== 'nada' // S22-a: si en todo el periodo no era obligatorio checar, solo se informa
	const revisar = d.gestores.filter((g) => g.para_revisar.length > 0)
	const conIncompletas = d.gestores.filter((g) => g.incompletas > 0)
	const lista = soloIncompletas ? [...conIncompletas].sort((a, b) => b.incompletas - a.incompletas || a.nombre.localeCompare(b.nombre, 'es')) : d.gestores
	const visibles = verTodos ? lista : lista.slice(0, 15)
	// Al llegar con el filtro puesto se muestra la tabla, no el inicio de la pantalla.
	const tablaRef = useRef(null)
	useEffect(() => { if (soloIncompletas) tablaRef.current?.scrollIntoView({ block: 'start' }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
	const faltan = d.resumen?.dias_sin_calcular ?? []

	// Batería por gestor: promedio al empezar y al terminar; días que terminó con menos de 20%.
	const bateria = useMemo(() => {
		const m = new Map()
		for (const b of d.bateria) {
			const x = m.get(b.id_usuario) ?? { nombre: b.nombre, inicio: [], fin: [], bajos: 0 }
			if (b.primera !== null) x.inicio.push(b.primera)
			if (b.ultima !== null) { x.fin.push(b.ultima); if (b.ultima < 20) x.bajos++ }
			m.set(b.id_usuario, x)
		}
		const prom = (l) => (l.length ? Math.round(l.reduce((s, v) => s + v, 0) / l.length) : null)
		return [...m.entries()].map(([id, x]) => ({ id, nombre: x.nombre, inicio: prom(x.inicio), fin: prom(x.fin), bajos: x.bajos, dias: Math.max(x.inicio.length, x.fin.length) }))
			.sort((a, b) => b.bajos - a.bajos || (a.fin ?? 101) - (b.fin ?? 101))
	}, [d.bateria])

	const horas = d.distribuciones.hora ?? []
	// Pagos de gestores que no están en la tabla (así la suma por gestor siempre cuadra con el total).
	const otrosPagos = useMemo(() => {
		const enTabla = new Set(d.gestores.map((g) => normalizar(g.nombre)))
		const otros = (pagos?.data?.por_gestor ?? []).filter((g) => !enTabla.has(g.clave))
		return { gestores: otros.length, monto: otros.reduce((s, g) => s + g.monto, 0), nombres: otros.map((g) => g.gestor).join(', ') }
	}, [d.gestores, pagos])

	return (
		<>
			{faltan.length > 0 && (
				<Alert severity="info" sx={{ mb: 2 }}>
					{faltan.length === 1 ? `El ${fechaCompleta(faltan[0])} todavía se está calculando` : `${faltan.length} días del periodo todavía se están calculando`}; vuelve en unos minutos para verlos completos.
				</Alert>
			)}
			<Box component="section" aria-label="Indicadores del periodo" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, minmax(0, 1fr)) minmax(262px, 1.6fr)' }, gap: 2, mb: 2 }}>
				<Cifra valor={numero(i.gestiones)} etiqueta="Gestiones" detalle={<Variacion actual={i.gestiones} anterior={i.gestiones_anterior} />} />
				<Cifra valor={numero(i.gestores_activos)} etiqueta="Gestores con visitas" detalle={`${numero(i.dias_habiles)} días hábiles en el periodo`} />
				<Cifra
					valor={pctTexto(i.pct_completas)}
					etiqueta="Visitas completas"
					detalle={
						<>
							<Tooltip title="Predio localizado: fachada, evidencia y ubicación. Otro estatus: evidencia y ubicación.">
								<span>
									{numero(i.completas)} completas · {numero(i.incompletas)} incompletas{i.por_sincronizar ? ` · ${numero(i.por_sincronizar)} esperan fotos` : ''}
								</span>
							</Tooltip>
							{i.incompletas > 0 && puedeCompletar && (
								<Link component={RouterLink} to={`/operacion/completar?hasta=${hasta}`} underline="hover" sx={{ display: 'block', mt: 0.5, fontWeight: 500 }}>Completar visitas ›</Link>
							)}
						</>
					}
				/>
				<Cifra valor={numero(i.localizados)} etiqueta="Predios localizados" detalle={`${numero(i.no_localizados)} no localizados · ${numero(i.domicilios_verificados)} domicilios verificados`} />
				<Cifra
					sx={{ gridColumn: { sm: 'span 2', lg: 'auto' } }} // el monto completo y los chips de días
					valor={pagos?.data ? montoTablero(pagos.data.monto) : pagos?.error || dias.error ? '—' : <Skeleton width={120} sx={{ fontSize: letra.cifraMedia }} />}
					etiqueta="Pagos válidos"
					detalle={(
						<>
							{!pagos?.data ? (pagos?.error ? 'No se pudieron calcular' : dias.error ? null : 'Calculando…') : motivoSinPagos(pagos.data) ?? (
								<Tooltip title={`Pagos del periodo con gestión válida (hasta ${enDias(pagos.data.ventana_dias)} después de la visita), igual que Pagos válidos (beta).`}>
									<span>{numero(pagos.data.cuentas)} {pagos.data.cuentas === 1 ? 'cuenta' : 'cuentas'}</span>
								</Tooltip>
							)}
							{pagos?.data && <Box>Calculado con {enDias(pagos.data.ventana_dias)}</Box>}
							<Box sx={{ mt: 1 }}>
								<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton etiquetaVisible={false} />
							</Box>
						</>
					)}
				/>
			</Box>

			<Seccion id="titulo-por-dia" titulo="Gestiones por día" descripcion={`Contra el periodo anterior: ${fechaCompleta(d.anterior.desde)} – ${fechaCompleta(d.anterior.hasta)}.`}>
				<GraficaBarras
					etiqueta="Gestiones por día contra el periodo anterior"
					categorias={d.por_dia.map((x) => fechaCorta(x.fecha))}
					serie={d.por_dia.map((x) => x.gestiones)}
					nombreSerie="Este periodo"
					serieComparar={d.por_dia.map((x) => x.gestiones_anterior)}
					nombreComparar="Periodo anterior (mismo día de la serie)"
				/>
			</Seccion>

			<Seccion id="titulo-revisar" titulo="Para revisar" descripcion="Gestores que pasan alguno de los umbrales del periodo.">
				{revisar.length === 0 ? (
					<Typography sx={{ color: colores.texto2 }}>Nadie pasa los umbrales en este periodo.</Typography>
				) : (
					<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', }}>
						{revisar.map((g, k) => (
							<Box component="li" key={g.id_usuario} sx={{ display: 'flex', gap: 1.5, alignItems: 'baseline', flexWrap: 'wrap', py: 1.25, borderTop: k ? `1px solid ${colores.linea}` : 'none' }}>
								<ButtonBase onClick={() => verGestor(g)} sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, borderRadius: esquinas.control, '&:hover': { color: colores.marino, textDecoration: 'underline' } }}>
									{g.nombre}
								</ButtonBase>
								{g.para_revisar.map((t) => <ChipEstado key={t} tipo="advertencia">{t}</ChipEstado>)}
							</Box>
						))}
					</Box>
				)}
			</Seccion>

			<Box ref={tablaRef} sx={{ scrollMarginTop: 8 }} />
			<Seccion id="titulo-gestores" titulo="Gestores" descripcion={soloIncompletas ? 'Con visitas a las que les falta una foto o la ubicación, de más a menos. Clic en un nombre para ver cuáles.' : 'Clic en un nombre para ver sus días del periodo.'}>
				<Box role="group" aria-label="Qué gestores ver" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<Pill activo={!soloIncompletas} texto={`Todos · ${numero(d.gestores.length)}`} onClick={() => onIncompletas(false)} />
					<Pill activo={soloIncompletas} texto={`Con visitas incompletas · ${numero(conIncompletas.length)}`} onClick={() => onIncompletas(true)} />
				</Box>
				{lista.length === 0 && <Typography sx={{ color: colores.texto2, mb: 1.5 }}>Nadie tiene visitas incompletas en este periodo.</Typography>}
				<TableContainer sx={lista.length > 15 || otrosPagos.gestores > 0 ? tablaEnTarjeta : tablaAlFinal}>
					<Table size="small" stickyHeader aria-label="Desempeño por gestor" sx={{ minWidth: 980, ...compacta }}>
						<TableHead>
							<TableRow>
								<TableCell sx={fijaIzquierdaEncabezado}>Gestor</TableCell>
								<TableCell sx={celdaNumero}>Días</TableCell>
								<TableCell sx={celdaNumero}>Gestiones</TableCell>
								<TableCell sx={celdaNumero}>% completas</TableCell>
								{soloIncompletas && <TableCell sx={celdaNumero}>Incompletas</TableCell>}
								<TableCell sx={celdaNumero}>Localizados</TableCell>
								<TableCell sx={celdaNumero}>
									<Tooltip title="Promedio por día trabajado, de la primera a la última visita"><span>Horas prom.</span></Tooltip>
								</TableCell>
								<TableCell sx={celdaNumero}>Entre visitas</TableCell>
								<TableCell sx={celdaNumero}>Pagos válidos</TableCell>
								<TableCell sx={celdaNumero}>{incidenciasDe ? 'Checadas' : 'Checó entrada'}</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{visibles.map((g) => {
								const pg = pagosDe.get(normalizar(g.nombre))
								const a = g.asistencia
								return (
									<TableRow key={g.id_usuario} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, maxWidth: { xs: 170, sm: 260 } }}>
											<ButtonBase onClick={() => verGestor(g)} sx={{ fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, textAlign: 'left', borderRadius: esquinas.control, '&:hover': { color: colores.marino, textDecoration: 'underline' } }}>
												<Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: { xs: 146, sm: 220 }, display: 'block' }}>{g.nombre}</Box>
											</ButtonBase>
											{!g.asignado && <Typography component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>No asignado a este proceso</Typography>}
										</TableCell>
										<TableCell sx={celdaNumero}>{numero(g.dias_trabajados)}</TableCell>
										<TableCell sx={celdaNumero}>{numero(g.gestiones)}</TableCell>
										<TableCell sx={{ ...celdaNumero, color: g.pct_completas !== null && g.pct_completas < d.umbrales.completas_pct ? colores.aviso : colores.tinta }}>
											<Tooltip title={`${numero(g.completas)} completas · ${numero(g.incompletas)} incompletas${g.por_sincronizar ? ` · ${numero(g.por_sincronizar)} esperan fotos` : ''}`}>
												<span>{pctTexto(g.pct_completas)}</span>
											</Tooltip>
										</TableCell>
										{soloIncompletas && <TableCell sx={celdaNumero}>{numero(g.incompletas)}</TableCell>}
										<TableCell sx={celdaNumero}>{numero(g.localizados)}</TableCell>
										<TableCell sx={celdaNumero}>{g.horas_promedio === null ? tenue() : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(g.horas_promedio)} h`}</TableCell>
										<TableCell sx={celdaNumero}>
											{g.prom_entre_seg === null ? tenue() : tiempoCorto(g.prom_entre_seg)}
											{g.huecos_45 > 0 && (
												<Tooltip title={`${g.huecos_45} ${g.huecos_45 === 1 ? 'vez' : 'veces'} pasó más de 45 min sin registrar entre dos visitas`}>
													<Box component="span" sx={{ color: colores.aviso }}> · {numero(g.huecos_45)} &gt;45 min</Box>
												</Tooltip>
											)}
										</TableCell>
										<TableCell sx={celdaNumero}>
											{pagos?.data ? (pg ? <Tooltip title={`${numero(pg.pagos)} pagos · ${numero(pg.cuentas)} cuentas`}><span>{montoCompleto(pg.monto)}</span></Tooltip> : tenue(pesos(0))) : pagos?.error ? tenue() : tenue('Calculando…')}
										</TableCell>
										{incidenciasDe && a.le_tocaba > 0 ? <TableCell sx={celdaNumero}><Checadas gestor={g} lista={incidenciasDe.get(g.id_usuario)} onVer={() => setPanel(g)} /></TableCell> : <TableCell sx={{ ...celdaNumero, color: g.asignado && bajaChecada(a, d.umbrales) ? colores.aviso : a.le_tocaba ? colores.tinta : colores.texto2 }}>
											{a.le_tocaba ? `${numero(a.cumplio)} de ${numero(a.le_tocaba)}` : g.dias_trabajados ? `${numero(a.entro_trabajados)} de ${numero(g.dias_trabajados)}` : tenue()}
											{(a.le_tocaba > 0 || g.dias_trabajados > 0) && <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>días que {a.le_tocaba ? 'le tocaba' : 'trabajó'}</Box>}
										</TableCell>}
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</TableContainer>
				{panel && <PanelIncidencias gestor={panel} lista={incidenciasDe?.get(panel.id_usuario) ?? []} desde={desde} hasta={hasta} onCerrar={() => setPanel(null)} />}
				{otrosPagos.gestores > 0 && (
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 1.5 }}>
						Además, {montoCompleto(otrosPagos.monto)} de pagos válidos de {otrosPagos.gestores} {otrosPagos.gestores === 1 ? 'gestor que no aparece' : 'gestores que no aparecen'} en la tabla
						(visitaron antes del periodo o ya no están en este proceso): {otrosPagos.nombres}.
					</Typography>
				)}
				{lista.length > 15 && (
					<ButtonBase onClick={() => setVerTodos(!verTodos)} sx={{ mt: 1, ml: -1, color: colores.marino, fontSize: letra.apoyo, fontWeight: 500, px: 1, minHeight: 32, borderRadius: esquinas.control, '&:hover': { bgcolor: colores.accionSuave } }}>
						{verTodos ? 'Ver solo los primeros 15 ›' : `Ver todos (${lista.length}) ›`}
					</ButtonBase>
				)}
			</Seccion>

			{/* S22-a: mientras no sea obligatorio, solo se informa. Con la fecha capturada, la tabla cuenta únicamente los días en que a cada quien le tocaba checar. */}
			<Seccion id="titulo-asistencia" titulo="Asistencia" descripcion={exige ? `De los días en que le tocaba checar a cada gestor asignado a este proceso.${d.checar.texto ? ` ${d.checar.texto}` : ''}` : `Qué días hábiles checaron entrada y salida los gestores asignados a este proceso. ${d.checar.texto}`}>
				<TableContainer sx={tablaAlFinal}>
					<Table size="small" aria-label="Asistencia por gestor" sx={{ minWidth: 640, ...compacta }}>
						<TableHead>
							<TableRow>
								<TableCell sx={fijaIzquierdaEncabezado}>Gestor</TableCell>
								{(exige ? ['Le tocaba checar', 'Checó entrada', 'No checó entrada', 'Le faltó la salida', '% de entradas'] : ['Checó entrada', 'Checó entrada y salida', 'Sin salida', 'Visitas sin entrada']).map((x) => <TableCell key={x} sx={celdaNumero}>{x}</TableCell>)}
							</TableRow>
						</TableHead>
						<TableBody>
							{d.gestores.filter((g) => g.asignado).sort((a, b) => (a.asistencia.pct ?? 101) - (b.asistencia.pct ?? 101)).map((g) => {
								const a = g.asistencia
								const marca = (n, color) => ({ ...celdaNumero, color: n ? color : colores.tinta })
								return (
									<TableRow key={g.id_usuario} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, fontWeight: 500 }}>{g.nombre}</TableCell>
										{exige && !a.le_tocaba ? <TableCell colSpan={5} sx={{ color: colores.texto2 }}>No le tocaba checar en estos días</TableCell> : exige ? (
											<>
												<TableCell sx={celdaNumero}>{numero(a.le_tocaba)}</TableCell>
												<TableCell sx={celdaNumero}>{numero(a.cumplio)}</TableCell>
												<TableCell sx={marca(a.sin_asistencia, colores.error)}>
													{numero(a.sin_asistencia)}
													{a.falto_con_visitas > 0 && <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2 }}>{a.falto_con_visitas === a.sin_asistencia ? 'pero hizo visitas' : `en ${numero(a.falto_con_visitas)} hizo visitas`}</Box>}
												</TableCell>
												<TableCell sx={marca(a.falto_salida, colores.aviso)}>{numero(a.falto_salida)}</TableCell>
												<TableCell sx={marca(bajaChecada(a, d.umbrales), colores.aviso)}>{pctTexto(a.pct)}</TableCell>
											</>
										) : [a.con_entrada, a.completas, a.sin_salida, a.sin_entrada].map((n, k) => <TableCell key={k} sx={celdaNumero}>{numero(n)}</TableCell>)}
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</TableContainer>
			</Seccion>

			<Seccion id="titulo-distribuciones" titulo="Distribuciones" descripcion="Cuántas gestiones del periodo hay de cada tipo.">
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 4 }}>
					{DIMENSIONES.map((dim) => {
						const lista = (d.distribuciones[dim.clave] ?? []).slice(0, 10)
						return (
							<Box key={dim.clave} sx={{ minWidth: 0 }}>
								<Typography variant="h3" component="h3" sx={{ color: colores.tinta, mb: 1 }}>{dim.titulo}</Typography>
								{lista.length === 0 ? (
									<Typography sx={{ color: colores.texto3, fontSize: letra.apoyo }}>Sin datos en el periodo.</Typography>
								) : (
									<GraficaBarras horizontal etiqueta={dim.titulo} alto={Math.max(80, lista.length * 28 + 16)} categorias={lista.map((x) => x.valor)} serie={lista.map((x) => x.n)} nombreSerie="Gestiones" />
								)}
							</Box>
						)
					})}
					<Box sx={{ minWidth: 0 }}>
						<Typography variant="h3" component="h3" sx={{ color: colores.tinta, mb: 1 }}>Gestiones por hora del día</Typography>
						{horas.length === 0 ? (
							<Typography sx={{ color: colores.texto3, fontSize: letra.apoyo }}>Sin datos en el periodo.</Typography>
						) : (
							<GraficaBarras etiqueta="Gestiones por hora del día" alto={240} categorias={horas.map((x) => `${x.valor} h`)} serie={horas.map((x) => x.n)} nombreSerie="Gestiones" />
						)}
					</Box>
				</Box>
			</Seccion>

			<Seccion id="titulo-bateria" titulo="Batería" descripcion="Promedio de la batería del teléfono en la primera y la última visita de cada día.">
				{bateria.length === 0 ? (
					<Typography sx={{ color: colores.texto2 }}>Sin lecturas de batería en el periodo.</Typography>
				) : (
					<TableContainer sx={tablaAlFinal}>
						<Table size="small" aria-label="Batería por gestor" sx={{ minWidth: 560, ...compacta }}>
							<TableHead>
								<TableRow>
									<TableCell sx={fijaIzquierdaEncabezado}>Gestor</TableCell>
									<TableCell sx={celdaNumero}>Al empezar</TableCell>
									<TableCell sx={celdaNumero}>Al terminar</TableCell>
									<TableCell sx={celdaNumero}>Días que terminó con menos de 20%</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{bateria.map((b) => (
									<TableRow key={b.id} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, fontWeight: 500 }}>{b.nombre}</TableCell>
										<TableCell sx={celdaNumero}>{b.inicio === null ? tenue() : `${b.inicio}%`}</TableCell>
										<TableCell sx={{ ...celdaNumero, color: b.fin !== null && b.fin < 20 ? colores.error : colores.tinta }}>{b.fin === null ? tenue() : `${b.fin}%`}</TableCell>
										<TableCell sx={{ ...celdaNumero, color: b.bajos ? colores.error : colores.tinta }}>{numero(b.bajos)} de {numero(b.dias)}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				)}
			</Seccion>
		</>
	)
}
Contenido.propTypes = {
	puedeCompletar: PropTypes.bool,
	d: PropTypes.object.isRequired,
	pagos: PropTypes.object,
	dias: PropTypes.object.isRequired,
	pagosDe: PropTypes.instanceOf(Map).isRequired,
	incidenciasDe: PropTypes.instanceOf(Map), desde: PropTypes.string, hasta: PropTypes.string,
	verGestor: PropTypes.func.isRequired,
	verTodos: PropTypes.bool,
	setVerTodos: PropTypes.func.isRequired,
	soloIncompletas: PropTypes.bool,
	onIncompletas: PropTypes.func.isRequired,
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando el desempeño" sx={{ display: 'grid', gap: 2 }}>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(5, 1fr)' }, gap: 2 }}>
			{Array.from({ length: 5 }).map((_, k) => (
				<Tarjeta key={k}>
					<Skeleton height={44} width="60%" />
					<Skeleton width="80%" />
				</Tarjeta>
			))}
		</Box>
		<Tarjeta><Skeleton variant="rectangular" height={260} sx={{ borderRadius: esquinas.control }} /></Tarjeta>
		<Tarjeta>{Array.from({ length: 8 }).map((_, k) => <Skeleton key={k} height={32} />)}</Tarjeta>
	</Box>
)

export default Desempeno

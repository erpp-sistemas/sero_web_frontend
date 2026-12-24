// S08-e Tablero de Dirección (/tablero/direccion): todas las plazas. Plan: docs/sprints/S08-tableros-gerente-direccion-plan.md, 4.
// La dirección guarda lo elegido: ?desde=AAAA-MM&hasta=AAAA-MM (sin ellos, este mes), dias (los mismos para todas las plazas) y el panel abierto
// (panel=semaforo con plaza=<plaza>-<servicio>, o sin ella todas; panel=comision). ?y= es la posición de la página al salir hacia el Tablero de
// Gerente: al regresar se usa una vez y se quita.
import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, MenuItem, TextField, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../../tema/TemaSero'
import { colores, estiloPagina, letra } from '../../../tema/nombres'
import { tableroDireccionExcelRequest } from '../../../api/tableroDireccion'
import { setContexto } from '../../../features/contexto/contextoSlice'
import useDiasPagos from '../../../hooks/useDiasPagos'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { areaDePagina, guardarVolver } from '../../../hooks/volverTablero'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { Tarjeta } from '../../../components/piezas'
import { EncabezadoPagina, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { errorDescarga, fecha, guardarArchivo, mayuscula, moverMes, nombreMes, nombrePeriodo, numero, pct, pesos, plural, textoAdeudo } from '../gerente/comun'
import IndiceSecciones from '../gerente/IndiceSecciones'
import { Accion, Cambio, Cifra, EsqueletoCifra, EsqueletoFilas, Pill, Seccion } from '../gerente/piezas'
import useRegresarA from '../useRegresarA'
import { Capturar } from './Comision'
import Focos from './Focos'
import MasGente from './MasGente'
import { PanelComision, PanelSemaforo } from './Paneles'
import Plazas from './Plazas'
import Tendencia from './Tendencia'
import { mesesSinPorcentaje, textoSinPorcentaje } from './textoComision'
import useDireccion from './useDireccion'

const SECCIONES = [['focos', 'Focos rojos'], ['tendencia', 'Tendencia'], ['plazas', 'Plazas'], ['mas-gente', '¿Más gente?']]
const MESES_MAXIMO = 12
const REVISAR_CADA_MS = 20000 // mientras una plaza se prepara por primera vez
const esMes = (t) => (/^20\d{2}-(0[1-9]|1[0-2])$/.test(t ?? '') ? t : '')
const mesMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7)

const TableroDireccion = () => {
	const idUsuario = useSelector((s) => s.user.user_id)
	const asignado = useSelector((s) => s.user.place_service_process)
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const puedeVer = puede('tablero_direccion', 'read')
	const puedeGerente = puede('tablero_gerente', 'read')
	const [busqueda, setBusqueda] = useSearchParams()
	const { pathname, search } = useLocation()
	const navigate = useNavigate()
	const dispatch = useDispatch()
	const dias = useDiasPagos({ todas: true, activo: puedeVer })
	const cambiar = useCallback((cambios) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => { if (v) n.set(k, v); else n.delete(k) })
		return n
	}, { replace: true }), [setBusqueda])
	const caja = useRegresarA({ y: Number(busqueda.get('y')) || 0 }, () => cambiar({ y: '' }))

	const desde = esMes(busqueda.get('desde'))
	const hasta = esMes(busqueda.get('hasta')) || desde
	const clave = puedeVer && dias.dias ? [idUsuario, desde, hasta, dias.dias].join('|') : ''
	const ctx = useMemo(() => ({ desde, hasta, dias: dias.dias }), [desde, hasta, dias.dias])
	const t = useDireccion(ctx, clave)
	const d = t.data

	// --- Periodo
	const mesHoy = d?.hoy.slice(0, 7) ?? mesMexico()
	const atajos = [
		{ clave: 'mes', texto: 'Este mes', desde: '', hasta: '' },
		{ clave: 'anterior', texto: 'Mes pasado', desde: moverMes(mesHoy, -1), hasta: moverMes(mesHoy, -1) },
		{ clave: 'tres', texto: 'Últimos 3 meses', desde: moverMes(mesHoy, -2), hasta: mesHoy },
		{ clave: 'anio', texto: 'Este año', desde: `${mesHoy.slice(0, 4)}-01`, hasta: mesHoy },
	]
	const atajo = !desde || (desde === mesHoy && hasta === mesHoy) ? 'mes' : atajos.find((a) => a.desde === desde && a.hasta === hasta)?.clave ?? 'otro'
	const [eligiendo, setEligiendo] = useState(false)
	const elegirMeses = eligiendo || atajo === 'otro'
	const meses = Array.from({ length: 24 }, (_, i) => moverMes(mesHoy, -i))
	const ponerMeses = (a, b) => {
		// Si el rango queda al revés o pasa de 12 meses, se mueve el otro extremo.
		const movioInicio = a !== (desde || mesHoy)
		if (a > b) { if (movioInicio) b = a; else a = b }
		if (b > moverMes(a, MESES_MAXIMO - 1)) { if (movioInicio) b = moverMes(a, MESES_MAXIMO - 1); else a = moverMes(b, 1 - MESES_MAXIMO) }
		cambiar({ desde: a, hasta: b })
	}

	// Antes de salir se deja en la dirección todo lo que se ve; volver = de qué paso es el «‹ Volver al Tablero de Dirección» (hooks/volverTablero).
	const salir = (volver) => {
		const q = new URLSearchParams(search)
		q.set('dias', String(dias.dias))
		const area = areaDePagina()
		q.set('y', String(Math.round(area?.scrollTop ?? 0)))
		const url = `${pathname}?${q}`
		guardarVolver({ url, nombre: 'Tablero de Dirección' }, volver)
		navigate(url, { replace: true })
		return (destino) => {
			navigate(destino)
			if (area) area.scrollTop = 0
		}
	}
	const capturarComision = d?.puede_capturar_comision && puede('plazas', 'read') ? (p) => salir('tablero')(`/plazas-servicios?plaza=${p.id_plaza}&comision=${p.id_servicio}`) : null

	// --- Ir al Tablero de Gerente de una plaza (null = no se puede: sin permiso o la persona no tiene asignada esa plaza y servicio, que es lo que
	// ofrece el selector de la barra superior).
	const abrirGerente = (p) => {
		const suya = asignado?.find?.((x) => x.id_plaza === p.id_plaza)?.servicios?.some((s) => s.id_servicio === p.id_servicio)
		if (!puedeGerente || p.estado !== 'ok' || !suya) return null
		return (seccion = '') => {
			const ir = salir('direccion')
			dispatch(setContexto({ id_plaza: p.id_plaza, id_servicio: p.id_servicio }))
			const g = new URLSearchParams()
			if (desde) { g.set('desde', desde); g.set('hasta', hasta) }
			g.set('dias', String(dias.dias))
			if (seccion) g.set('seccion', seccion)
			ir(`/tablero/gerente?${g}`)
		}
	}

	const [bajando, setBajando] = useState(false)
	const [errorExcel, setErrorExcel] = useState('')
	const descargar = async () => {
		setBajando(true)
		setErrorExcel('')
		try { guardarArchivo(await tableroDireccionExcelRequest(ctx), `tablero-direccion-${d.periodo.mes_desde}-a-${d.periodo.mes_hasta}-${dias.dias}-dias.xlsx`) } catch (e) { setErrorExcel(await errorDescarga(e)) } finally { setBajando(false) }
	}

	const panel = ['semaforo', 'comision'].includes(busqueda.get('panel')) ? busqueda.get('panel') : ''
	const cerrarPanel = () => cambiar({ panel: '', plaza: '' })
	const verSemaforo = (plaza = '') => cambiar({ panel: 'semaforo', plaza })
	const listas = d?.plazas.filter((p) => p.estado === 'ok') ?? []
	const dePanel = listas.find((p) => `${p.id_plaza}-${p.id_servicio}` === busqueda.get('plaza')) ?? null
	const preparando = d?.plazas.some((p) => p.estado === 'preparando')
	const { recargar } = t
	useEffect(() => {
		if (!preparando) return undefined
		const reloj = setInterval(recargar, REVISAR_CADA_MS)
		return () => clearInterval(reloj)
	}, [preparando, recargar])

	let contenido = null
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso al tablero de Dirección" descripcion="Pide a un administrador el permiso “Dirección (beta) · Ver”." />
	else if (dias.error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo abrir el tablero" descripcion={dias.error} accion={<Button variant="outlined" onClick={dias.reintentar}>Reintentar</Button>} />
	else if (t.error && !t.actual) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar el tablero" descripcion={t.error} accion={<Button variant="outlined" onClick={t.recargar} disabled={t.cargando}>Reintentar</Button>} />
	else if (!d) contenido = <Esqueleto />
	else if (!d.plazas.length && !d.sin_conectar.length) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="No tienes plazas asignadas" descripcion="Pide a un administrador que te asigne al menos una." />
	else {
		const contra = d.pagos.contra
		contenido = (
			<Box aria-busy={!t.actual} sx={{ opacity: t.actual ? 1 : 0.45, transition: 'opacity 150ms', pointerEvents: t.actual ? 'auto' : 'none' }}>
				{listas.length > 0 && <IndiceSecciones secciones={SECCIONES} />}
				{listas.length > 0 && <Cifras d={d} contra={contra} onCapturar={capturarComision} verComision={() => cambiar({ panel: 'comision', plaza: '' })} verSemaforo={() => verSemaforo()} />}
				{listas.length > 0 && <Focos plazas={listas} abrirGerente={abrirGerente} />}
				{listas.length > 0 && <Tendencia d={d} />}
				<Plazas d={d} contra={contra} abrirGerente={abrirGerente} verSemaforo={verSemaforo} onCapturar={capturarComision} onReintentar={t.recargar} />
				{listas.length > 0 && <MasGente d={d} plazas={listas} />}
				{listas.length > 0 && <Actualizado plazas={listas} />}
				{panel === 'semaforo' && listas.length > 0 && <PanelSemaforo d={d} plaza={dePanel} abrir={dePanel ? abrirGerente(dePanel) : null} onCerrar={cerrarPanel} />}
				{panel === 'comision' && d.ve_comision && listas.length > 0 && <PanelComision d={d} plazas={listas} onCapturar={capturarComision} onCerrar={cerrarPanel} />}
			</Box>
		)
	}

	return (
		<TemaSero>
			<Box ref={caja} sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Tableros · beta" titulo="Dirección" descripcion="Cuánta comisión se espera, qué plaza va bien o mal y si conviene más gente."
					acciones={puede('tablero_direccion', 'export') && listas.length > 0 ? <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={descargar} disabled={bajando || !t.actual}>{bajando ? 'Preparando…' : 'Descargar'}</Button> : null} />
				{errorExcel && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorExcel('')}>{errorExcel}</Alert>}
				{puedeVer && !dias.error && (
					<Tarjeta sx={{ mb: 2, py: { xs: 1.5, md: 1.75 }, display: 'grid', gap: 2 }}>
						<Box role="group" aria-label="Periodo" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
							{atajos.map((a) => <Pill key={a.clave} activo={atajo === a.clave && !eligiendo} onClick={() => { setEligiendo(false); cambiar({ desde: a.desde, hasta: a.hasta }) }}>{a.texto}</Pill>)}
							<Pill activo={elegirMeses} onClick={() => setEligiendo(true)}>Elegir meses</Pill>
							{elegirMeses && [['Desde', desde || mesHoy, (v) => ponerMeses(v, hasta || mesHoy)], ['Hasta', hasta || mesHoy, (v) => ponerMeses(desde || mesHoy, v)]].map(([texto, valor, poner]) => (
								<TextField key={texto} select size="small" label={texto} value={valor} onChange={(e) => poner(e.target.value)} sx={{ minWidth: 170 }}>{[...new Set([...meses, valor])].map((m) => <MenuItem key={m} value={m}>{nombreMes(m, true)}</MenuItem>)}</TextField>
							))}
							{d && t.actual && <Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{fecha(d.periodo.desde)} – {fecha(d.periodo.hasta)}</Typography>}
						</Box>
						<SelectorDias preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton etiqueta="Días válidos después de la visita (todas las plazas)" />
					</Tarjeta>
				)}
				{contenido}
			</Box>
		</TemaSero>
	)
}

// Cinco cifras: en pantalla ancha, dos arriba y tres abajo; en mediana, de dos en dos y la última a todo lo ancho. Sin la comisión, cuatro.
const CIFRAS = { display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }
const CINCO_CIFRAS = {
	...CIFRAS, '& > :last-child': { gridColumn: { sm: 'span 2' } },
	'@media (min-width: 1240px)': { gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', '& > *': { gridColumn: 'span 2' }, '& > :nth-of-type(-n + 2)': { gridColumn: 'span 3' } },
}
const CUATRO_CIFRAS = { ...CIFRAS, '@media (min-width: 1440px)': { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' } }

// Nunca un $0.00 por falta de pagos: el servidor manda el último mes que sí tiene y aquí se dice de cuál es.
const Cifras = ({ d, contra, onCapturar, verComision, verSemaforo }) => {
	const { total: s, pagos } = d
	const mes = pagos.otro_mes ? ` de ${nombreMes(pagos.periodo.mes_hasta, true)}` : ''
	const sin = d.plazas.filter((p) => p.estado === 'sin_datos').map((p) => p.nombre)
	const hay = s.pagos > 0
	const listas = d.plazas.filter((p) => p.estado === 'ok')
	const con = listas.filter((p) => p.comision)
	const origenes = [...new Set(con.map((p) => p.comision.origen))]
	const falta = listas.find((p) => !p.comision)
	return (
		<Box component="section" aria-label="Cifras principales">
			<Box sx={d.ve_comision ? CINCO_CIFRAS : CUATRO_CIFRAS}>
				<Cifra valor={hay ? pesos(s.monto) : 'Sin pagos'} etiqueta={`Pagos válidos${mes}`}
					detalle={hay ? <>{pagos.otro_mes && <>{mayuscula(nombrePeriodo(d.periodo))} aún sin pagos cargados<br /></>}{plural(s.validos, 'pago', 'pagos')} de {numero(s.pagos)} cargados<br /><Cambio actual={s.monto} anterior={s.anterior.monto} contra={contra} dinero sinAntes="Sin pagos en el periodo anterior" /></> : `No hay pagos cargados de ${nombrePeriodo(d.periodo)} ni antes`} />
				{d.ve_comision && (
					<Cifra valor={!s.comision ? <Box component="span" sx={{ display: 'block', fontSize: letra.seccion, fontWeight: 400, lineHeight: 1.35, letterSpacing: 0, color: colores.texto2 }}>{textoSinPorcentaje(listas.length === 1 ? falta : null, d.comision_falla)}</Box> : hay ? pesos(s.comision.comision) : '—'} etiqueta={`Comisión estimada${mes}, sin IVA`}
						detalle={<>{s.comision && hay && <>IVA aparte: {pesos(s.comision.iva)}<br /></>}{s.comision && <>{origenes.length === 1 ? origenes[0] : 'Con el porcentaje capturado de cada plaza'}<br /></>}{s.comision && s.sin_porcentaje.length > 0 && <>No incluye {s.sin_porcentaje.join(', ')}: sin porcentaje capturado<br /></>}
							{con.map((p) => mesesSinPorcentaje(p.comision)).some(Boolean) && <>{con.length === 1 ? mesesSinPorcentaje(con[0].comision) : `Con meses sin porcentaje capturado, que no entran: ${s.con_meses_sin_porcentaje.join(', ')}`}<br /></>}
							{!s.comision && !d.comision_falla && (listas.length === 1 ? <Capturar p={falta} onCapturar={onCapturar} /> : <Accion onClick={verComision}>Ver por plaza ›</Accion>)}{s.comision && hay && <Accion onClick={verComision}>Ver por plaza ›</Accion>}</>} />
				)}
				<Cifra valor={hay ? pesos(s.reportado) : 'Sin pagos'} etiqueta={`Recaudación reportada${mes}`} detalle={hay ? `${pct(s.pct_valido)} es válida` : null} />
				<Cifra valor={pct(s.cartera.pct)} etiqueta="Cartera con gestión válida vigente, hoy" detalle={<>{numero(s.cartera.vigentes)} de {plural(s.cartera.cuentas, 'cuenta', 'cuentas')}<br /><Accion onClick={verSemaforo}>Ver por color ›</Accion></>} />
				<Cifra valor={s.adeudo.mes ? pesos(s.adeudo.total) : 'Sin adeudo'} etiqueta="Adeudo de la cartera" detalle={<>{textoAdeudo(s.adeudo)}{s.adeudo.sin.length > 0 && <><br />No incluye {s.adeudo.sin.join(', ')}: no tiene adeudo de ese mes.</>}</>} />
			</Box>
			{sin.length > 0 && <Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.aviso, mt: 2 }}>Estas cifras no incluyen {sin.join(', ')}: no se {sin.length === 1 ? 'pudo leer' : 'pudieron leer'}.</Typography>}
		</Box>
	)
}
Cifras.propTypes = { d: PropTypes.object.isRequired, contra: PropTypes.string, onCapturar: PropTypes.func, verComision: PropTypes.func.isRequired, verSemaforo: PropTypes.func.isRequired }

const Actualizado = ({ plazas }) => {
	const hace = plazas.map((p) => p.actualizado_hace_min).filter((n) => n !== null && n !== undefined)
	return hace.length ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 2 }}>Actualizado hace {plural(Math.max(...hace), 'minuto', 'minutos')}.</Typography> : null
}
Actualizado.propTypes = { plazas: PropTypes.array.isRequired }

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando el tablero">
		<Box sx={CINCO_CIFRAS}>
			{[0, 1, 2, 3, 4].map((i) => <EsqueletoCifra key={i} />)}
		</Box>
		<Seccion id="focos" titulo="Focos rojos"><EsqueletoFilas filas={3} /></Seccion>
		<Seccion id="plazas" titulo="Plazas"><EsqueletoFilas filas={3} /></Seccion>
	</Box>
)

export default TableroDireccion

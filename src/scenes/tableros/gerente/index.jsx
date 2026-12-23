// S08-b, c y d Tablero de Gerente (/tablero/gerente). Plan: docs/sprints/S08-tableros-gerente-direccion-plan.md
// La dirección guarda todo lo elegido: ?desde=AAAA-MM&hasta=AAAA-MM (sin ellos, este mes), proceso, dias; grupo y gente=todos (Gente); color, orden,
// busca, chicas, tpag y fecha, la de referencia del semáforo (Territorio; sin ella, hoy); y el panel abierto: lista=1 con colonia, estado (un color) y pag, o panel=incompletas|esperan|fuera|gestor con
// gestor, dia y todos. ?y= es la posición de la página al salir por un enlace (useEnlaces): al regresar se usa una vez y se quita.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { Box, Button, MenuItem, Skeleton, TextField, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../../tema/TemaSero'
import { colores } from '../../../tema/seroTheme'
import useContexto from '../../../hooks/useContexto'
import useDiasPagos from '../../../hooks/useDiasPagos'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { areaDePagina } from '../../../hooks/volverTablero'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { EncabezadoPagina, EstadoPantalla, EsqueletoTabla } from '../../usuarios/componentes/comunes'
import Evidencia from './Evidencia'
import Gente from './Gente'
import IndiceSecciones from './IndiceSecciones'
import PagosPorMes from './PagosPorMes'
import PanelCuentas, { DescargaGrande } from './PanelCuentas'
import PanelFuera from './PanelFuera'
import PanelVisitas from './PanelVisitas'
import QueHacer from './QueHacer'
import { tareasDe } from './tareas'
import Territorio from './Territorio'
import useDescargaGrande from './useDescargaGrande'
import useEnlaces from './useEnlaces'
import useParte from './useParte'
import { ORDEN_SEMAFORO, fecha, irASeccion, mayuscula, moverMes, nombreMes, nombrePeriodo, numero, pct, pesos, plural } from './comun'
import { Cambio, Cifra, Parte, Pill, Seccion } from './piezas'

const MESES_MAXIMO = 12
const PANELES = ['incompletas', 'esperan', 'fuera', 'gestor']
const REVISAR_CADA_MS = 20000 // mientras se preparan los datos por primera vez
const esMes = (t) => (/^20\d{2}-(0[1-9]|1[0-2])$/.test(t ?? '') ? t : '')
const diaMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const esDia = (t) => (/^20\d{2}-\d{2}-\d{2}$/.test(t ?? '') && !Number.isNaN(Date.parse(`${t}T00:00:00Z`)) ? t : '')

// Al regresar (?y=) la página vuelve a donde estaba en cuanto hay alto suficiente. Si la persona ya se mueve sola, se deja en paz.
const useRegresarA = (y, quitar) => {
	const caja = useRef(null)
	useEffect(() => {
		const area = areaDePagina()
		if (!y || !area || !caja.current) return undefined
		let fin = null
		const terminar = () => { observador.disconnect(); clearTimeout(limite); ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((e) => window.removeEventListener(e, terminar)); clearTimeout(fin); quitar() }
		const intentar = () => {
			if (area.scrollHeight - area.clientHeight < y) return
			area.scrollTop = y
			clearTimeout(fin)
			fin = setTimeout(terminar, 700) // lo que termine de cargar arriba todavía puede moverla
		}
		const observador = new ResizeObserver(intentar)
		const limite = setTimeout(terminar, 20000)
		observador.observe(caja.current)
		;['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((e) => window.addEventListener(e, terminar, { passive: true }))
		intentar()
		return () => { observador.disconnect(); clearTimeout(limite); clearTimeout(fin); ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((e) => window.removeEventListener(e, terminar)) }
	}, [y]) // eslint-disable-line react-hooks/exhaustive-deps
	return caja
}

const TableroGerente = () => {
	const idUsuario = useSelector((s) => s.user.user_id)
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const idPlaza = plaza?.id_plaza
	const idServicio = servicio?.id_servicio
	const puedeVer = puede('tablero_gerente', 'read')
	const [busqueda, setBusqueda] = useSearchParams()
	const dias = useDiasPagos({ idPlaza, idServicio, activo: puedeVer })
	const cambiar = useCallback((cambios) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => { if (v) n.set(k, v); else n.delete(k) })
		return n
	}, { replace: true }), [setBusqueda])

	const desde = esMes(busqueda.get('desde'))
	const hasta = esMes(busqueda.get('hasta')) || desde
	// Un proceso de otro servicio (al cambiar el selector de arriba) ya no aplica.
	const pedido = Number(busqueda.get('proceso')) || null
	const idProceso = servicio?.procesos?.some((p) => p.id_proceso === pedido) ? pedido : null
	const color = ORDEN_SEMAFORO.includes(busqueda.get('color')) ? busqueda.get('color') : ''
	const colonia = busqueda.get('colonia') ?? ''
	const estado = ORDEN_SEMAFORO.includes(busqueda.get('estado')) ? busqueda.get('estado') : ''
	const abierta = busqueda.get('lista') === '1' && Boolean(colonia || estado)
	const pagina = Number(busqueda.get('pag')) || 1
	const gestorPanel = Number(busqueda.get('gestor')) || null
	const panel = !abierta && PANELES.includes(busqueda.get('panel')) && (busqueda.get('panel') !== 'gestor' || gestorPanel) ? busqueda.get('panel') : ''
	const diaPanel = gestorPanel && /^20\d{2}-\d{2}-\d{2}$/.test(busqueda.get('dia') ?? '') ? busqueda.get('dia') : ''
	const vista = useMemo(() => ({ orden: busqueda.get('orden') ?? '', busca: busqueda.get('busca') ?? '', chicas: busqueda.get('chicas') === '1', pagina: Number(busqueda.get('tpag')) || 1 }), [busqueda])
	const ponerVista = (v) => cambiar({ ...('orden' in v ? { orden: v.orden } : {}), ...('busca' in v ? { busca: v.busca } : {}), ...('chicas' in v ? { chicas: v.chicas ? '1' : '' } : {}), ...('pagina' in v ? { tpag: v.pagina > 1 ? String(v.pagina) : '' } : {}) })
	const caja = useRegresarA(Number(busqueda.get('y')) || 0, () => cambiar({ y: '' }))
	const grande = useDescargaGrande()

	const base = puedeVer && idPlaza && idServicio ? `${idPlaza}|${idServicio}` : ''
	const clave = base && dias.dias && dias.clave === base ? [idUsuario, base, idProceso ?? '', desde, hasta, dias.dias].join('|') : ''
	const ctx = useMemo(() => ({ idPlaza, idServicio, idProceso, desde, hasta, dias: dias.dias }), [idPlaza, idServicio, idProceso, desde, hasta, dias.dias])
	const resumen = useParte('resumen', ctx, clave, base)
	const gente = useParte('gente', ctx, clave, base)
	const evidencia = useParte('evidencia', ctx, clave, base)

	const r = resumen.data
	// Semáforo: a hoy o a la fecha elegida (nunca futura). "Qué hacer" siempre usa el de hoy: con otra fecha se pide aparte.
	const hoy = r?.hoy ?? diaMexico()
	const pedida = esDia(busqueda.get('fecha'))
	const fechaRef = pedida && pedida < hoy ? pedida : ''
	const ctxSemaforo = useMemo(() => ({ ...ctx, fecha: fechaRef, hoy }), [ctx, fechaRef, hoy])
	const claveSemaforo = clave && fechaRef ? `${clave}|${fechaRef}` : clave
	const territorio = useParte('territorio', ctxSemaforo, claveSemaforo, base)
	const deHoy = useParte('territorio', ctx, fechaRef ? clave : '', base)
	const territorioHoy = fechaRef ? deHoy : territorio
	const idProcesoOperacion = idProceso ?? gente.data?.id_proceso_principal ?? r?.procesos[0]?.id_proceso ?? null
	const enlaces = useEnlaces({ idPlaza, idServicio, procesos: r?.procesos.map((p) => p.id_proceso), idProcesoOperacion, dias: dias.dias, periodo: r?.periodo, hoy: r?.hoy })

	// --- Periodo
	const mesHoy = hoy.slice(0, 7)
	const atajos = [
		{ clave: 'mes', texto: 'Este mes', desde: '', hasta: '' },
		{ clave: 'anterior', texto: 'Mes pasado', desde: moverMes(mesHoy, -1), hasta: moverMes(mesHoy, -1) },
		{ clave: 'tres', texto: 'Últimos 3 meses', desde: moverMes(mesHoy, -2), hasta: mesHoy },
	]
	const atajo = !desde || (desde === mesHoy && hasta === mesHoy) ? 'mes' : atajos.find((a) => a.desde === desde && a.hasta === hasta)?.clave ?? 'otro'
	const [eligiendo, setEligiendo] = useState(false)
	const elegirMeses = eligiendo || atajo === 'otro'
	const meses = Array.from({ length: 24 }, (_, i) => moverMes(mesHoy, -i))
	const ponerMeses = (d, h) => {
		// Si el rango queda al revés o pasa de 12 meses, se mueve el otro extremo.
		let [a, b] = [d, h]
		if (a > b) { if (d !== desde) b = a; else a = b }
		if (b > moverMes(a, MESES_MAXIMO - 1)) { if (d !== desde) b = moverMes(a, MESES_MAXIMO - 1); else a = moverMes(b, 1 - MESES_MAXIMO) }
		cambiar({ desde: a, hasta: b })
	}
	const contra = r ? (r.periodo.parcial ? `${nombrePeriodo(r.periodo.anterior.mes_desde ? { ...r.periodo.anterior, meses: r.periodo.meses } : r.periodo)} al mismo día` : nombrePeriodo({ ...r.periodo.anterior, meses: r.periodo.meses })) : ''

	const verGente = (grupo) => {
		cambiar({ grupo })
		irASeccion('gente')
	}
	const SIN_PANEL = { lista: '', colonia: '', estado: '', pag: '', panel: '', gestor: '', dia: '', todos: '' }
	const abrirLista = (f) => cambiar({ ...SIN_PANEL, lista: '1', colonia: f.colonia ?? '', estado: f.color ?? '', ...(f.hoy ? { fecha: '' } : {}) })
	const verVisitas = (que) => cambiar({ ...SIN_PANEL, panel: que })
	const verGestor = (id) => cambiar({ ...SIN_PANEL, panel: 'gestor', gestor: String(id) })
	const cerrarPanel = () => cambiar(SIN_PANEL)
	const filtroLista = useMemo(() => ({ ...(colonia ? { colonia } : {}), ...(estado ? { color: estado } : {}) }), [colonia, estado])

	const partes = [resumen, gente, territorioHoy, evidencia]
	const tareas = tareasDe({ resumen: r, gente: gente.data, territorio: territorioHoy.actual ? territorioHoy.data : null, evidencia: evidencia.data, enlaces, abrirLista, verGente, verVisitas })
	const fallo = partes.find((p) => p.error && [403, 409].includes(p.error.status))?.error
	const preparando = fallo?.codigo === 'preparando'
	const recargarTodo = useRef(null)
	recargarTodo.current = () => [...partes, ...(fechaRef ? [territorio] : [])].forEach((p) => p.recargar())
	useEffect(() => {
		if (!preparando) return undefined
		const t = setInterval(() => recargarTodo.current(), REVISAR_CADA_MS)
		return () => clearInterval(t)
	}, [preparando])

	let contenido = null
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso al tablero de Gerente" descripcion="Pide a un administrador el permiso “Gerente (beta) · Ver”." />
	else if (!base) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior." />
	else if (preparando) contenido = <EstadoPantalla icono={HourglassEmptyIcon} titulo="Estamos preparando los datos" descripcion="Es la primera vez que se abre este servicio. Tarda unos minutos y esta pantalla se actualiza sola." accion={<Button variant="outlined" onClick={() => recargarTodo.current()}>Revisar ahora</Button>} />
	else if (fallo) {
		contenido = (
			<EstadoPantalla icono={fallo.status === 409 ? PlaceOutlinedIcon : LockOutlinedIcon}
				titulo={fallo.codigo === 'plaza_no_disponible' ? 'El tablero aún no está disponible en esta plaza' : fallo.codigo === 'sin_padron' ? 'Este servicio todavía no tiene cuentas' : 'No tienes acceso'}
				descripcion={fallo.codigo ? `${fallo.mensaje} Elige otra plaza o servicio arriba.` : fallo.mensaje} />
		)
	} else {
		contenido = (
			<>
				<IndiceSecciones />
				<Parte parte={resumen} nombre="las cifras principales" esqueleto={<EsqueletoCifras />}>
					{(d) => (
						<Box component="section" aria-label="Cifras principales" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(260px, 1.5fr) repeat(3, minmax(0, 1fr))' }, columnGap: 4, rowGap: 3 }}>
							<CifraPagos d={d} contra={contra} />
							<Cifra valor={numero(d.cartera.visitadas)} etiqueta="Cuentas visitadas" detalle={<>{pct(d.cartera.pct)} de las {numero(d.cartera.cuentas)} de la cartera<br />{plural(d.visitas.visitas, 'visita', 'visitas')} · <Cambio actual={d.visitas.visitas} anterior={d.visitas.anterior.visitas} contra={contra} sinAntes="sin visitas en el periodo anterior" /></>} />
							<Cifra valor={pct(d.visitas.pct_completas)} etiqueta="Visitas completas" detalle={<>{plural(d.visitas.incompletas, 'incompleta', 'incompletas')}{d.visitas.por_sincronizar ? ` · ${numero(d.visitas.por_sincronizar)} esperan fotos` : ''}{d.visitas.anterior.pct_completas !== null && d.visitas.pct_completas !== null && <><br /><Cambio actual={d.visitas.pct_completas} anterior={d.visitas.anterior.pct_completas} contra={contra} puntos /></>}</>} />
							<Cifra valor={numero(d.gestores.en_campo)} etiqueta="Gestores en campo" detalle={<>{plural(d.gestores.asignados, 'asignado', 'asignados')} hoy<br />{d.gestores.anterior ? `${numero(d.gestores.anterior)} en ${contra}` : 'Nadie en el periodo anterior'}</>} />
						</Box>
					)}
				</Parte>
				<QueHacer tareas={tareas} cargando={!tareas.length && partes.some((p) => !p.data && !p.error)} conError={partes.some((p) => p.error)} />
				<Parte parte={resumen} nombre="los pagos por mes" esqueleto={<Seccion id="pagos" titulo="Pagos válidos por mes"><Skeleton variant="rounded" height={280} /></Seccion>}>{(d) => <PagosPorMes d={d} enlaces={enlaces} />}</Parte>
				<Parte parte={gente} nombre="la gente" esqueleto={<Seccion id="gente" titulo="Gente"><EsqueletoTabla columnas={6} filas={6} /></Seccion>}>{(d) => <Gente d={d} filtro={busqueda.get('grupo') ?? ''} onFiltro={(g) => cambiar({ grupo: g })} todos={busqueda.get('gente') === 'todos'} onTodos={(v) => cambiar({ gente: v ? 'todos' : '' })} inactivos={busqueda.get('inactivos') === '1'} onInactivos={(v) => cambiar({ inactivos: v ? '1' : '' })} verGestor={verGestor} verUsuarios={enlaces.usuarios} />}</Parte>
				<Territorio parte={territorio} ctx={ctxSemaforo} fechaRef={fechaRef || hoy} hoy={hoy} onFecha={(f) => cambiar({ fecha: f, tpag: '', pag: '' })} dias={dias.dias} color={color} colonia={abierta ? colonia : ''} onColor={(c) => cambiar({ color: c, tpag: '' })}
					abrirLista={abrirLista} verFuera={() => cambiar({ ...SIN_PANEL, panel: 'fuera' })} claveEncuadre={base} vista={vista} onVista={ponerVista} puedeExportar={puede('tablero_gerente', 'export')} grande={grande} />
				<Parte parte={evidencia} nombre="la calidad de evidencia" esqueleto={<Seccion id="evidencia" titulo="Calidad de evidencia"><EsqueletoTabla columnas={3} filas={5} /></Seccion>}>
					{(d) => <Evidencia d={d} enlaces={enlaces} verVisitas={verVisitas} contra={contra} />}
				</Parte>
				{r && r.actualizado_hace_min !== null && r.actualizado_hace_min !== undefined && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 4 }}>Actualizado hace {plural(r.actualizado_hace_min, 'minuto', 'minutos')}.</Typography>}
				{abierta && clave && <PanelCuentas filtro={filtroLista} pagina={pagina} onPagina={(p) => cambiar({ pag: p > 1 ? String(p) : '' })} ctx={ctxSemaforo} clave={claveSemaforo} d={territorio.data} onFiltro={abrirLista} onCerrar={cerrarPanel} puedeExportar={puede('tablero_gerente', 'export')} grande={grande} enlaces={enlaces} />}
				{panel === 'fuera' && clave && <PanelFuera ctx={ctxSemaforo} clave={claveSemaforo} onCerrar={cerrarPanel} puedeExportar={puede('tablero_gerente', 'export')} />}
				{panel && panel !== 'fuera' && clave && <PanelVisitas que={panel} idGestor={gestorPanel} dia={diaPanel} todos={busqueda.get('todos') === '1'} ctx={ctx} clave={clave} periodo={r?.periodo} onCambiar={cambiar} onCerrar={cerrarPanel} enlaces={enlaces} />}
				{!abierta && grande.d && <Box sx={{ position: 'fixed', right: 24, bottom: 24, zIndex: 10, width: 360, maxWidth: 'calc(100vw - 48px)', bgcolor: colores.blanco, border: `1px solid ${colores.linea}`, borderRadius: '4px', px: 2, pb: 2, pt: 0.5 }}><DescargaGrande grande={grande} /></Box>}
			</>
		)
	}

	return (
		<TemaSero>
			<Box ref={caja} sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina eyebrow="Tableros · beta" titulo="Gerente" descripcion="Cómo va el servicio, quién necesita apoyo y a dónde mandar a la gente." />
				{puedeVer && base && !fallo && (
					<Box sx={{ mb: 4, display: 'grid', gap: 2 }}>
						<Box role="group" aria-label="Periodo" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
							{atajos.map((a) => <Pill key={a.clave} activo={atajo === a.clave && !eligiendo} onClick={() => { setEligiendo(false); cambiar({ desde: a.desde, hasta: a.hasta }) }}>{a.texto}</Pill>)}
							<Pill activo={elegirMeses} onClick={() => setEligiendo(true)}>Elegir meses</Pill>
							{elegirMeses && (
								<>
									<TextField select size="small" label="Desde" value={desde || mesHoy} onChange={(e) => ponerMeses(e.target.value, hasta || mesHoy)} sx={{ minWidth: 170 }}>{[...new Set([...meses, desde || mesHoy])].map((m) => <MenuItem key={m} value={m}>{nombreMes(m, true)}</MenuItem>)}</TextField>
									<TextField select size="small" label="Hasta" value={hasta || mesHoy} onChange={(e) => ponerMeses(desde || mesHoy, e.target.value)} sx={{ minWidth: 170 }}>{[...new Set([...meses, hasta || mesHoy])].map((m) => <MenuItem key={m} value={m}>{nombreMes(m, true)}</MenuItem>)}</TextField>
								</>
							)}
							{r && resumen.actual && <Typography component="span" sx={{ fontSize: 13, color: colores.texto3, ml: 1 }}>{fecha(r.periodo.desde)} – {fecha(r.periodo.hasta)}</Typography>}
						</Box>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, alignItems: 'flex-end' }}>
							{servicio.procesos?.length > 1 && (
								<TextField select size="small" label="Proceso" value={idProceso ?? 'todos'} onChange={(e) => cambiar({ proceso: e.target.value === 'todos' ? '' : String(e.target.value) })} sx={{ minWidth: 220 }}>
									<MenuItem value="todos">Todos los procesos</MenuItem>
									{servicio.procesos.map((p) => <MenuItem key={p.id_proceso} value={p.id_proceso}>{p.nombre_proceso}</MenuItem>)}
								</TextField>
							)}
							<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton etiqueta="Días válidos después de la visita (todo el tablero)" />
						</Box>
						{idProceso && <Typography sx={{ fontSize: 13, color: colores.texto2 }}>El proceso filtra visitas y gente; pagos y semáforo son de todo el servicio.</Typography>}
					</Box>
				)}
				{dias.error && puedeVer && base ? <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo abrir el tablero" descripcion={dias.error} accion={<Button variant="outlined" onClick={dias.reintentar}>Reintentar</Button>} /> : contenido}
			</Box>
		</TemaSero>
	)
}

// La primera cifra nunca es $0.00 por falta de pagos: enseña el último mes que sí tiene y dice que el periodo aún no los trae.
const CifraPagos = ({ d, contra }) => {
	const p = d.pagos
	const sx = { gridColumn: { xs: 'span 2', lg: 'auto' } }
	if (p.pagos > 0) {
		return (
			<Cifra sx={sx} valor={d.ve_dinero ? pesos(p.monto) : numero(p.validos)} etiqueta="Pagos válidos"
				detalle={<>{d.ve_dinero && <>{plural(p.validos, 'pago', 'pagos')} de {numero(p.pagos)} cargados<br /></>}<Cambio actual={d.ve_dinero ? p.monto : p.validos} anterior={d.ve_dinero ? p.anterior.monto : p.anterior.validos} contra={contra} dinero={d.ve_dinero} sinAntes="Sin pagos en el periodo anterior" /></>} />
		)
	}
	const u = p.ultimo_mes
	const nota = `${mayuscula(nombrePeriodo(d.periodo))} aún sin pagos cargados${u ? ` · último pago del ${fecha(u.ultimo_pago)}` : ''}`
	if (!u) return <Cifra sx={sx} valor="Sin pagos" etiqueta="Pagos válidos" detalle={nota} />
	return <Cifra sx={sx} valor={d.ve_dinero ? pesos(u.monto) : numero(u.validos)} etiqueta={`Pagos válidos de ${nombreMes(u.mes, true)}`} detalle={nota} />
}
CifraPagos.propTypes = { d: PropTypes.object.isRequired, contra: PropTypes.string }

const EsqueletoCifras = () => (
	<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: '1.5fr repeat(3, minmax(0, 1fr))' }, gap: 4 }}>
		{[0, 1, 2, 3].map((i) => <Box key={i}><Skeleton height={48} width="70%" /><Skeleton width="60%" /><Skeleton width="85%" /></Box>)}
	</Box>
)
const Esqueleto = () => <Box aria-busy="true" aria-label="Cargando el tablero"><EsqueletoCifras /><Skeleton variant="rounded" height={220} sx={{ mt: 4 }} /></Box>

export default TableroGerente

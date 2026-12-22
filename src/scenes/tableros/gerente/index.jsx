// S08-b, c y d Tablero de Gerente (/tablero/gerente). Plan: docs/sprints/S08-tableros-gerente-direccion-plan.md
// La dirección guarda todo lo elegido: ?desde=AAAA-MM&hasta=AAAA-MM (sin ellos, este mes), proceso, dias, grupo (gente), color (semáforo);
// y el panel de cuentas abierto: lista=1 con colonia, estado o semana.
import { useCallback, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Button, MenuItem, Skeleton, TextField, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../../tema/TemaSero'
import { colores } from '../../../tema/seroTheme'
import useContexto from '../../../hooks/useContexto'
import useDiasPagos, { enDias } from '../../../hooks/useDiasPagos'
import useMisPermisos from '../../../hooks/useMisPermisos'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { EncabezadoPagina, EstadoPantalla, EsqueletoTabla } from '../../usuarios/componentes/comunes'
import Evidencia from './Evidencia'
import Gente from './Gente'
import PagosPorMes from './PagosPorMes'
import PanelCuentas from './PanelCuentas'
import QueHacer from './QueHacer'
import { tareasDe } from './tareas'
import Territorio from './Territorio'
import useEnlaces from './useEnlaces'
import useParte from './useParte'
import { ORDEN_SEMAFORO, SEMANAS, fecha, moverMes, nombreMes, nombrePeriodo, numero, pct, pesos, plural } from './comun'
import { Cambio, Cifra, Parte, Pill, Seccion } from './piezas'

const MESES_MAXIMO = 12
const esMes = (t) => (/^20\d{2}-(0[1-9]|1[0-2])$/.test(t ?? '') ? t : '')
const mesMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7)

const TableroGerente = () => {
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
	const semana = SEMANAS.some((s) => s.clave === busqueda.get('semana')) ? busqueda.get('semana') : ''
	const colonia = busqueda.get('colonia') ?? ''
	const estado = ORDEN_SEMAFORO.includes(busqueda.get('estado')) ? busqueda.get('estado') : ''
	const abierta = busqueda.get('lista') === '1' && Boolean(colonia || estado || semana)

	const base = puedeVer && idPlaza && idServicio ? `${idPlaza}|${idServicio}` : ''
	const clave = base && dias.dias && dias.clave === base ? [base, idProceso ?? '', desde, hasta, dias.dias].join('|') : ''
	const ctx = useMemo(() => ({ idPlaza, idServicio, idProceso, desde, hasta, dias: dias.dias }), [idPlaza, idServicio, idProceso, desde, hasta, dias.dias])
	const resumen = useParte('resumen', ctx, clave, base)
	const gente = useParte('gente', ctx, clave, base)
	const territorio = useParte('territorio', ctx, clave, base)
	const evidencia = useParte('evidencia', ctx, clave, base)

	const r = resumen.data
	const idProcesoOperacion = idProceso ?? gente.data?.id_proceso_principal ?? r?.procesos[0]?.id_proceso ?? null
	const enlaces = useEnlaces({ idPlaza, idServicio, procesos: r?.procesos.map((p) => p.id_proceso), idProcesoOperacion, dias: dias.dias, periodo: r?.periodo, hoy: r?.hoy })

	// --- Periodo
	const mesHoy = r?.hoy?.slice(0, 7) ?? mesMexico()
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

	const genteRef = useRef(null)
	const verGente = (grupo) => {
		cambiar({ grupo })
		genteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	}
	const abrirLista = (f) => cambiar({ lista: '1', colonia: f.colonia ?? '', semana: f.semana ?? '', estado: f.semana ? '' : f.color ?? '' })
	const filtroLista = useMemo(() => ({ ...(colonia ? { colonia } : {}), ...(semana ? { semana } : estado ? { color: estado } : {}) }), [colonia, semana, estado])

	const partes = [resumen, gente, territorio, evidencia]
	const tareas = tareasDe({ resumen: r, gente: gente.data, territorio: territorio.data, evidencia: evidencia.data, enlaces, abrirLista, verGente })
	const fallo = partes.find((p) => p.error && [403, 409].includes(p.error.status))?.error

	let contenido = null
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso al tablero de Gerente" descripcion="Pide a un administrador el permiso “Gerente (beta) · Ver”." />
	else if (!base) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior." />
	else if (fallo) {
		contenido = (
			<EstadoPantalla icono={fallo.status === 409 ? PlaceOutlinedIcon : LockOutlinedIcon}
				titulo={fallo.codigo === 'plaza_no_disponible' ? 'El tablero aún no está disponible en esta plaza' : fallo.codigo === 'sin_padron' ? 'Este servicio todavía no tiene cuentas' : 'No tienes acceso'}
				descripcion={fallo.codigo ? `${fallo.mensaje} Elige otra plaza o servicio arriba.` : fallo.mensaje} />
		)
	} else {
		contenido = (
			<>
				<Parte parte={resumen} nombre="las cifras principales" esqueleto={<EsqueletoCifras />}>
					{(d) => (
						<Box component="section" aria-label="Cifras principales" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(260px, 1.5fr) repeat(3, minmax(0, 1fr))' }, columnGap: 4, rowGap: 3 }}>
							<Cifra sx={{ gridColumn: { xs: 'span 2', lg: 'auto' } }} valor={d.ve_dinero ? pesos(d.pagos.monto) : numero(d.pagos.validos)} etiqueta="Pagos válidos"
								detalle={d.pagos.pagos === 0
									? `Aún no hay pagos cargados de ${nombrePeriodo(d.periodo)}${d.pagos.ultimo_pago ? `. El último es del ${fecha(d.pagos.ultimo_pago)}` : ''}`
									: <>{d.ve_dinero && `${plural(d.pagos.validos, 'pago', 'pagos')} de ${numero(d.pagos.pagos)} cargados · `}calculado con {enDias(d.dias)}<br /><Cambio actual={d.ve_dinero ? d.pagos.monto : d.pagos.validos} anterior={d.ve_dinero ? d.pagos.anterior.monto : d.pagos.anterior.validos} contra={contra} dinero={d.ve_dinero} sinAntes="Sin pagos en el periodo anterior" /></>} />
							<Cifra valor={numero(d.cartera.visitadas)} etiqueta="Cuentas visitadas" detalle={<>{pct(d.cartera.pct)} de las {numero(d.cartera.cuentas)} de la cartera<br />{plural(d.visitas.visitas, 'visita', 'visitas')} · <Cambio actual={d.visitas.visitas} anterior={d.visitas.anterior.visitas} contra={contra} sinAntes="sin visitas en el periodo anterior" /></>} />
							<Cifra valor={pct(d.visitas.pct_completas)} etiqueta="Visitas completas" detalle={<>{plural(d.visitas.incompletas, 'incompleta', 'incompletas')}{d.visitas.por_sincronizar ? ` · ${numero(d.visitas.por_sincronizar)} esperan fotos` : ''}{d.visitas.anterior.pct_completas !== null && d.visitas.pct_completas !== null && <><br /><Cambio actual={d.visitas.pct_completas} anterior={d.visitas.anterior.pct_completas} contra={contra} puntos /></>}</>} />
							<Cifra valor={numero(d.gestores.en_campo)} etiqueta="Gestores en campo" detalle={<>{plural(d.gestores.asignados, 'asignado', 'asignados')} hoy<br />{d.gestores.anterior ? `${numero(d.gestores.anterior)} en ${contra}` : 'Nadie en el periodo anterior'}</>} />
						</Box>
					)}
				</Parte>
				<QueHacer tareas={tareas} cargando={!tareas.length && partes.some((p) => !p.data && !p.error)} conError={partes.some((p) => p.error)} />
				<Parte parte={resumen} nombre="los pagos por mes" esqueleto={<Seccion id="pagos" titulo="Pagos válidos por mes"><Skeleton variant="rounded" height={280} /></Seccion>}>{(d) => <PagosPorMes d={d} enlaces={enlaces} />}</Parte>
				<Box ref={genteRef}><Parte parte={gente} nombre="la gente" esqueleto={<Seccion id="gente" titulo="Gente"><EsqueletoTabla columnas={6} filas={6} /></Seccion>}>{(d) => <Gente d={d} filtro={busqueda.get('grupo') ?? ''} onFiltro={(g) => cambiar({ grupo: g })} enlaces={enlaces} />}</Parte></Box>
				<Parte parte={territorio} nombre="el territorio" esqueleto={<Seccion id="territorio" titulo="Territorio: semáforo de la cartera"><Skeleton variant="rounded" height={400} /></Seccion>}>
					{(d) => <Territorio d={d} color={color} colonia={abierta ? colonia : ''} onColor={(c) => cambiar({ color: c })} abrirLista={abrirLista} claveEncuadre={base} />}
				</Parte>
				<Parte parte={evidencia} nombre="la calidad de evidencia" esqueleto={<Seccion id="evidencia" titulo="Calidad de evidencia"><EsqueletoTabla columnas={3} filas={5} /></Seccion>}>
					{(d) => <Evidencia d={d} enlaces={enlaces} contra={contra} nombreProceso={r?.procesos.length > 1 ? r.procesos.find((p) => p.id_proceso === idProcesoOperacion)?.nombre : ''} />}
				</Parte>
				{r && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 4 }}>{r.actualizado_hace_min === null || r.actualizado_hace_min === undefined ? 'Los datos se actualizan solos cada 10 minutos.' : `Actualizado hace ${plural(r.actualizado_hace_min, 'minuto', 'minutos')}. Se actualiza solo cada 10.`}</Typography>}
				{abierta && clave && <PanelCuentas filtro={filtroLista} ctx={ctx} clave={clave} d={territorio.data} onFiltro={abrirLista} onCerrar={() => cambiar({ lista: '', colonia: '', semana: '', estado: '' })} puedeExportar={puede('tablero_gerente', 'export')} enlaces={enlaces} />}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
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
							<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton />
						</Box>
						{idProceso && <Typography sx={{ fontSize: 13, color: colores.texto2 }}>Las visitas y la gente son solo de este proceso. Los pagos válidos y el semáforo siguen siendo de todo el servicio: un pago vale con la visita de cualquier proceso.</Typography>}
					</Box>
				)}
				{dias.error && puedeVer && base ? <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo abrir el tablero" descripcion={dias.error} accion={<Button variant="outlined" onClick={dias.reintentar}>Reintentar</Button>} /> : contenido}
			</Box>
		</TemaSero>
	)
}

const EsqueletoCifras = () => (
	<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: '1.5fr repeat(3, minmax(0, 1fr))' }, gap: 4 }}>
		{[0, 1, 2, 3].map((i) => <Box key={i}><Skeleton height={48} width="70%" /><Skeleton width="60%" /><Skeleton width="85%" /></Box>)}
	</Box>
)
const Esqueleto = () => <Box aria-busy="true" aria-label="Cargando el tablero"><EsqueletoCifras /><Skeleton variant="rounded" height={220} sx={{ mt: 4 }} /></Box>

export default TableroGerente

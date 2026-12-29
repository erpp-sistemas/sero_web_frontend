// S05-H5.6 Operación › Desempeño (/operacion/desempeno?desde=AAAA-MM-DD&hasta=AAAA-MM-DD), rehecho en S22-e (docs/sprints/S22-claridad-plan.md,
// sección 5). Contesta "¿Con quién hay que hablar y por qué?" sobre una semana, un mes o un rango (hasta 92 días) del proceso elegido arriba:
// cuatro cifras, máximo 5 personas con su razón y sus casos, una fila por gestor y, cerrado abajo, lo que no se usa a diario. Las horas y las
// esperas vienen calculadas con la hora de la foto cuando la visita se guardó después (D11). Los pagos válidos vienen aparte (tardan) y solo
// ocupan columna si hay pagos. Permiso operacion.read.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Box, Button, Skeleton, TextField, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, letra } from '../../tema/nombres'
import { Pill, SelectorVista, Tarjeta } from '../../components/piezas'
import useMisPermisos from '../../hooks/useMisPermisos'
import useDiasPagos, { conDias } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDesempenoRequest, operacionPagosPeriodoRequest } from '../../api/operacion'
import { incidenciasRequest } from '../../api/asistencia'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import ContenidoDesempeno from './componentes/ContenidoDesempeno'
import { periodoTexto, plural } from './componentes/desempeno'
import { tiempoCorto } from './componentes/utilidades'

const DIAS_MAXIMO = 92
const dos = (n) => String(n).padStart(2, '0')
const fechaLocal = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const diasEntre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1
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

// S22-b: las que todavía hay que aclarar (sin las justificadas, las que esperan aprobación ni las de un aviso del día).
const porRevisar = (lista = []) => lista.filter((x) => x.estado === 'por_revisar').length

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
	const puedeVer = puede('operacion', 'read')

	// S08: con cuántos días se calculan los pagos válidos. Los elige la persona y van en la dirección (?dias=).
	const dias = useDiasPagos({ idPlaza: contexto?.idPlaza, idServicio: contexto?.idServicio, activo: puedeVer })
	const clavePagos = clave && dias.dias ? `${clave}-${dias.dias}` : ''
	const pagosVigente = useRef(clavePagos)
	pagosVigente.current = clavePagos

	// Cambia parámetros de la dirección sin agregar pasos al historial; null o '' quita el parámetro.
	const poner = useCallback((cambios) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		for (const [k, v] of Object.entries(cambios)) {
			if (v === null || v === '') n.delete(k)
			else n.set(k, String(v))
		}
		return n
	}, { replace: true }), [setBusqueda])
	const elegir = (d, h) => poner({ desde: d, hasta: h, panel: null, persona: null })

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
					revisar: g.para_revisar.join(' '),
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
		<Tarjeta data-ayuda="desempeno-periodo" sx={{ mb: 2, py: { xs: 1.5, md: 1.75 } }}>
			<Box role="group" aria-label="Periodo" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
				{accesos.map((a) => (
					<Pill key={a.clave} activo={atajo === a.clave && !rango.abierto} texto={a.texto} onClick={() => { setRango({ abierto: false, desde: a.desde, hasta: a.hasta, error: '' }); elegir(a.desde, a.hasta) }} />
				))}
				<Pill activo={atajo === 'rango' || rango.abierto} texto="Rango" onClick={() => setRango((r) => ({ ...r, abierto: true }))} />
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto3, ml: 1 }}>
					{periodoTexto(desde, hasta)}, {plural(diasEntre(desde, hasta), 'día', 'días')}.
				</Typography>
			</Box>
			{rango.abierto && (
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start', mt: 2 }}>
					<TextField type="date" size="small" label="Desde" value={rango.desde} onChange={(e) => setRango((r) => ({ ...r, desde: e.target.value }))} InputLabelProps={{ shrink: true }} />
					<TextField type="date" size="small" label="Hasta" value={rango.hasta} onChange={(e) => setRango((r) => ({ ...r, hasta: e.target.value }))} InputLabelProps={{ shrink: true }}
						error={Boolean(rango.error)} helperText={rango.error || `Hasta ${DIAS_MAXIMO} días.`} />
					<Button variant="outlined" onClick={aplicarRango}>Ver periodo</Button>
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
		contenido = <EstadoPantalla icono={GroupsOutlinedIcon} titulo="Sin visitas en este periodo" descripcion="Nadie está asignado a este proceso ni registró visitas en esas fechas. Prueba con otro periodo." />
	} else {
		contenido = (
			<ContenidoDesempeno
				key={clave} d={d} pagos={p} dias={dias} pagosDe={pagosDe} incidenciasDe={incidenciasDe} contexto={contexto} desde={desde} hasta={hasta}
				panel={busqueda.get('panel') ?? ''} persona={Number(busqueda.get('persona')) || 0}
				onPanel={(panel, persona) => poner({ panel, persona })}
				soloIncompletas={busqueda.get('filtro') === 'incompletas'} onIncompletas={(si) => poner({ filtro: si ? 'incompletas' : null })}
				onPersona={(id) => navigate(conDias(`/operacion/desempeno/gestor/${id}?desde=${desde}&hasta=${hasta}`, dias.dias))}
				onDia={(id, fecha, filtro) => navigate(conDias(`/operacion/gestor/${id}?fecha=${fecha}${filtro ? `&filtro=${filtro}` : ''}`, dias.dias))}
				onCompletar={puede('operacion_completar', 'read') ? (destino) => navigate(conDias(`/operacion/completar?${new URLSearchParams(destino)}`, dias.dias)) : null}
				normalizar={normalizar}
			/>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Operación (beta)"
					titulo="Desempeño"
					descripcion="Cómo le fue a cada gestor en el periodo y con quién conviene hablar."
					acciones={puedeVer ? acciones : null}
				/>
				{puedeVer && contexto && filtros}
				{contenido}
			</Box>
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando el desempeño" sx={{ display: 'grid', gap: 2 }}>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
			{Array.from({ length: 4 }).map((_, k) => (
				<Tarjeta key={k}>
					<Skeleton height={44} width="60%" />
					<Skeleton width="80%" />
				</Tarjeta>
			))}
		</Box>
		<Tarjeta>{Array.from({ length: 4 }).map((_, k) => <Skeleton key={k} height={48} sx={{ borderRadius: esquinas.control }} />)}</Tarjeta>
		<Tarjeta>{Array.from({ length: 8 }).map((_, k) => <Skeleton key={k} height={32} />)}</Tarjeta>
	</Box>
)

export default Desempeno

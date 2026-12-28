// S05-H5.1: Operación (beta) › "Hoy en campo" (/operacion). Plan: docs/sprints/S05-operacion-hoy-plan.md
// Usa el selector de contexto de la barra superior (plaza › servicio › proceso); sin selectores propios.
// Datos de GET /operacion/hoy (token + operacion.read) y, aparte, /operacion/pagos-mes (el SP oficial tarda).
// Se actualiza sola cada 2 min y antes si el WebSocket avisa de una gestión nueva (máximo una vez cada 30 s), sin
// skeleton ni parpadeo y sin perder filtro, "ver todos" ni el panel abierto; se pausa con la pestaña oculta.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Skeleton } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina } from '../../tema/nombres'
import { SelectorVista, Tarjeta } from '../../components/piezas'
import useMisPermisos from '../../hooks/useMisPermisos'
import useDiasPagos, { conDias } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionExportarRequest, operacionHoyRequest, operacionPagosMesRequest } from '../../api/operacion'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import RequiereAtencion from './componentes/RequiereAtencion'
import { destinoDeAlerta } from './componentes/porCompletar'
import Indicadores from './componentes/Indicadores'
import TablaGestores from './componentes/TablaGestores'
import MapaHoy from './componentes/MapaHoy'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import VisitasAcumuladas from './componentes/VisitasAcumuladas'
import { FILTROS, duracion, fechaLarga, filtroPorClave, fraseAcumulado, hora, textoEstado, tiempoCorto } from './componentes/utilidades'

const CADA_MS = 2 * 60 * 1000

// sessionStorage puede fallar (modo privado, bloqueado): la pantalla funciona igual sin él.
const leerSesion = (clave, porDefecto) => {
	try {
		const v = sessionStorage.getItem(`operacion.hoy.${clave}`)
		return v === null ? porDefecto : JSON.parse(v)
	} catch {
		return porDefecto
	}
}
const guardarSesion = (clave, valor) => {
	try {
		sessionStorage.setItem(`operacion.hoy.${clave}`, JSON.stringify(valor))
	} catch {
		// sin almacenamiento: no pasa nada
	}
}
const MINIMO_ENTRE_RECARGAS_MS = 30 * 1000
const EVENTO_GESTION = 'on-register-form-dynamic-changed'

// "actualizado hace X min", contado desde que llegó la respuesta.
const useHaceCuanto = (desde) => {
	const [, setTic] = useState(0)
	useEffect(() => {
		const t = setInterval(() => setTic((x) => x + 1), 30 * 1000)
		return () => clearInterval(t)
	}, [])
	if (!desde) return ''
	const min = Math.floor((Date.now() - desde) / 60000)
	return min < 1 ? 'actualizado hace un momento' : `actualizado hace ${min} min`
}

const Operacion = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const mensajes = useSelector((state) => state.webSocket.messages)

	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}` : ''

	const [datos, setDatos] = useState(null) // { clave, data, recibido }
	const [error, setError] = useState(null) // { status, mensaje }
	const [actualizando, setActualizando] = useState(false)
	const [errorRefresco, setErrorRefresco] = useState('')
	const [pagos, setPagos] = useState(null) // { clave, data } | { clave, error }
	// Filtro y "ver todos" de la tabla: se guardan en la sesión del navegador para conservarlos al volver del detalle.
	// S08: un enlace (tablero de Gerente) puede traer el filtro puesto (?filtro=); manda al abrir y se quita de la dirección cuando la persona elige otro.
	const [busqueda, setBusqueda] = useSearchParams()
	const filtroEnlace = useRef(FILTROS.some((f) => f.clave === busqueda.get('filtro')) ? busqueda.get('filtro') : null)
	const [filtro, setFiltroEstado] = useState(() => filtroEnlace.current ?? leerSesion('filtro', 'todos'))
	const [verTodos, setVerTodosEstado] = useState(() => leerSesion('verTodos', false))
	const setFiltro = (v) => {
		setFiltroEstado(v)
		guardarSesion('filtro', v)
		if (busqueda.has('filtro') && busqueda.get('filtro') !== v) setBusqueda((previa) => { const n = new URLSearchParams(previa); n.delete('filtro'); return n }, { replace: true })
	}
	const setVerTodos = (v) => { setVerTodosEstado(v); guardarSesion('verTodos', v) }
	const [orden, setOrdenEstado] = useState(() => leerSesion('orden', 'atencion'))
	const setOrden = (v) => { setOrdenEstado(v); guardarSesion('orden', v) }
	const navigate = useNavigate()
	const claveAnterior = useRef(leerSesion('clave', null))
	const [exportando, setExportando] = useState(false)
	const ultimaCarga = useRef(0)
	const enCurso = useRef(null) // clave de la petición en curso
	const claveVigente = useRef(clave)
	claveVigente.current = clave
	const tablaRef = useRef(null)

	const puedeVer = puede('operacion', 'read')
	const haceCuanto = useHaceCuanto(datos?.recibido)

	// S08: con cuántos días se calculan los pagos válidos del mes. Los elige la persona y van en la dirección (?dias=).
	const dias = useDiasPagos({ idPlaza: contexto?.idPlaza, idServicio: contexto?.idServicio, activo: puedeVer })
	const clavePagos = contexto && dias.dias ? `${clave}-${dias.dias}` : ''
	const clavePagosVigente = useRef(clavePagos)
	clavePagosVigente.current = clavePagos

	// S05-H5.13: cambios de evidencia (sin aprobación); los ve quien puede ver fotos o ubicaciones.

	const cargar = useCallback(async ({ silenciosa = false } = {}) => {
		// Un refresco automático no se encima con otra petición del mismo proceso. Una carga por cambio de proceso nunca
		// se bloquea (antes, si la del proceso anterior seguía en curso, la nueva no se pedía y la pantalla se quedaba en
		// "Cargando" hasta el siguiente refresco); la respuesta vieja se descarta por la clave.
		if (!contexto || (silenciosa && enCurso.current === clave)) return
		enCurso.current = clave
		ultimaCarga.current = Date.now()
		const pedida = clave
		if (silenciosa) setActualizando(true)
		try {
			const { data } = await operacionHoyRequest(contexto)
			if (claveVigente.current !== pedida) return
			setDatos({ clave: pedida, data, recibido: Date.now() })
			setError(null)
			setErrorRefresco('')
		} catch (e) {
			if (claveVigente.current !== pedida) return
			if (silenciosa) setErrorRefresco(mensajeDeError(e, 'No se pudo actualizar; se muestran los datos anteriores.'))
			else setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo cargar la operación de hoy.') })
		} finally {
			if (enCurso.current === pedida) enCurso.current = null
			setActualizando(false)
		}
	}, [contexto, clave])

	const cargarPagos = useCallback(async () => {
		if (!clavePagos) return
		const pedida = clavePagos
		try {
			const { data } = await operacionPagosMesRequest(contexto, dias.dias)
			if (clavePagosVigente.current === pedida) setPagos({ clave: pedida, data })
		} catch {
			// Un refresco que falla conserva la cifra anterior de esos mismos días.
			if (clavePagosVigente.current === pedida) setPagos((p) => (p?.clave === pedida && p.data ? p : { clave: pedida, error: true }))
		}
	}, [contexto, clavePagos, dias.dias])
	useEffect(() => {
		if (!cargandoPermisos && puedeVer) cargarPagos()
	}, [clavePagos, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	// Cambio de contexto: carga completa y se reinicia lo que depende del proceso.
	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		setDatos(null)
		setError(null)
		// Solo un cambio real de plaza/servicio/proceso reinicia los filtros (al volver del detalle se conservan).
		if (filtroEnlace.current) {
			setFiltro(filtroEnlace.current)
			setVerTodos(true)
			filtroEnlace.current = null
		} else if (claveAnterior.current !== null && claveAnterior.current !== clave) {
			setFiltro('todos')
			setVerTodos(false)
		}
		claveAnterior.current = clave
		guardarSesion('clave', clave)
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	// Cada 2 minutos (pausado con la pestaña oculta; al volver, si ya tocaba, recarga).
	useEffect(() => {
		if (!puedeVer || !contexto) return undefined
		const tic = () => {
			if (document.visibilityState !== 'visible') return
			if (Date.now() - ultimaCarga.current >= CADA_MS - 1000) {
				cargar({ silenciosa: true })
				cargarPagos()
			}
		}
		const t = setInterval(tic, 15 * 1000)
		document.addEventListener('visibilitychange', tic)
		return () => {
			clearInterval(t)
			document.removeEventListener('visibilitychange', tic)
		}
	}, [puedeVer, contexto, cargar, cargarPagos])

	// Aviso del WebSocket de una gestión nueva: recarga anticipada (como máximo cada 30 s).
	const mensajesVistos = useRef(mensajes.length)
	useEffect(() => {
		const nuevos = mensajes.slice(mensajesVistos.current)
		mensajesVistos.current = mensajes.length
		if (!datos || !nuevos.some((m) => m?.type === EVENTO_GESTION)) return
		const espera = Math.max(0, MINIMO_ENTRE_RECARGAS_MS - (Date.now() - ultimaCarga.current))
		const t = setTimeout(() => document.visibilityState === 'visible' && cargar({ silenciosa: true }), espera)
		return () => clearTimeout(t) // eslint-disable-line consistent-return
	}, [mensajes]) // eslint-disable-line react-hooks/exhaustive-deps

	const filtrar = (clave_) => {
		setFiltro(clave_)
		setVerTodos(false)
		tablaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	}

	const exportar = async () => {
		setExportando(true)
		try {
			const { data } = await operacionExportarRequest(contexto)
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Hoy en campo')
			hoja.columns = [
				{ header: 'Gestor', key: 'nombre', width: 34 },
				{ header: 'Estado', key: 'estado', width: 26 },
				{ header: 'Entrada', key: 'entrada', width: 10 },
				{ header: 'Salida', key: 'salida', width: 10 },
				{ header: '¿Le tocaba checar?', key: 'debe_checar', width: 18 },
				{ header: 'Primera visita', key: 'primera', width: 14 },
				{ header: 'Última visita', key: 'ultima', width: 14 },
				{ header: 'Horas entre ellas', key: 'entre', width: 16 },
				{ header: 'Visitas', key: 'visitas', width: 10 },
				{ header: 'Completas', key: 'completas', width: 11 },
				{ header: 'Incompletas', key: 'incompletas', width: 12 },
				{ header: 'Predios localizados', key: 'localizados', width: 18 },
				{ header: 'Promedio entre visitas', key: 'prom_entre', width: 20 },
				{ header: 'Máximo entre visitas', key: 'max_entre', width: 20 },
				{ header: '% incompletas', key: 'pct_incompletas', width: 14 },
				{ header: 'Fotos por sincronizar', key: 'por_sincronizar', width: 20 },
				{ header: 'Última llegada de fotos', key: 'llegada', width: 22 },
				{ header: 'Sin evidencia', key: 'sin_evidencia', width: 14 },
				{ header: 'Sin fotos del día anterior', key: 'sin_sincronizar_anterior', width: 24 },
				{ header: 'Batería (%)', key: 'bateria', width: 12 },
				{ header: 'Asignado al proceso', key: 'asignado', width: 20 },
			]
			data.filas.forEach((f) => hoja.addRow({
				...f,
				estado: textoEstado(f),
				entrada: f.entrada ? hora(f.entrada) : f.sin_registro_entrada ? 'Sin registro' : '',
				salida: hora(f.salida),
				debe_checar: f.debe_checar ? 'Sí' : 'No',
				primera: hora(f.primera_visita),
				ultima: hora(f.ultima_visita),
				llegada: hora(f.ultima_llegada_fotos),
				entre: f.minutos_entre_visitas === null ? '' : duracion(f.minutos_entre_visitas),
				prom_entre: tiempoCorto(f.prom_entre_seg),
				max_entre: tiempoCorto(f.max_entre_seg),
				asignado: f.asignado ? 'Sí' : 'No',
			}))
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = data.modo === 'resumen_anterior' ? `resumen-${data.fecha}.xlsx` : `hoy-en-campo-${data.generado_en.slice(0, 16).replace(':', '')}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} catch (e) {
			setErrorRefresco(mensajeDeError(e, 'No se pudo exportar.'))
		} finally {
			setExportando(false)
		}
	}

	const d = datos?.clave === clave ? datos.data : null
	const pagosHoy = clavePagos && pagos?.clave === clavePagos ? pagos : null
	const alCierre = Boolean(d && d.modo !== 'en_curso')
	const definicionFiltro = filtroPorClave(filtro)
	const puntos = useMemo(() => {
		if (!d) return []
		const porId = new Map(d.gestores.map((g) => [g.id_usuario, g]))
		return d.mapa.map((p) => {
			const g = porId.get(p.id_usuario)
			return { ...p, minutos_sin_actividad: g?.minutos_sin_actividad, resaltado: filtro !== 'todos' && g ? definicionFiltro.aplica(g) : false }
		})
	}, [d, filtro, definicionFiltro])

	// --- Encabezado
	const acciones = (
		<>
			<SelectorVista
				actual="hoy"
				vistas={[{ clave: 'hoy', texto: 'Hoy' }, { clave: 'desempeno', texto: 'Desempeño', onClick: () => navigate(conDias('/operacion/desempeno', dias.dias), { state: { desdeMenu: true } }) }]}
			/>
			{puede('operacion_fotos', 'read') && (
				<Button variant="outlined" onClick={() => navigate(conDias('/operacion/fotos', dias.dias))}>
					Fotos de las visitas
				</Button>
			)}
			{puede('operacion', 'export') && (
				<Button variant="outlined" onClick={() => navigate(conDias('/operacion/descargas', dias.dias))}>
					Descargar gestiones
				</Button>
			)}
			{puede('operacion', 'export') && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={!d || exportando}>
					{exportando ? 'Exportando…' : 'Exportar'}
				</Button>
			)}
		</>
	)

	const descripcion = d ? (
		<Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.25 }}>
			<Box component="span" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>
				{d.modo === 'resumen_anterior' ? `Resumen del ${fechaLarga(d.fecha)}` : fechaLarga(d.fecha)}
			</Box>
			{d.modo === 'fin_del_dia' && (
				<Box component="span" sx={{ color: colores.texto2 }}>Resumen del día · la jornada terminó a las {d.horario.salida}</Box>
			)}
			{d.modo === 'resumen_anterior' && (
				<Box component="span" sx={{ color: colores.texto2 }}>Hoy aún no hay actividad; la jornada empieza a las {d.horario.entrada}</Box>
			)}
			<Box component="span" sx={{ color: colores.texto3 }}>
				{actualizando ? 'actualizando…' : haceCuanto}
				{d.hora_simulada ? ` · hora simulada ${hora(d.generado_en)}` : ''}
			</Box>
		</Box>
	) : (
		'Gestores, visitas y alertas del día en el proceso que elijas en el selector.'
	)

	// Datos que necesitan las explicaciones de los chips y del orden (criterios que manda el backend).
	const diaAnterior = d?.alertas.find((a) => a.tipo === 'sin_sincronizar_anterior')?.fecha
	const contextoExplica = {
		alCierre,
		checar: Boolean(d?.checar?.obligatorio),
		limiteEntrada: d?.horario?.tolerancia ? String(d.horario.tolerancia).slice(0, 5) : null,
		diaInhabil: Boolean(d?.dia_inhabil),
		feriado: d?.feriado ?? null,
		diaAnterior: diaAnterior ? fechaLarga(diaAnterior) : null,
		reglas: { minutos_sin_actividad: 60, pct_incompletas_alto: 20, min_visitas_evaluadas: 5, bateria_baja: 20, ...d?.reglas },
	}

	// --- Contenido según el estado
	let contenido
	if (cargandoPermisos) {
		contenido = <Esqueleto />
	} else if (errorPermisos) {
		contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	} else if (!puedeVer) {
		contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Operación" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: ver”." />
	} else if (!contexto) {
		contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior para ver la operación de hoy." />
	} else if (error) {
		const sinPlaza = error.status === 409
		contenido = (
			<EstadoPantalla
				icono={sinPlaza ? PlaceOutlinedIcon : error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={sinPlaza ? 'Operación aún no está disponible en esta plaza' : error.status === 403 ? 'No tienes acceso a este proceso' : 'No se pudo cargar la operación de hoy'}
				descripcion={sinPlaza ? 'Por ahora solo funciona en Morelia. Elige otra plaza en el selector.' : error.mensaje}
				accion={!sinPlaza && error.status !== 403 ? <Button variant="outlined" onClick={() => { setError(null); cargar() }}>Reintentar</Button> : null}
			/>
		)
	} else if (!d) {
		contenido = <Esqueleto />
	} else if (d.gestores.length === 0) {
		contenido = <EstadoPantalla icono={GroupsOutlinedIcon} titulo="Nadie asignado a este proceso" descripcion="No hay gestores con este proceso asignado ni visitas registradas hoy." />
	} else {
		contenido = (
			<>
				{errorRefresco && (
					<Alert severity="warning" onClose={() => setErrorRefresco('')} sx={{ mb: 2 }}>
						{errorRefresco}
					</Alert>
				)}
				<RequiereAtencion
					alertas={d.alertas}
					diaInhabil={d.dia_inhabil && !alCierre}
					feriado={d.feriado ?? undefined}
					checar={d.checar?.texto ?? undefined}
					onFiltrar={filtrar}
					onIncidencias={puede('asistencia_incidencia', 'read') && puede('asistencia_beta', 'read') ? (a) => navigate(`/asistencia-beta?vista=incidencias&desde=${d.fecha}&hasta=${d.fecha}${a.tipo === 'falla_app' ? '&estado=en_aviso' : ''}`) : undefined}
					completar={puede('operacion_completar', 'read') ? (a) => {
						const destino = destinoDeAlerta(a, d.fecha)
						return destino ? { texto: destino.texto, abrir: () => navigate(destino.ruta) } : null
					} : undefined}
					titulo={alCierre ? 'Resumen del día' : undefined}
					vacio={alCierre ? 'Todos trabajaron y nadie pasó del 20% de visitas incompletas' : undefined}
				/>
				<Indicadores indicadores={d.indicadores} pagos={pagosHoy?.data ?? null} pagosError={Boolean(pagosHoy?.error)} dias={dias} alCierre={alCierre} conteos={d.conteos} sinAsignar={d.gestores.filter((g) => !g.asignado && g.estado === (alCierre ? 'termino' : 'trabajando')).length} />
				<Box ref={tablaRef} sx={{ scrollMarginTop: 16, mb: 2 }}>
					<TablaGestores
						gestores={d.gestores}
						posibleFalla={Boolean(d.checar?.posible_falla)}
						filtro={filtro}
						onFiltro={(c) => { setFiltro(c); setVerTodos(false) }}
						verTodos={verTodos}
						onVerTodos={setVerTodos}
						onAbrirGestor={(g, filtroDetalle) => {
							const p = new URLSearchParams()
							if (d.fecha) p.set('fecha', d.fecha)
							if (filtroDetalle) p.set('filtro', filtroDetalle)
							if (dias.dias) p.set('dias', String(dias.dias))
							navigate(`/operacion/gestor/${g.id_usuario}?${p.toString()}`)
						}}
						alCierre={alCierre}
						orden={orden}
						onOrden={setOrden}
						contextoExplica={contextoExplica}
					/>
				</Box>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 2 }}>
					<LimiteMapa alto={420}>
						<MapaHoy
							puntos={puntos}
							claveEncuadre={`${clave}-${d.fecha}`}
							subtitulo={alCierre ? 'Cada punto es dónde registró su última visita del día.' : undefined}
						/>
					</LimiteMapa>
					<VisitasAcumuladas
						datos={d.acumulado}
						diasPromedio={d.indicadores.dias_promedio}
						frase={fraseAcumulado({
							modo: d.modo,
							horaReferencia: d.hora_referencia,
							visitas: d.indicadores.visitas,
							promedioAEstaHora: d.indicadores.promedio_a_esta_hora,
							promedioDia: d.indicadores.promedio_dia,
							variacion: d.indicadores.variacion_pct,
						})}
					/>
				</Box>
			</>
		)
	}


	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Operación · beta" titulo="Hoy en campo" descripcion={descripcion} acciones={puedeVer ? acciones : null} />
				{contenido}
			</Box>
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando la operación de hoy" sx={{ display: 'grid', gap: 2 }}>
		<Tarjeta>
			<Skeleton height={28} width={180} />
			<Skeleton height={28} width="70%" />
			<Skeleton height={28} width="60%" />
		</Tarjeta>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
			{Array.from({ length: 4 }).map((_, i) => (
				<Tarjeta key={i}>
					<Skeleton height={44} width="50%" />
					<Skeleton width="80%" />
					<Skeleton width="60%" />
				</Tarjeta>
			))}
		</Box>
		<Tarjeta>{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={32} />)}</Tarjeta>
	</Box>
)

export default Operacion

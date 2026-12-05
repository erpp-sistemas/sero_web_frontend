// S05-H5.1: Operación (beta) › "Hoy en campo" (/operacion). Plan: docs/sprints/S05-operacion-hoy-plan.md
// Usa el selector de contexto de la barra superior (plaza › servicio › proceso); sin selectores propios.
// Datos de GET /operacion/hoy (token + operacion.read) y, aparte, /operacion/pagos-mes (el SP oficial tarda).
// Se actualiza sola cada 2 min y antes si el WebSocket avisa de una gestión nueva (máximo una vez cada 30 s), sin
// skeleton ni parpadeo y sin perder filtro, "ver todos" ni el panel abierto; se pausa con la pestaña oculta.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, Skeleton } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores } from '../../tema/seroTheme'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionAjustesPendientesRequest, operacionCargasPorAprobarRequest, operacionExportarRequest, operacionHoyRequest, operacionPagosMesRequest, operacionUbicacionesPendientesRequest } from '../../api/operacion'
import UbicacionesPorAprobar from './componentes/UbicacionesPorAprobar'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import DialogoPorAprobar from './componentes/DialogoPorAprobar'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import RequiereAtencion from './componentes/RequiereAtencion'
import Indicadores from './componentes/Indicadores'
import TablaGestores from './componentes/TablaGestores'
import MapaHoy from './componentes/MapaHoy'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import VisitasAcumuladas from './componentes/VisitasAcumuladas'
import { duracion, fechaLarga, filtroPorClave, fraseAcumulado, hora, textoEstado, tiempoCorto } from './componentes/utilidades'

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
	const [pagos, setPagos] = useState(null)
	const [pagosError, setPagosError] = useState(false)
	// Filtro y "ver todos" de la tabla: se guardan en la sesión del navegador para conservarlos al volver del detalle.
	const [filtro, setFiltroEstado] = useState(() => leerSesion('filtro', 'todos'))
	const [verTodos, setVerTodosEstado] = useState(() => leerSesion('verTodos', false))
	const setFiltro = (v) => { setFiltroEstado(v); guardarSesion('filtro', v) }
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

	// S05-H5.3: cambios de fotos pendientes de aprobar en este proceso (solo para quien puede aprobar).
	const puedeAprobarFotos = puede('operacion_fotos', 'approve')
	const [porAprobar, setPorAprobar] = useState({ abierto: false, total: 0 })
	const contarPorAprobar = useCallback(async () => {
		if (!contexto || !puedeAprobarFotos) return setPorAprobar((x) => ({ ...x, total: 0 }))
		// Cambios sueltos (H5.3) + fotos de cargas masivas (H5.7).
		const [sueltos, cargas] = await Promise.allSettled([operacionAjustesPendientesRequest(contexto), operacionCargasPorAprobarRequest(contexto)])
		const total = (sueltos.status === 'fulfilled' ? sueltos.value.data.total : 0) + (cargas.status === 'fulfilled' ? cargas.value.data.total : 0)
		setPorAprobar((x) => ({ ...x, total }))
	}, [contexto, puedeAprobarFotos])
	useEffect(() => {
		contarPorAprobar()
	}, [contarPorAprobar])

	// S05-H5.9: correcciones de ubicación pendientes de aprobar (solo para quien puede aprobar).
	const puedeAprobarUbicacion = puede('operacion_ubicacion', 'approve')
	const [ubicaciones, setUbicaciones] = useState({ abierto: false, total: 0 })
	const contarUbicaciones = useCallback(async () => {
		if (!contexto || !puedeAprobarUbicacion) return setUbicaciones((x) => ({ ...x, total: 0 }))
		try {
			const { data } = await operacionUbicacionesPendientesRequest(contexto)
			setUbicaciones((x) => ({ ...x, total: data.total }))
		} catch {
			setUbicaciones((x) => ({ ...x, total: 0 }))
		}
		return undefined
	}, [contexto, puedeAprobarUbicacion])
	useEffect(() => {
		contarUbicaciones()
	}, [contarUbicaciones])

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
		if (!contexto) return
		const pedida = clave
		try {
			const { data } = await operacionPagosMesRequest(contexto)
			if (claveVigente.current === pedida) { setPagos(data); setPagosError(false) }
		} catch {
			if (claveVigente.current === pedida) setPagosError(true)
		}
	}, [contexto, clave])

	// Cambio de contexto: carga completa y se reinicia lo que depende del proceso.
	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		setDatos(null)
		setError(null)
		setPagos(null)
		setPagosError(false)
		// Solo un cambio real de plaza/servicio/proceso reinicia los filtros (al volver del detalle se conservan).
		if (claveAnterior.current !== null && claveAnterior.current !== clave) {
			setFiltro('todos')
			setVerTodos(false)
		}
		claveAnterior.current = clave
		guardarSesion('clave', clave)
		cargar()
		cargarPagos()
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
			<Box role="group" aria-label="Vista" sx={{ display: 'flex', border: `1px solid ${colores.borde}`, borderRadius: '4px', overflow: 'hidden', height: 40 }}>
				<Button aria-pressed="true" sx={{ height: 38, borderRadius: 0, bgcolor: colores.seleccion, color: colores.tinta, fontWeight: 500, '&:hover': { bgcolor: colores.seleccion } }}>
					Hoy
				</Button>
				<Button onClick={() => navigate('/operacion/desempeno')} sx={{ height: 38, borderRadius: 0, borderLeft: `1px solid ${colores.borde}`, fontWeight: 400, color: colores.marino }}>
					Desempeño
				</Button>
			</Box>
			{puedeAprobarFotos && porAprobar.total > 0 && (
				<Button variant="outlined" startIcon={<PhotoLibraryOutlinedIcon />} onClick={() => setPorAprobar((x) => ({ ...x, abierto: true }))}>
					Fotos por aprobar ({porAprobar.total})
				</Button>
			)}
			{puedeAprobarUbicacion && ubicaciones.total > 0 && (
				<Button variant="outlined" onClick={() => setUbicaciones((x) => ({ ...x, abierto: true }))}>
					Ubicaciones por aprobar ({ubicaciones.total})
				</Button>
			)}
			{puede('operacion_fotos', 'create') && (
				<Button variant="outlined" onClick={() => navigate('/operacion/fotos/carga')}>
					Cargar fotos
				</Button>
			)}
			{puede('operacion', 'export') && (
				<Button variant="outlined" onClick={() => navigate('/operacion/descargas')}>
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
		'Gestores, visitas y alertas del día en el proceso que elijas arriba.'
	)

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
				descripcion={sinPlaza ? 'Por ahora solo funciona en Morelia. Elige otra plaza arriba.' : error.mensaje}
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
					<Alert severity="warning" onClose={() => setErrorRefresco('')} sx={{ mb: 3 }}>
						{errorRefresco}
					</Alert>
				)}
				<RequiereAtencion
					alertas={d.alertas}
					diaInhabil={d.dia_inhabil && !alCierre}
					onFiltrar={filtrar}
					titulo={alCierre ? 'Resumen del día' : undefined}
					vacio={alCierre ? 'Todos trabajaron y nadie pasó del 20% de visitas incompletas' : undefined}
				/>
				<Indicadores indicadores={d.indicadores} pagos={pagos} pagosError={pagosError} alCierre={alCierre} reglaLote={d.reglas?.minutos_lote} />
				<Box ref={tablaRef} sx={{ scrollMarginTop: 16, mb: 5 }}>
					<TablaGestores
						gestores={d.gestores}
						filtro={filtro}
						onFiltro={(c) => { setFiltro(c); setVerTodos(false) }}
						verTodos={verTodos}
						onVerTodos={setVerTodos}
						onAbrirGestor={(g, filtroDetalle) => {
							const p = new URLSearchParams()
							if (d.fecha) p.set('fecha', d.fecha)
							if (filtroDetalle) p.set('filtro', filtroDetalle)
							navigate(`/operacion/gestor/${g.id_usuario}?${p.toString()}`)
						}}
						alCierre={alCierre}
						orden={orden}
						onOrden={setOrden}
					/>
				</Box>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 4 }}>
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
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina eyebrow="Operación · beta" titulo="Hoy en campo" descripcion={descripcion} acciones={puedeVer ? acciones : null} />
				{contenido}
			</Box>
			{contexto && puedeAprobarUbicacion && (
				<UbicacionesPorAprobar
					abierto={ubicaciones.abierto}
					contexto={contexto}
					onCerrar={() => { setUbicaciones((x) => ({ ...x, abierto: false })); contarUbicaciones() }}
					onCambio={() => { contarUbicaciones(); cargar({ silenciosa: true }) }}
				/>
			)}
			{contexto && puedeAprobarFotos && (
				<DialogoPorAprobar
					abierto={porAprobar.abierto}
					contexto={contexto}
					onCerrar={() => { setPorAprobar((x) => ({ ...x, abierto: false })); contarPorAprobar() }}
					onCambio={() => { contarPorAprobar(); cargar({ silenciosa: true }) }}
				/>
			)}
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando la operación de hoy">
		<Skeleton height={28} width={180} />
		<Skeleton variant="rectangular" height={88} sx={{ mb: 4, borderRadius: '4px' }} />
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 4, mb: 4 }}>
			{Array.from({ length: 4 }).map((_, i) => (
				<Box key={i}>
					<Skeleton height={56} width="60%" />
					<Skeleton width="80%" />
				</Box>
			))}
		</Box>
		{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={32} />)}
	</Box>
)

export default Operacion

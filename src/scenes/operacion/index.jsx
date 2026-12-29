// S05-H5.1 y S22-d: Operación (beta) › "Hoy en campo" (/operacion). Plan: docs/sprints/S22-claridad-plan.md › 4.
// Responde "¿Cómo va el día y quién necesita apoyo ahora?": qué hay que atender, tres cifras, la tabla y el mapa.
// Usa el selector de contexto de la barra superior (plaza › servicio › proceso); sin selectores propios. Datos de GET /operacion/hoy.
// Se actualiza sola cada 2 min y antes si el WebSocket avisa de una gestión nueva (máximo una vez cada 30 s), sin
// skeleton ni parpadeo y sin perder el orden, "ver todos", lo abierto ni el panel; se pausa con la pestaña oculta.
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
import { conDias } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionExportarRequest, operacionHoyRequest } from '../../api/operacion'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import RequiereAtencion from './componentes/RequiereAtencion'
import PanelAviso from './componentes/PanelAviso'
import Indicadores from './componentes/Indicadores'
import TablaGestores from './componentes/TablaGestores'
import MapaHoy from './componentes/MapaHoy'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import { avisoDeFiltro, cuanto, rutaCompletar } from './componentes/hoy'
import { duracion, fechaLarga, hora, textoEstado, tiempoCorto } from './componentes/utilidades'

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

// "actualizado hace X minutos", contado desde que llegó la respuesta.
const useHaceCuanto = (desde) => {
	const [, setTic] = useState(0)
	useEffect(() => {
		const t = setInterval(() => setTic((x) => x + 1), 30 * 1000)
		return () => clearInterval(t)
	}, [])
	if (!desde) return ''
	const min = Math.floor((Date.now() - desde) / 60000)
	return min < 1 ? 'Actualizado hace un momento.' : `Actualizado hace ${cuanto(min)}.`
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
	// El orden, "ver todos" y los renglones abiertos se guardan en la sesión para conservarlos al volver del detalle.
	// El aviso abierto va en la dirección (?aviso=): Atrás cierra su panel y, al volver de donde lleve, sigue ahí.
	const [busqueda, setBusqueda] = useSearchParams()
	const [verTodos, setVerTodosEstado] = useState(() => leerSesion('verTodos', false))
	const setVerTodos = (v) => { setVerTodosEstado(v); guardarSesion('verTodos', v) }
	const [orden, setOrdenEstado] = useState(() => leerSesion('columna', null))
	const setOrden = (v) => { setOrdenEstado(v); guardarSesion('columna', v) }
	const [abiertos, setAbiertosEstado] = useState(() => leerSesion('abiertos', []))
	const setAbiertos = (v) => { setAbiertosEstado(v); guardarSesion('abiertos', v) }
	const ponerAviso = (tipo) => setBusqueda((previa) => {
		const n = new URLSearchParams(previa)
		n.delete('filtro')
		if (tipo) n.set('aviso', tipo)
		else n.delete('aviso')
		return n
	}, { replace: true })
	const navigate = useNavigate()
	const claveAnterior = useRef(leerSesion('clave', null))
	const claveAlEntrar = useRef(null)
	const avisoPorRevisar = useRef(true)
	const [exportando, setExportando] = useState(false)
	const ultimaCarga = useRef(0)
	const enCurso = useRef(null) // clave de la petición en curso
	const claveVigente = useRef(clave)
	claveVigente.current = clave

	const puedeVer = puede('operacion', 'read')
	const haceCuanto = useHaceCuanto(datos?.recibido)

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

	// Enlaces guardados de antes (?filtro=): se abre el aviso que hoy dice lo mismo.
	useEffect(() => {
		if (busqueda.has('filtro')) ponerAviso(avisoDeFiltro(busqueda.get('filtro')))
	}, []) // eslint-disable-line react-hooks/exhaustive-deps

	// Cambio de contexto: carga completa y se reinicia lo que depende del proceso.
	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		setDatos(null)
		setError(null)
		// Solo un cambio real de plaza/servicio/proceso reinicia la tabla (al volver del detalle se conserva).
		if (claveAnterior.current !== null && claveAnterior.current !== clave) {
			setVerTodos(false)
			setAbiertos([])
		}
		// El aviso que trae un enlace se respeta al entrar; si el proceso cambia aquí, se cierra.
		if (claveAlEntrar.current !== null && claveAlEntrar.current !== clave) ponerAviso(null)
		claveAlEntrar.current = clave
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
			}
		}
		const t = setInterval(tic, 15 * 1000)
		document.addEventListener('visibilitychange', tic)
		return () => {
			clearInterval(t)
			document.removeEventListener('visibilitychange', tic)
		}
	}, [puedeVer, contexto, cargar])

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
	const alCierre = Boolean(d && d.modo !== 'en_curso')
	const dias = busqueda.get('dias') // los días de pago válido elegidos en otra pantalla se conservan al pasar por aquí
	const puedeCompletar = puede('operacion_completar', 'read')
	const puedeIncidencias = puede('asistencia_incidencia', 'read') && puede('asistencia_beta', 'read')
	const avisoAbierto = d?.alertas.find((a) => a.tipo === busqueda.get('aviso')) ?? null
	const puntos = useMemo(() => {
		if (!d) return []
		const porId = new Map(d.gestores.map((g) => [g.id_usuario, g]))
		return d.mapa.map((p) => ({ ...p, minutos_sin_actividad: porId.get(p.id_usuario)?.minutos_sin_actividad }))
	}, [d])

	// Un enlace a un aviso que ya se resolvió no deja nada pendiente en la dirección.
	useEffect(() => {
		if (!d || !avisoPorRevisar.current) return
		avisoPorRevisar.current = false
		if (busqueda.has('aviso') && !d.alertas.some((a) => a.tipo === busqueda.get('aviso'))) ponerAviso(null)
	}, [d]) // eslint-disable-line react-hooks/exhaustive-deps

	const irGestor = (idUsuario, fecha) => {
		const p = new URLSearchParams()
		if (fecha) p.set('fecha', fecha)
		if (dias) p.set('dias', dias)
		navigate(`/operacion/gestor/${idUsuario}?${p}`)
	}
	const irCompletar = (destino) => navigate(conDias(rutaCompletar(destino), dias))
	// Cada aviso abre sus casos; los de visitas incompletas llevan directo a completarlas.
	const directo = (a) => Boolean(a.directo && a.destino && puedeCompletar)
	const abrirAviso = (a) => (directo(a) ? irCompletar(a.destino) : ponerAviso(a.tipo))
	const textoAccion = (a) => (directo(a) ? 'Completar ›' : a.tipo === 'incidencias_ayer' ? 'Ver cuáles ›' : 'Ver quiénes ›')

	// --- Encabezado
	const acciones = (
		<>
			<SelectorVista
				actual="hoy"
				vistas={[{ clave: 'hoy', texto: 'Hoy' }, { clave: 'desempeno', texto: 'Desempeño', onClick: () => navigate(conDias('/operacion/desempeno', dias), { state: { desdeMenu: true } }) }]}
			/>
			{puede('operacion_fotos', 'read') && (
				<Button variant="outlined" onClick={() => navigate(conDias('/operacion/fotos', dias))}>
					Fotos de las visitas
				</Button>
			)}
			{puede('operacion', 'export') && (
				<Button variant="outlined" onClick={() => navigate(conDias('/operacion/descargas', dias))}>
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

	const pregunta = '¿Cómo va el día y quién necesita apoyo ahora?'
	const descripcion = d ? (
		<>
			<Box component="span" sx={{ display: 'block' }}>{pregunta}</Box>
			<Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.25 }}>
				<Box component="span" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>
					{d.modo === 'resumen_anterior' ? `Resumen del ${fechaLarga(d.fecha)}.` : `${fechaLarga(d.fecha)}.`}
				</Box>
				{d.modo === 'fin_del_dia' && <Box component="span">Resumen del día: la jornada terminó a las {d.horario.salida}.</Box>}
				{d.modo === 'resumen_anterior' && <Box component="span">Hoy aún no hay actividad; la jornada empieza a las {d.horario.entrada}.</Box>}
				<Box component="span" sx={{ color: colores.texto3 }}>
					{actualizando ? 'Actualizando…' : haceCuanto}
					{d.hora_simulada ? ` Hora simulada: ${hora(d.generado_en)}.` : ''}
				</Box>
			</Box>
		</>
	) : (
		pregunta
	)

	// El día de las fotos atrasadas, como se llama en la tabla.
	const atrasadas = d?.alertas.find((a) => a.tipo === 'sin_sincronizar_anterior')?.fecha
	const anterior = !atrasadas || atrasadas === d.fecha ? '' : Date.parse(d.fecha) - Date.parse(atrasadas) === 86400000 ? 'de ayer' : 'del día anterior'
	const notas = !d ? [] : d.dia_inhabil && !alCierre
		? [`Hoy es ${d.feriado ? `descanso obligatorio (${d.feriado})` : 'día inhábil'}: no hay alertas de entrada.`]
		: d.checar?.texto ? [d.checar.texto] : []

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
				<Box data-ayuda="hoy-atender">
				<RequiereAtencion
					titulo={alCierre ? '¿Qué quedó pendiente?' : '¿Qué hay que atender?'}
					alertas={d.alertas}
					notas={notas}
					vacio={alCierre ? 'No quedó nada pendiente.' : 'Todo en orden por ahora.'}
					textoAccion={textoAccion}
					onAbrir={abrirAviso}
				/>
				</Box>
				<Box data-ayuda="hoy-cifras"><Indicadores indicadores={d.indicadores} modo={d.modo} /></Box>
				<Box sx={{ mb: 2 }} data-ayuda="hoy-gestores">
					<TablaGestores
						gestores={d.gestores}
						alCierre={alCierre}
						posibleFalla={Boolean(d.checar?.posible_falla)}
						anterior={anterior}
						orden={orden}
						onOrden={setOrden}
						verTodos={verTodos}
						onVerTodos={setVerTodos}
						abiertos={abiertos}
						onAlternar={(id) => setAbiertos(abiertos.includes(id) ? abiertos.filter((x) => x !== id) : [...abiertos, id])}
						onAbrirGestor={(g) => irGestor(g.id_usuario, d.fecha)}
						onCompletar={puedeCompletar ? (g) => irCompletar({ dia: d.fecha, gestor: g.id_usuario }) : undefined}
					/>
				</Box>
				<Box data-ayuda="hoy-mapa">
				<LimiteMapa alto={420}>
					<MapaHoy
						puntos={puntos}
						claveEncuadre={`${clave}-${d.fecha}`}
						titulo={alCierre ? '¿Dónde anduvieron?' : '¿Dónde andan?'}
						subtitulo={alCierre ? 'Cada punto es dónde registró su última visita del día.' : undefined}
					/>
				</LimiteMapa>
				</Box>
				{avisoAbierto && (
					<PanelAviso
						key={avisoAbierto.tipo}
						aviso={avisoAbierto}
						onCerrar={() => ponerAviso(null)}
						onAbrirGestor={(id) => irGestor(id, avisoAbierto.destino?.dia ?? avisoAbierto.dia ?? d.fecha)}
						onCompletar={avisoAbierto.destino && puedeCompletar ? (gestor) => irCompletar({ ...avisoAbierto.destino, gestor }) : null}
						onIncidencias={avisoAbierto.incidencias && puedeIncidencias ? () => navigate(`/asistencia-beta?vista=incidencias&desde=${avisoAbierto.dia}&hasta=${avisoAbierto.dia}${avisoAbierto.tipo === 'falla_app' ? '&estado=en_aviso' : ''}`) : null}
					/>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Operación (beta)" titulo="Hoy en campo" descripcion={descripcion} acciones={puedeVer ? acciones : null} />
				{contenido}
			</Box>
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando la operación de hoy" sx={{ display: 'grid', gap: 2 }}>
		<Tarjeta>
			<Skeleton height={28} width={220} />
			<Skeleton height={28} width="70%" />
			<Skeleton height={28} width="60%" />
		</Tarjeta>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
			{Array.from({ length: 3 }).map((_, i) => (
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

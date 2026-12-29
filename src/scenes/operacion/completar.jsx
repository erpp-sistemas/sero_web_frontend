// S22-c: Operación › Gestiones por completar (/operacion/completar?dia=&gestor=&falta=). A qué visitas de un día les falta
// foto o ubicación, agrupadas por gestor, y cómo arreglarlo sin salir: los mismos diálogos, permisos, motivos y bitácora
// del detalle del gestor. Lo que aún espera las fotos del teléfono va aparte y sin botones.
// Plan: docs/sprints/S22-claridad-plan.md § 6.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Chip, IconButton, Link, MenuItem, Skeleton, TextField, Typography } from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, estiloPagina, iconos, letra } from '../../tema/nombres'
import { Pill, Tarjeta } from '../../components/piezas'
import TablaVisitas from '../../components/visitas/TablaVisitas'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDetalleGestorRequest, operacionPorCompletarRequest } from '../../api/operacion'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import DialogoAjusteFoto from './componentes/DialogoAjusteFoto'
import DialogoUbicacion from './componentes/DialogoUbicacion'
import DialogoDeshacer from './componentes/DialogoDeshacer'
import { fechaLarga, numero } from './componentes/utilidades'
import { FALTAS, conHechas, contar, filtrarPorFalta, textoFalta, visitaDeDetalle, cambioHecho, pideComentarioFoto } from './componentes/porCompletar'

const fechaCorta = (f) => new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${f}T12:00:00Z`))
const plural = (n, uno, varios) => (n === 1 ? uno : varios)
const boton = { height: 32, fontSize: letra.apoyo, whiteSpace: 'nowrap' }
const POR_GRUPO = 50

const Grupo = ({ grupo, filas, acciones, como, etiqueta }) => {
	const [todas, setTodas] = useState(false)
	const vistas = todas ? filas : filas.slice(0, POR_GRUPO)
	return (
		<>
			<TablaVisitas etiqueta={etiqueta ?? `Visitas de ${grupo.nombre}`} columna="Qué falta" filas={vistas} como={como} acciones={acciones} />
			{filas.length > vistas.length && <Button size="small" onClick={() => setTodas(true)} sx={{ mt: 1 }}>Ver las {numero(filas.length)}</Button>}
		</>
	)
}

Grupo.propTypes = {
	grupo: PropTypes.shape({ nombre: PropTypes.string }).isRequired, filas: PropTypes.arrayOf(PropTypes.object).isRequired,
	acciones: PropTypes.func, como: PropTypes.func.isRequired, etiqueta: PropTypes.string,
}

const PorCompletar = () => {
	const [busqueda, setBusqueda] = useSearchParams()
	const dia = busqueda.get('dia') || ''
	const hasta = busqueda.get('hasta') || ''
	const idGestor = Number(busqueda.get('gestor')) || 0
	const irALlegando = busqueda.get('llegando') === '1' // llega del aviso "no han subido las fotos"
	const falta = FALTAS.some((f) => f.clave === busqueda.get('falta')) ? busqueda.get('falta') : ''
	const poner = useCallback((cambios) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		Object.entries(cambios).forEach(([k, v]) => (v ? p.set(k, String(v)) : p.delete(k)))
		return p
	}, { replace: true }), [setBusqueda])

	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const puedeVer = puede('operacion_completar', 'read')
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}-${dia}-${hasta}` : ''
	const claveVigente = useRef(clave)
	claveVigente.current = clave

	const [datos, setDatos] = useState(null) // { clave, data }
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [hecho, setHecho] = useState('')
	const [abriendo, setAbriendo] = useState('') // clave de la visita que se está abriendo
	const [foto, setFoto] = useState(null) // { pedido, d, fila, grupo }
	const [ubicacion, setUbicacion] = useState(null)
	const [deshacer, setDeshacer] = useState(null) // { pedido, clave, motivos }
	const [hechas, setHechas] = useState({}) // clave de visita → { fila, idUsuario, nombre, cambio, motivos }
	const [verLlegando, setVerLlegando] = useState(irALlegando)
	const hechasRef = useRef(hechas)
	hechasRef.current = hechas
	const claveReiniciada = useRef(clave)

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		try {
			const incluir = [...new Set(Object.values(hechasRef.current).map((h) => h.idUsuario))]
			const { data } = await operacionPorCompletarRequest(contexto, { fecha: dia || undefined, hasta: dia ? undefined : hasta || undefined, incluir })
			if (claveVigente.current !== pedida) return
			setDatos({ clave: pedida, data })
			setError('')
		} catch (e) {
			if (claveVigente.current !== pedida) return
			setError(mensajeDeError(e, 'No se pudieron cargar las gestiones por completar.'))
		}
	}, [contexto, clave, dia, hasta])

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		// Lo marcado como "Lista" (y su Deshacer) solo se olvida al cambiar de día o de proceso.
		if (claveReiniciada.current !== clave) {
			claveReiniciada.current = clave
			setError(''); setAviso(''); setHecho(''); setHechas({}); setVerLlegando(irALlegando); hechasRef.current = {}
		}
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	const d = datos?.clave === clave ? datos.data : null
	const seccionLlegando = useRef(null)
	useEffect(() => {
		if (irALlegando && d) seccionLlegando.current?.scrollIntoView({ block: 'start' })
	}, [irALlegando, Boolean(d)]) // eslint-disable-line react-hooks/exhaustive-deps

	// Lo que se ve: lo pendiente de la respuesta más lo que se completó aquí (queda como "Lista" para poder deshacerlo).
	const grupos = useMemo(() => (d ? conHechas(d.gestores, hechas) : []), [d, hechas])
	const conteos = useMemo(() => contar(grupos.filter((g) => !idGestor || g.id_usuario === idGestor)), [grupos, idGestor])
	const visibles = useMemo(() => grupos
		.filter((g) => !idGestor || g.id_usuario === idGestor)
		.map((g) => ({ ...g, pendientes: filtrarPorFalta(g.visitas.filter((v) => !v.llegando), falta), llegando: filtrarPorFalta(g.visitas.filter((v) => v.llegando), falta) })),
	[grupos, idGestor, falta])
	const llegando = visibles.filter((g) => g.llegando.length)
	const nLlegando = llegando.reduce((s, g) => s + g.llegando.length, 0)

	const puedeDetalle = puede('operacion', 'read')
	const puedeFoto = puedeDetalle && puede('operacion_fotos', 'create')
	const puedeUbicacion = puedeDetalle && puede('operacion_ubicacion', 'create')
	const puedeAsignar = puede('asignacion_beta', 'create')

	const leerDetalle = async (idUsuario) => (await operacionDetalleGestorRequest(contexto, idUsuario, d.fecha)).data

	// El diálogo necesita la visita completa (fotos, id, historial): se lee el detalle del gestor de ese día.
	const abrir = async (accion, grupo, fila) => {
		setAviso(''); setHecho(''); setAbriendo(fila.clave)
		try {
			const detalle = await leerDetalle(grupo.id_usuario)
			const visita = visitaDeDetalle(detalle.visitas, fila)
			if (!visita) { setAviso('Esa visita cambió. Se volvió a cargar la lista.'); await cargar(); return }
			if (accion === 'foto') {
				if (!detalle.puede_fotos?.agregar) { setAviso('No tienes permiso para agregar fotos.'); return }
				setFoto({ pedido: { accion: 'agregar', visita, tipoSugerido: fila.falta.includes('fachada') ? 'fachada' : 'evidencia' }, detalle, fila, grupo })
			} else {
				setUbicacion({ pedido: { accion: 'corregir', visita }, detalle, fila, grupo })
			}
		} catch (e) {
			setAviso(mensajeDeError(e, 'No se pudo abrir la visita. Intenta de nuevo.'))
		} finally {
			setAbriendo('')
		}
	}

	// Al guardar: se busca el cambio recién hecho (para "Deshacer") y se vuelve a cargar la lista.
	const trasGuardar = async ({ fila, grupo }, tipo, texto) => {
		setFoto(null); setUbicacion(null)
		setAbriendo(fila.clave)
		// El aviso del diálogo habla del historial de la visita; aquí se deshace en el mismo renglón.
		const guardado = tipo === 'foto' ? `Foto guardada en la cuenta ${fila.cuenta}.` : texto.replace(/ Puedes deshacerlo desde el historial( de la visita)?\./, '')
		let cambio = null
		let motivos = []
		try {
			const detalle = await leerDetalle(grupo.id_usuario)
			cambio = cambioHecho(visitaDeDetalle(detalle.visitas, fila), tipo)
			motivos = detalle.motivos?.deshacer ?? []
		} catch { /* sin el historial no hay botón Deshacer aquí; sigue estando en el detalle del gestor */ }
		setHecho(cambio ? `${guardado} Si fue un error, usa Deshacer en su renglón.` : guardado)
		const nuevas = { ...hechasRef.current, [fila.clave]: { fila, idUsuario: grupo.id_usuario, nombre: grupo.nombre, cambio, motivos } }
		hechasRef.current = nuevas
		setHechas(nuevas)
		await cargar()
		setAbriendo('')
	}

	const trasDeshacer = async (texto) => {
		const { clave: k } = deshacer
		setDeshacer(null); setHecho(texto)
		const nuevas = { ...hechasRef.current }
		delete nuevas[k]
		hechasRef.current = nuevas
		setHechas(nuevas)
		setAbriendo(k)
		await cargar()
		setAbriendo('')
	}

	const como = (v) => (
		v.lista
			? <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: colores.exito, fontWeight: 500 }}><CheckCircleOutlineIcon sx={{ fontSize: iconos.chico }} aria-hidden />Lista</Box>
			: <Box component="span" sx={{ color: v.apagada ? undefined : colores.tinta }}>{textoFalta(v.falta)}</Box>
	)
	const accionesDe = (grupo) => function acciones(v) {
		const h = hechas[v.clave]
		if (abriendo === v.clave && !foto && !ubicacion && !deshacer) return <Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Un momento…</Typography>
		return (
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: { xs: 'flex-start', sm: 'flex-end' }, alignItems: 'center' }}>
				{!v.lista && puedeFoto && (v.falta.includes('fachada') || v.falta.includes('evidencia')) && (
					<Button size="small" variant="outlined" sx={boton} disabled={abriendo === v.clave} onClick={() => abrir('foto', grupo, v)}>Agregar foto</Button>
				)}
				{!v.lista && puedeUbicacion && v.falta.includes('ubicacion') && (
					<Button size="small" variant="outlined" sx={boton} disabled={abriendo === v.clave} onClick={() => abrir('ubicacion', grupo, v)}>Poner ubicación</Button>
				)}
				{h?.cambio && (
					<Button size="small" sx={boton} onClick={() => setDeshacer({ pedido: { cambio: h.cambio, cuenta: v.cuenta }, clave: v.clave, motivos: h.motivos })}>Deshacer</Button>
				)}
				{!v.lista && puedeAsignar && (
					<Link component={RouterLink} to={`/asignacion?vista=asignar&modo=lista&cuentas=${encodeURIComponent(v.cuenta)}`} underline="hover" sx={{ fontSize: letra.apoyo, fontWeight: 500, whiteSpace: 'nowrap', py: 0.5 }}>
						Volver a visitar ›
					</Link>
				)}
			</Box>
		)
	}
	const hayAcciones = puedeFoto || puedeUbicacion || puedeAsignar

	const cambiarDia = (f) => poner({ dia: f, hasta: '', gestor: '' })
	const anterior = d?.dias.find((x) => x.fecha < d.fecha)?.fecha
	const siguiente = d ? [...d.dias].reverse().find((x) => x.fecha > d.fecha)?.fecha : null
	// Hoy no se ofrece: sus visitas todavía pueden llegar.
	const otros = d ? d.dias.filter((x) => x.fecha !== d.fecha && x.fecha < d.hoy && x.pendientes > 0).slice(0, 5) : []

	let contenido
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Gestiones por completar" descripcion="Pide a un administrador el permiso “Gestiones por completar: ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else if (error && !d) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar" descripcion={error} accion={<Button variant="outlined" onClick={() => { setError(''); cargar() }}>Reintentar</Button>} />
	else if (!d) contenido = <Esqueleto />
	else {
		const conPendientes = visibles.filter((g) => g.pendientes.length)
		contenido = (
			<>
				{error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
				{aviso && <Alert severity="warning" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
				{hecho && <Alert severity="success" onClose={() => setHecho('')} sx={{ mb: 2 }}>{hecho}</Alert>}
				<Box data-ayuda="completar-dia" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 2 }}>
					<IconButton aria-label="Día anterior con visitas" disabled={!anterior} onClick={() => cambiarDia(anterior)}><ChevronLeftIcon /></IconButton>
					<TextField type="date" size="small" label="Día" value={d.fecha} InputLabelProps={{ shrink: true }} inputProps={{ min: d.desde_minimo, max: d.hoy }}
						onChange={(e) => e.target.value && e.target.value >= d.desde_minimo && e.target.value <= d.hoy && cambiarDia(e.target.value)} />
					<IconButton aria-label="Día siguiente con visitas" disabled={!siguiente} onClick={() => cambiarDia(siguiente)}><ChevronRightIcon /></IconButton>
					<TextField select size="small" label="Gestor" value={idGestor || 'todos'} onChange={(e) => poner({ gestor: e.target.value === 'todos' ? '' : e.target.value })} sx={{ minWidth: 220, ml: { sm: 1 } }}>
						<MenuItem value="todos">Todos</MenuItem>
						{grupos.filter((g) => g.visitas.some((v) => !v.lista) || g.id_usuario === idGestor).map((g) => (
							<MenuItem key={g.id_usuario} value={g.id_usuario}>{g.nombre} ({numero(g.visitas.filter((v) => !v.lista && !v.llegando).length)})</MenuItem>
						))}
						{idGestor > 0 && !grupos.some((g) => g.id_usuario === idGestor) && <MenuItem value={idGestor}>Gestor sin pendientes</MenuItem>}
					</TextField>
				</Box>
				<Box role="group" aria-label="Qué falta" data-ayuda="completar-falta" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
					<Pill activo={!falta} texto="Todas" conteo={conteos.todas} onClick={() => poner({ falta: '' })} />
					{FALTAS.map((f) => <Pill key={f.clave} activo={falta === f.clave} texto={f.texto} conteo={conteos[f.clave]} onClick={() => poner({ falta: falta === f.clave ? '' : f.clave })} />)}
				</Box>

				<Box data-ayuda="completar-lista">
				{conPendientes.length === 0 ? (
					<EstadoPantalla icono={CheckCircleOutlineIcon} titulo={conteos.todas === 0 && !idGestor ? (nLlegando ? 'Nada por completar todavía' : 'Todo completo ese día') : 'Nada con estos filtros'}
						descripcion={conteos.todas === 0 && !idGestor
							? (nLlegando ? 'Lo que falta aún puede llegar del teléfono.' : `A ninguna visita del ${fechaLarga(d.fecha)} le falta foto ni ubicación.`)
							: 'Cambia el gestor o lo que falta.'}
						accion={(falta || idGestor) && conteos.todas > 0 ? <Button variant="outlined" onClick={() => poner({ falta: '', gestor: '' })}>Quitar filtros</Button> : null} />
				) : conPendientes.map((g) => {
					const sinTerminar = g.pendientes.filter((v) => !v.lista).length
					return (
						<Tarjeta key={g.id_usuario} id={`titulo-g${g.id_usuario}`} titulo={sinTerminar ? `${g.nombre}, ${numero(sinTerminar)} ${plural(sinTerminar, 'visita por completar', 'visitas por completar')}` : `${g.nombre}, ya no le falta nada`} sx={{ mb: 2 }}>
							<Grupo grupo={g} filas={g.pendientes} como={como} acciones={hayAcciones ? accionesDe(g) : undefined} />
						</Tarjeta>
					)
				})}
				</Box>

				{nLlegando > 0 && (
					<Box ref={seccionLlegando} component="section" data-ayuda="completar-llegando" aria-labelledby="titulo-llegando" sx={{ mt: 3, scrollMarginTop: 16 }}>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5, mb: 1 }}>
							<Typography id="titulo-llegando" variant="h2" component="h2" sx={{ color: colores.texto2 }}>Aún pueden llegar</Typography>
							<Chip size="small" label={`${numero(nLlegando)} ${plural(nLlegando, 'visita', 'visitas')}`} />
						</Box>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>
							{llegando.length === 1 ? `${llegando[0].nombre} todavía no sube las fotos.` : `${numero(llegando.length)} gestores todavía no suben las fotos.`} No las captures a mano todavía.
						</Typography>
						<Button size="small" variant="outlined" onClick={() => setVerLlegando((v) => !v)} aria-expanded={verLlegando}>{verLlegando ? 'Ocultar' : 'Ver cuáles'}</Button>
						{verLlegando && llegando.map((g) => (
							<Tarjeta key={g.id_usuario} id={`titulo-l${g.id_usuario}`} titulo={`${g.nombre}, ${numero(g.llegando.length)}`} sx={{ mt: 2 }}>
								<Grupo grupo={g} etiqueta={`Visitas que aún pueden llegar de ${g.nombre}`} filas={g.llegando.map((v) => ({ ...v, apagada: true }))} como={como} />
							</Tarjeta>
						))}
					</Box>
				)}

				{otros.length > 0 && (
					<Box sx={{ mt: 3, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Otros días con visitas por completar:</Typography>
						{otros.map((x) => (
							<Button key={x.fecha} size="small" onClick={() => cambiarDia(x.fecha)} sx={boton}>{fechaCorta(x.fecha)} ({numero(x.pendientes)})</Button>
						))}
					</Box>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Operación" titulo="Gestiones por completar"
					descripcion={d ? `Visitas del ${fechaLarga(d.fecha)} a las que les falta foto o ubicación, y cómo arreglarlo.` : 'A qué visitas les falta algo y cómo arreglarlo.'} />
				{contenido}
			</Box>
			{contexto && d && (
				<>
					<DialogoAjusteFoto pedido={foto?.pedido ?? null} contexto={contexto} idUsuario={foto?.grupo.id_usuario} fecha={d.fecha} motivos={foto?.detalle.motivos?.foto ?? []}
						onCerrar={() => setFoto(null)} onHecho={(t) => trasGuardar(foto, 'foto', t)} pideComentario={pideComentarioFoto(foto?.detalle)} />
					<DialogoUbicacion pedido={ubicacion?.pedido ?? null} contexto={contexto} onCerrar={() => setUbicacion(null)} onHecho={(t) => trasGuardar(ubicacion, 'ubicacion', t)} />
					<DialogoDeshacer pedido={deshacer?.pedido ?? null} contexto={contexto} motivos={deshacer?.motivos ?? []} onCerrar={() => setDeshacer(null)} onHecho={trasDeshacer} />
				</>
			)}
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando">
		<Skeleton variant="rounded" height={40} width={420} sx={{ maxWidth: '100%', mb: 2 }} />
		{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={52} />)}
	</Box>
)

export default PorCompletar

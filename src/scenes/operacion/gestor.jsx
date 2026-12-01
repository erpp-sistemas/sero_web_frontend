// S05-H5.2: Operación (beta) › detalle del gestor (/operacion/gestor/:id_usuario?fecha=AAAA-MM-DD).
// Ruta de visitas (no es recorrido GPS), línea de tiempo con huecos y distancias, fotos y qué falta, avance de
// asignaciones y señales de calidad. Plan: docs/sprints/S05-H5.2-detalle-gestor-plan.md
// Usa el selector de contexto de la barra superior; datos de GET /operacion/gestor/:id/dia (token + operacion.read).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Box, Button, ButtonBase, Skeleton, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores } from '../../tema/seroTheme'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDetalleGestorRequest } from '../../api/operacion'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import RutaVisitas from './componentes/RutaVisitas'
import LineaTiempo from './componentes/LineaTiempo'
import VisorFotos from './componentes/VisorFotos'
import { distanciaTexto, duracion, fechaLarga, hora, numero } from './componentes/utilidades'

const CADA_MS = 2 * 60 * 1000

const FILTROS_VISITAS = [
	{ clave: 'todas', texto: 'Todas', aplica: () => true },
	{ clave: 'incompletas', texto: 'Incompletas', aplica: (v) => v.estado === 'incompleta' },
	{ clave: 'senales', texto: 'Con señales', aplica: (v) => v.rapida || v.lejos_domicilio },
	{ clave: 'huecos', texto: 'Después de un hueco', aplica: (v) => v.hueco_previo_minutos !== null },
]

const Cifra = ({ valor, etiqueta, detalle }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography sx={{ fontSize: { xs: 28, md: 32 }, fontWeight: 300, lineHeight: 1.05, color: colores.tinta, fontFeatureSettings: '"tnum"' }}>{valor}</Typography>
		<Typography sx={{ color: colores.texto2, mt: 0.75 }}>{etiqueta}</Typography>
		{detalle && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 0.25 }}>{detalle}</Typography>}
	</Box>
)

Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node }

const DetalleGestor = () => {
	const { id_usuario: idUsuario } = useParams()
	const [busqueda] = useSearchParams()
	const fecha = busqueda.get('fecha') || undefined
	const navigate = useNavigate()
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}-${idUsuario}-${fecha ?? 'hoy'}` : ''
	const claveVigente = useRef(clave)
	claveVigente.current = clave

	const [datos, setDatos] = useState(null) // { clave, data }
	const [error, setError] = useState(null)
	const [filtro, setFiltro] = useState('todas')
	const [seleccionada, setSeleccionada] = useState(null)
	const [visor, setVisor] = useState(null) // { visita, indice }
	const puedeVer = puede('operacion', 'read')

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		try {
			const { data } = await operacionDetalleGestorRequest(contexto, idUsuario, fecha)
			if (claveVigente.current !== pedida) return
			setDatos({ clave: pedida, data })
			setError(null)
		} catch (e) {
			if (claveVigente.current !== pedida) return
			setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo cargar el detalle del gestor.') })
		}
	}, [contexto, clave, idUsuario, fecha])

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		setDatos(null)
		setError(null)
		setFiltro('todas')
		setSeleccionada(null)
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	// Si es el día en curso, se actualiza cada 2 min (sin parpadeo; se pausa con la pestaña oculta).
	const d = datos?.clave === clave ? datos.data : null
	useEffect(() => {
		if (!d?.en_curso) return undefined
		const t = setInterval(() => document.visibilityState === 'visible' && cargar(), CADA_MS)
		return () => clearInterval(t)
	}, [d?.en_curso, cargar])

	const definicion = FILTROS_VISITAS.find((f) => f.clave === filtro) ?? FILTROS_VISITAS[0]
	const visitasFiltradas = d ? d.visitas.filter(definicion.aplica) : []

	const volver = (
		<Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/operacion')}>
			Hoy en campo
		</Button>
	)

	let contenido
	if (cargandoPermisos) contenido = <Esqueleto />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Operación" descripcion="Pide a un administrador el permiso “Operación › Hoy en campo: ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else if (error) {
		const titulos = { 404: 'Este gestor no está en este proceso', 403: 'No tienes acceso a este proceso', 409: 'Operación aún no está disponible en esta plaza', 400: 'La dirección no es válida' }
		contenido = (
			<EstadoPantalla
				icono={error.status === 404 ? PersonOffOutlinedIcon : error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={titulos[error.status] ?? 'No se pudo cargar el detalle del gestor'}
				descripcion={error.status === 404 ? 'O no está a tu cargo. Revisa el proceso elegido arriba.' : error.mensaje}
				accion={[0, 500].includes(error.status) || !titulos[error.status] ? <Button variant="outlined" onClick={() => { setError(null); cargar() }}>Reintentar</Button> : volver}
			/>
		)
	} else if (!d) contenido = <Esqueleto />
	else {
		const r = d.resumen
		const a = d.asignaciones
		contenido = (
			<>
				<Box component="section" aria-label="Resumen del día" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 3, pb: 4, mb: 4, borderBottom: `1px solid ${colores.linea}` }}>
					<Cifra
						valor={numero(r.visitas)}
						etiqueta="Visitas"
						detalle={`${numero(r.completas)} completas · ${numero(r.incompletas)} incompletas${r.pendientes ? ` · ${numero(r.pendientes)} con foto pendiente` : ''}`}
					/>
					<Cifra
						valor={r.minutos_entre_visitas === null ? '—' : duracion(r.minutos_entre_visitas)}
						etiqueta="Entre la primera y la última visita"
						detalle={r.primera_visita ? `${hora(r.primera_visita)} – ${hora(r.ultima_visita)} · ${distanciaTexto(r.metros_recorridos_aprox).replace('≈ ', '≈ ')} entre visitas` : 'Sin visitas'}
					/>
					<Cifra
						valor={numero(a.pendientes)}
						etiqueta="Asignaciones pendientes"
						detalle={`Pendientes: ${numero(a.pendientes)} cuentas · Atendidas ${d.en_curso ? 'hoy' : 'ese día'}: ${numero(a.atendidas_hoy)}`}
					/>
					<Cifra
						valor={numero(r.rapidas + r.lejos_domicilio + r.huecos)}
						etiqueta="Señales para revisar"
						detalle={`${numero(r.huecos)} ${r.huecos === 1 ? 'hueco' : 'huecos'} · ${numero(r.rapidas)} ${r.rapidas === 1 ? 'rápida' : 'rápidas'} · ${numero(r.lejos_domicilio)} lejos del domicilio`}
					/>
				</Box>
				{d.visitas.length === 0 ? (
					<EstadoPantalla icono={PersonOffOutlinedIcon} titulo={d.en_curso ? 'Todavía no hay visitas hoy' : 'No registró visitas ese día'} descripcion="En este proceso." />
				) : (
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 4, alignItems: 'start' }}>
						<Box sx={{ position: { lg: 'sticky' }, top: { lg: 16 } }}>
							<RutaVisitas visitas={d.visitas} seleccionada={seleccionada} onElegir={setSeleccionada} clave={clave} />
						</Box>
						<Box component="section" aria-labelledby="titulo-linea" sx={{ minWidth: 0 }}>
							<Typography id="titulo-linea" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>
								Línea de tiempo
							</Typography>
							<Box role="group" aria-label="Filtrar visitas" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
								{FILTROS_VISITAS.map((f) => {
									const n = d.visitas.filter(f.aplica).length
									const activo = f.clave === filtro
									return (
										<ButtonBase
											key={f.clave}
											onClick={() => setFiltro(f.clave)}
											aria-pressed={activo}
											sx={{ height: 28, px: 1.25, gap: 0.75, borderRadius: 9999, fontSize: 13, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.blanco, color: activo ? colores.tinta : colores.texto2 }}
										>
											{f.texto}
											<Box component="span" sx={{ color: colores.texto3 }}>{n}</Box>
										</ButtonBase>
									)
								})}
							</Box>
							<LineaTiempo
								visitas={visitasFiltradas}
								reglas={d.reglas}
								seleccionada={seleccionada}
								onElegir={setSeleccionada}
								onVerFoto={(visita, indice) => setVisor({ visita, indice })}
							/>
						</Box>
					</Box>
				)}
			</>
		)
	}

	const descripcion = d ? (
		<Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5 }}>
			<Box component="span" sx={{ '&::first-letter': { textTransform: 'uppercase' } }}>{fechaLarga(d.fecha)}</Box>
			<Box component="span" sx={{ color: colores.texto3 }}>
				Entrada {d.gestor.entrada ? hora(d.gestor.entrada) : 'sin registro'}{d.gestor.salida ? ` · Salida ${hora(d.gestor.salida)}` : ''}
				{d.hora_simulada ? ` · hora simulada ${hora(d.generado_en)}` : ''}
			</Box>
		</Box>
	) : 'Ruta de visitas, línea de tiempo, fotos y señales del día.'

	return (
		<TemaSero>
			<Box sx={{ px: { xs: 2, md: 4 }, py: { xs: 3, md: 4 }, maxWidth: 1320, mx: 'auto', bgcolor: colores.blanco, minHeight: '100%' }}>
				<EncabezadoPagina eyebrow="Operación · beta · Detalle del gestor" titulo={d?.gestor.nombre ?? 'Detalle del gestor'} descripcion={descripcion} acciones={volver} />
				{contenido}
			</Box>
			<VisorFotos
				abierto={Boolean(visor)}
				fotos={visor?.visita.fotos ?? []}
				indice={visor?.indice ?? 0}
				cuenta={visor?.visita.cuenta}
				onCambiar={(i) => setVisor((v) => ({ ...v, indice: i }))}
				onCerrar={() => setVisor(null)}
			/>
		</TemaSero>
	)
}

const Esqueleto = () => (
	<Box aria-busy="true" aria-label="Cargando el detalle del gestor">
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
			{Array.from({ length: 4 }).map((_, i) => (
				<Box key={i}>
					<Skeleton height={48} width="50%" />
					<Skeleton width="80%" />
				</Box>
			))}
		</Box>
		<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 4 }}>
			<Skeleton variant="rectangular" height={420} sx={{ borderRadius: '4px' }} />
			<Box>{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={56} />)}</Box>
		</Box>
	</Box>
)

export default DetalleGestor

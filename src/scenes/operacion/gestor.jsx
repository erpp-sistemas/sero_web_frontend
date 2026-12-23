// S05-H5.2: Operación (beta) › detalle del gestor (/operacion/gestor/:id_usuario?fecha=AAAA-MM-DD&filtro=…).
// Ruta de visitas (no es recorrido GPS), línea de tiempo, fotos, avance de asignaciones y "Para revisar".
// Plan: docs/sprints/S05-H5.2-detalle-gestor-plan.md (y ajustes del 2026-12-01: regla de visita completa corregida,
// filtros con explicación, tarjetas que filtran, mapa y lista conectados, pendientes y exportar). S05-H5.3: pedir cambios
// de fotos (agregar, reemplazar, cambiar tipo, ocultar): docs/sprints/S05-H5.3-fotos-desde-detalle-plan.md. S05-H5.13:
// sin aprobación; se aplican al guardar y se deshacen desde el historial de la visita.
// Usa el selector de contexto de la barra superior; datos de GET /operacion/gestor/:id/dia (token + operacion.read).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Skeleton, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra, pesoLetra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { conDias, diasDeTexto } from '../../hooks/useDiasPagos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionDetalleGestorRequest, operacionExportarDetalleRequest, operacionOrdenFotoRequest } from '../../api/operacion'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import RutaVisitas from './componentes/RutaVisitas'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import LineaTiempo from './componentes/LineaTiempo'
import VisorFotos from './componentes/VisorFotos'
import DialogoPendientes from './componentes/DialogoPendientes'
import DialogoAjusteFoto from './componentes/DialogoAjusteFoto'
import DialogoUbicacion from './componentes/DialogoUbicacion'
import DialogoDeshacer from './componentes/DialogoDeshacer'
import { FILTROS_VISITAS, filtroVisitas } from './componentes/filtrosVisitas'
import { distanciaTexto, duracion, fechaLarga, hora, numero } from './componentes/utilidades'

const CADA_MS = 2 * 60 * 1000

// Número que filtra (o abre algo) al hacer clic.
const Enlace = ({ children, onClick, etiqueta }) => (
	<ButtonBase
		onClick={onClick}
		aria-label={etiqueta}
		sx={{ font: 'inherit', color: colores.marino, textDecoration: 'underline', textUnderlineOffset: 2, borderRadius: esquinas.control, verticalAlign: 'baseline', textAlign: 'left' }}
	>
		{children}
	</ButtonBase>
)
Enlace.propTypes = { children: PropTypes.node, onClick: PropTypes.func, etiqueta: PropTypes.string }

const Cifra = ({ valor, etiqueta, detalle, onValor, etiquetaValor }) => (
	<Box sx={{ minWidth: 0 }}>
		<Typography component="div" sx={{ fontSize: { xs: letra.cifraChica, md: letra.cifraMedia }, fontWeight: pesoLetra.titulo, lineHeight: 1.05, color: colores.tinta, fontFeatureSettings: '"tnum"' }}>
			{onValor ? (
				<ButtonBase onClick={onValor} aria-label={etiquetaValor} sx={{ font: 'inherit', color: 'inherit', borderRadius: esquinas.control, '&:hover': { textDecoration: 'underline' } }}>
					{valor}
				</ButtonBase>
			) : (
				valor
			)}
		</Typography>
		<Typography sx={{ color: colores.texto2, mt: 0.75 }}>{etiqueta}</Typography>
		{detalle && <Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25 }}>{detalle}</Typography>}
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node, onValor: PropTypes.func, etiquetaValor: PropTypes.string }

const DetalleGestor = () => {
	const { id_usuario: idUsuario } = useParams()
	const [busqueda, setBusqueda] = useSearchParams()
	const fecha = busqueda.get('fecha') || undefined
	const filtro = filtroVisitas(busqueda.get('filtro') || 'todas').clave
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
	const [seleccionada, setSeleccionada] = useState(null)
	const [visor, setVisor] = useState(null) // { visita, indice, fotos }
	const [ajuste, setAjuste] = useState(null) // pedido de cambio de foto (S05-H5.3)
	const [deshacer, setDeshacer] = useState(null) // { cambio, cuenta } (S05-H5.13-c)
	// S05-H5.9: corrección de ubicación (S05-H5.13: se aplica al guardar).
	const [ubicacion, setUbicacion] = useState(null) // { visita, accion }
	const [hecho, setHecho] = useState('')
	const [pendientesAbierto, setPendientesAbierto] = useState(false)
	const [exportando, setExportando] = useState(false)
	const [aviso, setAviso] = useState('')
	const puedeVer = puede('operacion', 'read')

	// El filtro vive en la dirección (?filtro=): se conserva al recargar y al compartir el enlace.
	const setFiltro = (clave_) => {
		const p = new URLSearchParams(busqueda)
		if (clave_ === 'todas') p.delete('filtro')
		else p.set('filtro', clave_)
		setBusqueda(p, { replace: true })
	}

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

	const definicion = filtroVisitas(filtro)
	const visitasFiltradas = useMemo(() => (d ? d.visitas.filter(definicion.aplica) : []), [d, definicion])
	const resaltadas = useMemo(() => (filtro === 'todas' ? null : new Set(visitasFiltradas.map((v) => v.numero))), [filtro, visitasFiltradas])

	// Clic en un punto del mapa: si su visita no está en el filtro, se quita el filtro para poder mostrarla.
	const elegirDesdeMapa = (n) => {
		if (resaltadas && !resaltadas.has(n)) setFiltro('todas')
		setSeleccionada(n)
	}

	const exportar = async () => {
		setExportando(true)
		try {
			const { data } = await operacionExportarDetalleRequest(contexto, idUsuario, fecha)
			const filas = data.visitas.filter(definicion.aplica)
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Visitas')
			hoja.columns = [
				{ header: 'N.º', key: 'numero', width: 6 },
				{ header: 'Hora', key: 'hora', width: 8 },
				{ header: 'Cuenta', key: 'cuenta', width: 18 },
				{ header: 'Estatus del predio', key: 'estatus', width: 22 },
				{ header: 'Resultado', key: 'resultado', width: 14 },
				{ header: 'Qué falta', key: 'falta', width: 44 },
				{ header: 'Distancia al domicilio (m)', key: 'domicilio', width: 24 },
				{ header: 'Para revisar', key: 'revisar', width: 60 },
			]
			filas.forEach((v) => hoja.addRow({
				numero: v.numero,
				hora: hora(v.hora),
				cuenta: v.cuenta,
				estatus: v.estatus_predio ?? '',
				resultado: v.estado === 'completa' ? 'Completa' : v.estado === 'por_sincronizar' ? 'Fotos por sincronizar' : 'Incompleta',
				falta: v.faltan.join('; '),
				domicilio: v.metros_domicilio ?? '',
				revisar: v.para_revisar.join('; '),
			}))
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = `visitas-${data.gestor.id_usuario}-${data.fecha}${filtro === 'todas' ? '' : `-${filtro}`}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} catch (e) {
			setAviso(mensajeDeError(e, 'No se pudo exportar.'))
		} finally {
			setExportando(false)
		}
	}

	const trasCambio = (texto) => {
		setAjuste(null)
		setDeshacer(null)
		setHecho(texto)
		cargar()
	}

	// S05-H5.16-a: cambia el lugar de una foto en su visita (solo horas asignadas).
	const moverFoto = async (foto, lugar, principal, visita) => {
		setAviso('')
		try {
			await operacionOrdenFotoRequest(contexto, { foto: foto.id, lugar, id_usuario: Number(d.gestor.id_usuario), fecha: d.fecha, cuenta: visita.cuenta, id_gestion: visita.id })
			trasCambio(principal ? 'Listo: es la foto principal de su tipo en esta visita.' : 'Foto movida.')
		} catch (e) {
			setAviso(mensajeDeError(e, 'No se pudo mover la foto. Intenta de nuevo.'))
		}
	}

	const acciones = (
		<>
			<Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(conDias('/operacion', diasDeTexto(busqueda.get('dias'))))}>
				Hoy en campo
			</Button>
			{puedeVer && puede('operacion', 'export') && d && d.visitas.length > 0 && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={exportando}>
					{exportando ? 'Exportando…' : filtro === 'todas' ? 'Exportar' : 'Exportar lo filtrado'}
				</Button>
			)}
		</>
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
				accion={[0, 500].includes(error.status) || !titulos[error.status] ? <Button variant="outlined" onClick={() => { setError(null); cargar() }}>Reintentar</Button> : null}
			/>
		)
	} else if (!d) contenido = <Esqueleto />
	else {
		const r = d.resumen
		const a = d.asignaciones
		const contar = (clave_) => d.visitas.filter(filtroVisitas(clave_).aplica).length
		// Visitas distintas: una visita con dos señales cuenta una vez (antes se sumaban las señales).
		const paraRevisar = d.visitas.filter((v) => ['lejos', 'rapidas', 'huecos'].some((c) => filtroVisitas(c).aplica(v))).length
		contenido = (
			<>
				{aviso && <Alert severity="warning" onClose={() => setAviso('')} sx={{ mb: 3 }}>{aviso}</Alert>}
				{hecho && <Alert severity="success" onClose={() => setHecho('')} sx={{ mb: 3 }}>{hecho}</Alert>}
				<Box component="section" aria-label="Resumen del día" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 3, pb: 4, mb: 4, borderBottom: `1px solid ${colores.linea}` }}>
					<Cifra
						valor={numero(r.visitas)}
						onValor={() => setFiltro('todas')}
						etiquetaValor="Ver todas las visitas"
						etiqueta="Visitas"
						detalle={
							<>
								<Enlace onClick={() => setFiltro('completas')} etiqueta="Ver las visitas completas">{numero(r.completas)} completas</Enlace>
								{' · '}
								<Enlace onClick={() => setFiltro('incompletas')} etiqueta="Ver las visitas incompletas">{numero(r.incompletas)} incompletas</Enlace>
								{r.por_sincronizar ? (
									<>
										{' · '}
										<Enlace onClick={() => setFiltro('por_sincronizar')} etiqueta="Ver las visitas que esperan sus fotos">{numero(r.por_sincronizar)} {r.por_sincronizar === 1 ? 'espera' : 'esperan'} sus fotos</Enlace>
									</>
								) : ''}
								{r.completas_web ? ` · ${numero(r.completas_web)} completas con una foto agregada en la web` : ''}
							</>
						}
					/>
					<Cifra
						valor={r.minutos_entre_visitas === null ? '—' : duracion(r.minutos_entre_visitas)}
						etiqueta="Entre la primera y la última visita"
						detalle={
							r.primera_visita
								? `${hora(r.primera_visita)} – ${hora(r.ultima_visita)} · Recorrió ${distanciaTexto(r.metros_recorridos_aprox)} en línea recta entre visitas`
								: 'Sin visitas'
						}
					/>
					<Cifra
						valor={numero(a.pendientes)}
						onValor={() => setPendientesAbierto(true)}
						etiquetaValor="Ver las cuentas pendientes"
						etiqueta="Cuentas asignadas sin visitar"
						detalle={
							<>
								<Enlace onClick={() => setPendientesAbierto(true)} etiqueta="Ver las cuentas asignadas sin visitar">Ver la lista</Enlace>
								{d.en_curso ? '' : ' · a la fecha de hoy'}
								{` · ${d.en_curso ? 'Hoy' : 'Ese día'} visitó ${numero(a.atendidas_hoy)} de las que tiene asignadas`}
							</>
						}
					/>
					<Cifra
						valor={numero(paraRevisar)}
						etiqueta="Visitas para revisar"
						detalle={
							<>
								{[
									['lejos', r.lejos_domicilio, 'a más de 500 m del predio'],
									['rapidas', r.rapidas, 'muy rápido y lejos de la anterior'],
									['huecos', r.huecos, 'tras más de 45 min sin visitas'],
								].filter(([, n]) => n > 0).map(([c, n, texto]) => (
									<Box key={c}><Enlace onClick={() => setFiltro(c)} etiqueta={`Ver las visitas ${texto}`}>{numero(n)} {texto}</Enlace></Box>
								))}
								{paraRevisar === 0 ? 'Nada fuera de lo normal' : 'No cambian los pagos válidos'}
							</>
						}
					/>
				</Box>
				{d.visitas.length === 0 ? (
					<EstadoPantalla icono={PersonOffOutlinedIcon} titulo={d.en_curso ? 'Todavía no hay visitas hoy' : 'No registró visitas ese día'} descripcion="En este proceso." />
				) : (
					<>
						<Box role="group" aria-label="Filtrar visitas" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1 }}>
							{FILTROS_VISITAS.map((f) => {
								const n = contar(f.clave)
								const activo = f.clave === filtro
								if (n === 0 && !activo && f.clave !== 'todas') return null
								return (
									<ButtonBase
										key={f.clave}
										onClick={() => setFiltro(f.clave)}
										aria-pressed={activo}
										sx={{ height: 28, px: 1.25, gap: 0.75, borderRadius: esquinas.pildora, fontSize: letra.apoyo, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2 }}
									>
										{f.texto}
										<Box component="span" sx={{ color: colores.texto3 }}>{n}</Box>
									</ButtonBase>
								)
							})}
						</Box>
						{definicion.explica && (
							<Box role="note" sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mb: 2, color: colores.texto2 }}>
								<InfoOutlinedIcon sx={{ fontSize: iconos.medio, color: colores.marino, mt: '1px' }} aria-hidden />
								<Typography sx={{ fontSize: letra.apoyo }}>{definicion.explica}</Typography>
							</Box>
						)}
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 4, alignItems: 'start', mt: definicion.explica ? 0 : 2 }}>
							<Box sx={{ position: { lg: 'sticky' }, top: { lg: 16 } }}>
								<LimiteMapa alto={480}>
									<RutaVisitas visitas={d.visitas} seleccionada={seleccionada} onElegir={elegirDesdeMapa} clave={clave} resaltadas={resaltadas} />
								</LimiteMapa>
							</Box>
							<Box component="section" aria-labelledby="titulo-linea" sx={{ minWidth: 0 }}>
								<Typography id="titulo-linea" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 0.5 }}>
									Línea de tiempo{filtro === 'todas' ? '' : ` · ${definicion.texto.toLowerCase()} (${visitasFiltradas.length})`}
								</Typography>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>
									Principal: la foto de cada tipo que usan Pagos Válidos y las fichas nuevas (la de hora más reciente del día). “Hora asignada”: la foto no traía su hora y el sistema le puso una para ordenarla.
								</Typography>
								<LineaTiempo
									visitas={visitasFiltradas}
									reglas={d.reglas}
									seleccionada={seleccionada}
									onElegir={setSeleccionada}
									onVerFoto={(visita, indice, fotos) => setVisor({ visita, indice, fotos: fotos ?? visita.fotos })}
									puedeFotos={d.puede_fotos}
									onAjustar={setAjuste}
									onMoverFoto={moverFoto}
									puedeUbicacion={d.puede_ubicacion}
									puedeCorregirPosicion={puede('predio_posicion', 'update')}
									onVerCuenta={puede('operacion_fotos', 'read') ? (c) => navigate(`/operacion/fotos?cuenta=${encodeURIComponent(c)}`) : undefined}
									onUbicacion={(visita, accion) => setUbicacion({ visita, accion })}
									onDeshacer={setDeshacer}
								/>
							</Box>
						</Box>
					</>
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
				{d.sincronizacion?.evaluando && (
					d.sincronizacion.ultima_llegada
						? ` · Subió fotos a las ${hora(d.sincronizacion.ultima_llegada)}`
						: ` · Todavía no sube las fotos ${d.en_curso ? 'de hoy' : 'de ese día'}`
				)}
			</Box>
		</Box>
	) : 'Ruta de visitas, línea de tiempo, fotos y lo que hay que revisar del día.'

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina eyebrow="Operación · beta · Detalle del gestor" titulo={d?.gestor.nombre ?? 'Detalle del gestor'} descripcion={descripcion} acciones={acciones} />
				{contenido}
			</Box>
			<VisorFotos
				abierto={Boolean(visor)}
				fotos={visor?.fotos ?? []}
				indice={visor?.indice ?? 0}
				cuenta={visor?.visita.cuenta}
				onCambiar={(i) => setVisor((v) => ({ ...v, indice: i }))}
				onCerrar={() => setVisor(null)}
			/>
			{contexto && d && (
				<>
					<DialogoAjusteFoto pedido={ajuste} contexto={contexto} idUsuario={idUsuario} fecha={d.fecha} motivos={d.motivos?.foto ?? []} onCerrar={() => setAjuste(null)} onHecho={trasCambio}
						pideComentario={Boolean(d.puede_fotos?.reglas) && Math.round((Date.parse(`${String(d.generado_en).slice(0, 10)}T00:00:00Z`) - Date.parse(`${d.fecha}T00:00:00Z`)) / 86400000) > d.puede_fotos.reglas.dias_maximo} />
					<DialogoDeshacer pedido={deshacer} contexto={contexto} motivos={d.motivos?.deshacer ?? []} onCerrar={() => setDeshacer(null)} onHecho={trasCambio} />
					<DialogoUbicacion pedido={ubicacion} contexto={contexto} onCerrar={() => setUbicacion(null)} onHecho={(t) => { setUbicacion(null); trasCambio(t) }} />
				</>
			)}
			{contexto && (
				<DialogoPendientes
					abierto={pendientesAbierto}
					contexto={contexto}
					idUsuario={idUsuario}
					nombre={d?.gestor.nombre}
					onCerrar={() => setPendientesAbierto(false)}
				/>
			)}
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
			<Skeleton variant="rectangular" height={420} sx={{ borderRadius: esquinas.tarjeta }} />
			<Box>{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={56} />)}</Box>
		</Box>
	</Box>
)

export default DetalleGestor

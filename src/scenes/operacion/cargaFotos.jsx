// S05-H5.7 Operación › Cargar fotos (/operacion/fotos/carga). Plan: docs/sprints/S05-H5.5-operacion-unificada-plan.md (d).
// Carpeta o ZIP con fotos nombradas cuenta_tipo_AAAAMMDD[_N].jpg → vista previa (a qué gestor y a qué visita, por hora, se
// asocia cada foto; nada se sube todavía) → se suben las confirmadas, 5 a la vez, como cambios de foto. S05-H5.13: cada
// foto se aplica al subirla (motivo de catálogo de la carga) y la carga se puede deshacer desde "Tus cargas". Si se
// interrumpe, al volver a elegir la misma carpeta o ZIP se continúa donde se quedó.
// Permiso operacion_fotos.create.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
	Alert, Box, Button, ButtonBase, Checkbox, Dialog, DialogContent, DialogTitle, IconButton, LinearProgress, MenuItem, Skeleton,
	Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CloseIcon from '@mui/icons-material/Close'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
// Iconos ya usados en el proyecto: FolderOpenOutlined y FolderZipOutlined rompían el pre-empaquetado de Vite 4 en desarrollo.
import IconoCarpeta from '@mui/icons-material/PhotoLibraryOutlined'
import IconoZip from '@mui/icons-material/UploadFile'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, fuentes, letra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import {
	operacionCancelarCargaRequest, operacionCrearCargaRequest, operacionMisCargasRequest, operacionRevisarCargaRequest, operacionSubirFotoCargaRequest,
} from '../../api/operacion'
import { leerZip } from '../../utils/leerZip'
import { ChipEstado, EncabezadoPagina, EsqueletoCampos, EstadoPantalla } from '../usuarios/componentes/comunes'
import { numero } from './componentes/utilidades'
import MotivoCambio from './componentes/MotivoCambio'
import DialogoDeshacer from './componentes/DialogoDeshacer'
import { revisarMotivo } from './componentes/ajustesFotos'

const A_LA_VEZ = 5
const POR_PAGINA = 50
const EXTENSIONES = /\.(jpe?g|png|webp)$/i
const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
const fechaHora = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)} ${f.slice(11, 16)}` : '')
const tamanoTexto = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

// Cómo se ve cada estado de la vista previa (siempre con texto, no solo color).
const VISTA = {
	ok: { tipo: 'exito', corto: 'Lista' },
	ya_tiene: { tipo: 'advertencia', corto: 'Ya tiene foto de ese tipo' },
	repetida: { tipo: 'advertencia', corto: 'Repetida' },
	ambigua: { tipo: 'advertencia', corto: 'Elige el gestor' },
	elegido: { tipo: 'exito', corto: 'Gestor elegido' }, // ambigua resuelta en la pantalla (el servidor lo vuelve a revisar)
	sin_gestion: { tipo: 'error', corto: 'Sin visita' },
	fuera_de_alcance: { tipo: 'error', corto: 'No es de tu gente' },
	fuera_de_rango: { tipo: 'error', corto: 'Fuera de fecha' },
	grande: { tipo: 'error', corto: 'Más de 8 MB' },
	nombre_invalido: { tipo: 'error', corto: 'Nombre inválido' },
}
const FILTROS = [
	{ clave: 'todas', texto: 'Todas', aplica: () => true },
	{ clave: 'listas', texto: 'Listas', aplica: (f) => f.estado === 'ok' },
	{ clave: 'revisar', texto: 'Para revisar', aplica: (f) => ['ya_tiene', 'repetida', 'ambigua', 'elegido'].includes(f.estado) },
	{ clave: 'no', texto: 'No se pueden subir', aplica: (f) => !f.se_puede_subir },
	{ clave: 'elegidas', texto: 'Elegidas', aplica: (f) => f.incluir },
]
const ESTADO_CARGA = {
	subiendo: { tipo: 'info', texto: 'Sin terminar' },
	por_aprobar: { tipo: 'advertencia', texto: 'Por aprobar (modelo anterior)' },
	terminada: { tipo: 'exito', texto: 'Aplicada' },
	descartada: { tipo: 'neutro', texto: 'Descartada' },
	cancelado: { tipo: 'neutro', texto: 'Cancelada' },
}

const Pill = ({ activo, texto, conteo, onClick }) => (
	<ButtonBase
		onClick={onClick}
		aria-pressed={activo}
		sx={{
			height: 28, px: 1.25, gap: 0.75, borderRadius: esquinas.pildora, fontSize: letra.apoyo,
			border: `1px solid ${activo ? colores.marino : colores.borde}`,
			bgcolor: activo ? colores.seleccion : colores.tarjeta,
			color: activo ? colores.tinta : colores.texto2,
			'&:hover': { bgcolor: activo ? colores.seleccion : colores.banda },
		}}
	>
		{texto}
		<Box component="span" sx={{ color: colores.texto3, fontFeatureSettings: '"tnum"' }}>{conteo}</Box>
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, texto: PropTypes.string, conteo: PropTypes.number, onClick: PropTypes.func }

const VerFoto = ({ fila, onCerrar }) => {
	const [url, setUrl] = useState(null)
	const [error, setError] = useState('')
	useEffect(() => {
		if (!fila) return undefined
		let vigente = true
		let creada = null
		setUrl(null)
		setError('')
		fila.leer().then((blob) => {
			creada = URL.createObjectURL(blob)
			if (vigente) setUrl(creada)
		}).catch((e) => vigente && setError(e?.message || 'No se pudo abrir la foto.'))
		return () => {
			vigente = false
			if (creada) URL.revokeObjectURL(creada)
		}
	}, [fila])
	if (!fila) return null
	return (
		<Dialog open onClose={onCerrar} maxWidth="md" fullWidth aria-labelledby="titulo-ver-foto">
			<DialogTitle id="titulo-ver-foto" sx={{ pr: 6 }}>
				<Typography component="span" sx={{ ...mono, fontSize: letra.cuerpo, color: colores.tinta, display: 'block' }}>{fila.nombre}</Typography>
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2, display: 'block' }}>
					{fila.gestor ? `${fila.gestor.nombre} · visita del ${fechaCorta(fila.dia)} (${fila.visitas.join(', ')})` : VISTA[fila.estado]?.corto}
				</Typography>
				<IconButton onClick={onCerrar} aria-label="Cerrar" sx={{ position: 'absolute', top: 12, right: 12 }}><CloseIcon /></IconButton>
			</DialogTitle>
			<DialogContent dividers sx={{ display: 'flex', justifyContent: 'center', bgcolor: colores.banda, minHeight: 240 }}>
				{error ? <Alert severity="error">{error}</Alert> : url ? <Box component="img" src={url} alt={fila.nombre} sx={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }} /> : <Skeleton variant="rectangular" width="100%" height={320} />}
			</DialogContent>
		</Dialog>
	)
}
VerFoto.propTypes = { fila: PropTypes.object, onCerrar: PropTypes.func.isRequired }

const CargaFotos = () => {
	const navigate = useNavigate()
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}` : ''
	const puedeCargar = puede('operacion_fotos', 'create')

	const [archivos, setArchivos] = useState([]) // [{ nombre, tamano, leer }]
	const [origen, setOrigen] = useState('') // texto: "carpeta X" o "ZIP Y"
	const [leyendo, setLeyendo] = useState(false)
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [erroresMotivo, setErroresMotivo] = useState({})
	const [deshacer, setDeshacer] = useState(null) // { carga: { id, aplicadas } } (S05-H5.13-d)
	const [revision, setRevision] = useState(null) // { filas, dias_permitidos, max_por_lote }
	const [revisando, setRevisando] = useState(false)
	const [aviso, setAviso] = useState(null) // { tipo, texto }
	const [filtro, setFiltro] = useState('todas')
	const [pagina, setPagina] = useState(0)
	const [ver, setVer] = useState(null)
	const [subida, setSubida] = useState(null) // { id, total, hechas, errores, enCurso, terminado }
	const [misCargas, setMisCargas] = useState(null)
	const detener = useRef(false)
	const inputCarpeta = useRef(null)
	const inputZip = useRef(null)

	const cargarMisCargas = useCallback(async () => {
		if (!contexto) return
		try {
			const { data } = await operacionMisCargasRequest(contexto)
			setMisCargas(data)
		} catch {
			setMisCargas({ lotes: [], error: true })
		}
	}, [contexto])

	useEffect(() => {
		if (cargandoPermisos || !puedeCargar || !contexto) return
		setArchivos([])
		setRevision(null)
		setSubida(null)
		cargarMisCargas()
	}, [clave, cargandoPermisos, puedeCargar]) // eslint-disable-line react-hooks/exhaustive-deps

	const sinTerminar = (misCargas?.lotes ?? []).find((l) => l.estado === 'subiendo') ?? null

	// --- Elegir fotos
	const tomarCarpeta = (e) => {
		const lista = [...(e.target.files ?? [])].filter((f) => EXTENSIONES.test(f.name) && !f.name.startsWith('._'))
		e.target.value = ''
		if (!lista.length) return setAviso({ tipo: 'warning', texto: 'Esa carpeta no tiene fotos JPG, PNG o WEBP.' })
		const carpeta = lista[0].webkitRelativePath?.split('/')[0] || 'elegida'
		setArchivos(lista.map((f) => ({ nombre: f.name, tamano: f.size, leer: () => Promise.resolve(f) })))
		setOrigen(`la carpeta “${carpeta}”`)
		setRevision(null)
		setSubida(null)
		setAviso(null)
		return undefined
	}
	const tomarZip = async (e) => {
		const zip = e.target.files?.[0]
		e.target.value = ''
		if (!zip) return
		setLeyendo(true)
		setAviso(null)
		try {
			const entradas = (await leerZip(zip)).filter((x) => EXTENSIONES.test(x.nombre))
			if (!entradas.length) {
				setAviso({ tipo: 'warning', texto: 'Ese ZIP no tiene fotos JPG, PNG o WEBP.' })
				return
			}
			setArchivos(entradas.map((x) => ({ nombre: x.nombre, tamano: x.tamano, leer: x.leer })))
			setOrigen(`el ZIP “${zip.name}”`)
			setRevision(null)
			setSubida(null)
		} catch (err) {
			setAviso({ tipo: 'error', texto: err?.message || 'No se pudo abrir el ZIP.' })
		} finally {
			setLeyendo(false)
		}
	}

	// --- Vista previa
	const revisar = async () => {
		setRevisando(true)
		setAviso(null)
		try {
			const { data } = await operacionRevisarCargaRequest(contexto, archivos.map((a) => ({ nombre: a.nombre, tamano: a.tamano })))
			setRevision({
				dias: data.dias_permitidos,
				max: data.max_por_lote,
				filas: data.archivos.map((f) => ({ ...f, leer: archivos[f.i].leer, id_gestor: f.gestor?.id ?? null })),
			})
			setFiltro('todas')
			setPagina(0)
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo revisar la carga.') })
		} finally {
			setRevisando(false)
		}
	}

	const cambiarFila = (i, cambios) => setRevision((r) => ({ ...r, filas: r.filas.map((f) => (f.i === i ? { ...f, ...cambios } : f)) }))
	const elegirGestor = (fila, idGestor) => {
		const opcion = fila.opciones.find((o) => o.id === idGestor)
		cambiarFila(fila.i, { id_gestor: idGestor, gestor: opcion ? { id: opcion.id, nombre: opcion.nombre } : null, visitas: opcion?.visitas ?? [], incluir: Boolean(opcion), estado: opcion ? 'elegido' : 'ambigua' })
	}

	const filas = revision?.filas ?? []
	const elegidas = filas.filter((f) => f.incluir)
	const definicion = FILTROS.find((f) => f.clave === filtro) ?? FILTROS[0]
	const filtradas = filas.filter(definicion.aplica)
	const visibles = filtradas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)

	// --- Subir
	const subirTareas = async (idCarga, tareas) => {
		detener.current = false
		let siguiente = 0
		const trabajador = async () => {
			while (siguiente < tareas.length && !detener.current) {
				const t = tareas[siguiente++]
				t.marcar?.({ subida: 'subiendo', error: '' })
				try {
					const blob = await t.leer()
					await operacionSubirFotoCargaRequest(contexto, idCarga, t.n, blob)
					t.marcar?.({ subida: 'subida' })
					setSubida((s) => ({ ...s, hechas: s.hechas + 1 }))
				} catch (e) {
					const texto = mensajeDeError(e, 'No se pudo subir.')
					t.marcar?.({ subida: 'error', error: texto })
					setSubida((s) => ({ ...s, errores: [...s.errores, { nombre: t.nombre, texto }] }))
				}
			}
		}
		await Promise.all(Array.from({ length: A_LA_VEZ }, trabajador))
		setSubida((s) => ({ ...s, enCurso: false, terminado: !detener.current }))
		cargarMisCargas()
	}

	const subir = async () => {
		const errores = revisarMotivo(motivo, comentario)
		setErroresMotivo(errores)
		if (Object.keys(errores).length) return undefined
		setAviso(null)
		try {
			const { data } = await operacionCrearCargaRequest(contexto, {
				motivo,
				...(comentario.trim() ? { comentario: comentario.trim() } : {}),
				archivos: elegidas.map((f) => ({ nombre: f.nombre, tamano: f.tamano, id_gestor: f.id_gestor })),
			})
			setSubida({ id: data.id, total: data.total, hechas: 0, errores: [], enCurso: true, terminado: false })
			const tareas = data.archivos.map((a, k) => ({ n: a.n, nombre: a.nombre, leer: elegidas[k].leer, marcar: (c) => cambiarFila(elegidas[k].i, c) }))
			await subirTareas(data.id, tareas)
		} catch (e) {
			const detalle = e?.response?.data?.detalle
			setAviso({ tipo: 'error', texto: `${mensajeDeError(e, 'No se pudo crear la carga.')}${detalle?.length ? ` (${detalle.slice(0, 3).map((x) => x.nombre).join(', ')}${detalle.length > 3 ? '…' : ''})` : ''}` })
		}
		return undefined
	}

	// Continuar una carga sin terminar con la carpeta o el ZIP elegido (se empareja por nombre y tamaño).
	const continuar = async () => {
		const faltan = (sinTerminar.archivos ?? []).filter((a) => a.estado !== 'subida' && a.estado !== 'cancelada')
		const porClave = new Map(archivos.map((a) => [`${a.nombre}|${a.tamano}`, a]))
		const tareas = faltan.filter((a) => porClave.has(`${a.nombre}|${a.tamano}`)).map((a) => ({ n: a.n, nombre: a.nombre, leer: porClave.get(`${a.nombre}|${a.tamano}`).leer }))
		const noEstan = faltan.length - tareas.length
		setSubida({ id: sinTerminar.id, total: sinTerminar.total, hechas: sinTerminar.subidas, errores: [], enCurso: true, terminado: false, noEstan })
		await subirTareas(sinTerminar.id, tareas)
	}

	const cancelar = async (idCarga) => {
		try {
			const { data } = await operacionCancelarCargaRequest(contexto, idCarga)
			setAviso({ tipo: 'success', texto: data.estado === 'cancelado' ? 'Carga cancelada.' : `Se canceló lo que faltaba (${numero(data.canceladas)}). Lo ya subido queda aplicado.` })
			setSubida(null)
			cargarMisCargas()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo cancelar.') })
		}
	}

	// --- Pantalla
	const conteoDe = (f) => filas.filter(f.aplica).length
	const listoParaSubir = elegidas.length > 0 && elegidas.length <= (revision?.max ?? 500) && !subida?.enCurso
	const acciones = (
		<Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/operacion')}>Hoy en campo</Button>
	)

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoCampos campos={4} columnas={1} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeCargar) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No puedes cargar fotos" descripcion="Pide a un administrador el permiso “Operación › Fotos: agregar”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior: las fotos se buscan en las visitas de ese proceso." />
	else {
		contenido = (
			<>
				{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 3 }}>{aviso.texto}</Alert>}
				{sinTerminar && !subida && (
					<Alert severity="info" sx={{ mb: 3 }} action={<Button color="inherit" onClick={() => cancelar(sinTerminar.id)}>Cancelar lo que falta</Button>}>
						Tienes una carga sin terminar (#{sinTerminar.id}): {numero(sinTerminar.subidas)} de {numero(sinTerminar.total)} fotos subidas.
						{archivos.length ? ' Puedes continuarla con las fotos que elegiste.' : ' Elige la misma carpeta o ZIP para continuarla.'}
						{archivos.length > 0 && <Button variant="outlined" size="small" onClick={continuar} sx={{ ml: 1, height: 28 }}>Continuar la carga #{sinTerminar.id}</Button>}
					</Alert>
				)}

				{/* 1. Elegir */}
				<Box component="section" aria-labelledby="paso-1" sx={{ mb: 4 }}>
					<Typography id="paso-1" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1 }}>1. Elige las fotos</Typography>
					<Typography sx={{ color: colores.texto2, mb: 2 }}>
						Cada foto se llama <Box component="span" sx={mono}>cuenta_tipo_AAAAMMDD.jpg</Box>: tipo <b>fachada</b> o <b>evidencia</b> y el día de la visita
						(últimos {revision?.dias ?? 14} días). Ejemplo: <Box component="span" sx={mono}>123-456-789_fachada_20261117.jpg</Box>; otra del mismo tipo y día: <Box component="span" sx={mono}>…_20261117_2.jpg</Box>. JPG, PNG o WEBP de hasta 8 MB.
					</Typography>
					<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
						<Button variant="outlined" startIcon={<IconoCarpeta />} onClick={() => inputCarpeta.current?.click()} disabled={subida?.enCurso}>Elegir carpeta</Button>
						<Button variant="outlined" startIcon={<IconoZip />} onClick={() => inputZip.current?.click()} disabled={leyendo || subida?.enCurso}>{leyendo ? 'Abriendo ZIP…' : 'Elegir ZIP'}</Button>
						<input ref={inputCarpeta} type="file" hidden multiple webkitdirectory="" onChange={tomarCarpeta} aria-label="Carpeta de fotos" />
						<input ref={inputZip} type="file" hidden accept=".zip,application/zip" onChange={tomarZip} aria-label="ZIP de fotos" />
						{archivos.length > 0 && (
							<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
								{numero(archivos.length)} {archivos.length === 1 ? 'foto' : 'fotos'} en {origen} · {tamanoTexto(archivos.reduce((s, a) => s + a.tamano, 0))}
							</Typography>
						)}
					</Box>
				</Box>

				{/* 2. Motivo */}
				<Box component="section" aria-labelledby="paso-2" sx={{ mb: 4, maxWidth: 720 }}>
					<Typography id="paso-2" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1 }}>2. Motivo</Typography>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
						<MotivoCambio id="carga" motivos={misCargas?.motivos?.foto ?? []} motivo={motivo} comentario={comentario} onMotivo={setMotivo} onComentario={setComentario} errores={erroresMotivo} ayudaComentario="Se guarda en cada foto y en su historial." />
					</Box>
				</Box>

				{/* 3. Revisar */}
				<Box component="section" aria-labelledby="paso-3" sx={{ mb: 4 }}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, flexWrap: 'wrap', mb: 2 }}>
						<Box>
							<Typography id="paso-3" variant="h2" component="h2" sx={{ color: colores.tinta }}>3. Revisa antes de subir</Typography>
							<Typography sx={{ color: colores.texto2, mt: 0.5 }}>A qué gestor y a qué visita se asocia cada foto. Nada se sube hasta que confirmes.</Typography>
						</Box>
						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<Button variant="outlined" onClick={revisar} disabled={!archivos.length || revisando || subida?.enCurso}>{revisando ? 'Revisando…' : revision ? 'Volver a revisar' : 'Revisar fotos'}</Button>
							<Button variant="contained" onClick={subir} disabled={!listoParaSubir}>
								{subida?.enCurso ? 'Subiendo…' : `Subir ${numero(elegidas.length)} ${elegidas.length === 1 ? 'foto' : 'fotos'}`}
							</Button>
						</Box>
					</Box>
					{revision && elegidas.length > revision.max && (
						<Alert severity="warning" sx={{ mb: 2 }}>Una carga puede tener hasta {numero(revision.max)} fotos y elegiste {numero(elegidas.length)}. Quita algunas o divide la carpeta.</Alert>
					)}
					{subida && (
						<Box sx={{ mb: 2, p: 2, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }} aria-live="polite">
							<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, mb: 1 }}>
								{subida.enCurso ? `Subiendo la carga #${subida.id}: ` : `Carga #${subida.id}: `}
								{numero(subida.hechas)} de {numero(subida.total)} fotos subidas{subida.errores.length ? ` · ${numero(subida.errores.length)} con error` : ''}
								{subida.noEstan ? ` · ${numero(subida.noEstan)} no están en lo que elegiste` : ''}
							</Typography>
							<LinearProgress variant="determinate" value={subida.total ? (subida.hechas / subida.total) * 100 : 0} sx={{ height: 6, borderRadius: esquinas.pildora, bgcolor: colores.seleccion, '& .MuiLinearProgress-bar': { bgcolor: colores.marino } }} />
							{!subida.enCurso && subida.hechas >= subida.total && (
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.exito, mt: 1 }}>Listo: las fotos ya cuentan en sus visitas. Si algo salió mal, usa “Deshacer carga” en “Tus cargas”.</Typography>
							)}
							{subida.errores.length > 0 && (
								<Box sx={{ mt: 1 }}>
									{subida.errores.slice(0, 5).map((x) => <Typography key={x.nombre} sx={{ fontSize: letra.apoyo, color: colores.error }}><Box component="span" sx={mono}>{x.nombre}</Box>: {x.texto}</Typography>)}
									{!subida.enCurso && <Button size="small" sx={{ mt: 1 }} onClick={() => { setSubida(null); cargarMisCargas() }}>Reintentar las que fallaron ›</Button>}
								</Box>
							)}
							{subida.enCurso && <Button size="small" sx={{ mt: 1, color: colores.error }} onClick={() => { detener.current = true }}>Detener (podrás continuar después)</Button>}
						</Box>
					)}
					{!revision ? (
						<Typography sx={{ color: colores.texto3, fontSize: letra.cuerpo }}>{archivos.length ? 'Presiona “Revisar fotos”.' : 'Primero elige una carpeta o un ZIP.'}</Typography>
					) : (
						<>
							<Box role="group" aria-label="Filtrar fotos" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
								{FILTROS.map((f) => <Pill key={f.clave} activo={filtro === f.clave} texto={f.texto} conteo={conteoDe(f)} onClick={() => { setFiltro(f.clave); setPagina(0) }} />)}
							</Box>
							<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
								<Table size="small" stickyHeader aria-label="Vista previa de la carga" sx={{ minWidth: 1000, '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }}>
									<TableHead>
										<TableRow>
											<TableCell padding="checkbox">Subir</TableCell>
											<TableCell>Archivo</TableCell>
											<TableCell>Cuenta</TableCell>
											<TableCell>Tipo</TableCell>
											<TableCell>Día</TableCell>
											<TableCell>Gestor</TableCell>
											<TableCell>Visita (hora)</TableCell>
											<TableCell>Estado</TableCell>
											<TableCell />
										</TableRow>
									</TableHead>
									<TableBody>
										{visibles.length === 0 && (
											<TableRow><TableCell colSpan={9} sx={{ textAlign: 'center', color: colores.texto2, py: 3 }}>Nada en este filtro.</TableCell></TableRow>
										)}
										{visibles.map((f) => (
											<TableRow key={f.i} hover>
												<TableCell padding="checkbox">
													<Checkbox
														size="small"
														checked={Boolean(f.incluir)}
														disabled={!f.se_puede_subir || !f.gestor || Boolean(subida) || f.subida === 'subida'}
														onChange={(e) => cambiarFila(f.i, { incluir: e.target.checked })}
														inputProps={{ 'aria-label': `Subir ${f.nombre}` }}
													/>
												</TableCell>
												<TableCell sx={{ ...mono, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={f.nombre}>{f.nombre}</TableCell>
												<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{f.cuenta ?? '—'}</TableCell>
												<TableCell>{f.tipo === 'fachada' ? 'Fachada' : f.tipo === 'evidencia' ? 'Evidencia' : '—'}</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{f.dia ? fechaCorta(f.dia) : '—'}</TableCell>
												<TableCell sx={{ minWidth: 180 }}>
													{f.opciones?.length > 1 && !subida ? (
														<TextField
															select size="small" fullWidth value={f.id_gestor ?? ''}
															onChange={(e) => elegirGestor(f, Number(e.target.value))}
															SelectProps={{ displayEmpty: true }}
															inputProps={{ 'aria-label': `Gestor de ${f.nombre}` }}
															sx={{ '& .MuiInputBase-root': { height: 30, fontSize: letra.apoyo } }}
														>
															<MenuItem value="" disabled>Elige el gestor</MenuItem>
															{f.opciones.map((o) => <MenuItem key={o.id} value={o.id}>{o.nombre} ({o.visitas.join(', ')})</MenuItem>)}
														</TextField>
													) : (
														f.gestor?.nombre ?? <Box component="span" sx={{ color: colores.texto3 }}>—</Box>
													)}
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
													{f.visitas?.length ? f.visitas.join(', ') : <Box component="span" sx={{ color: colores.texto3 }}>—</Box>}
												</TableCell>
												<TableCell sx={{ whiteSpace: 'nowrap' }} title={f.error || f.mensaje}>
													{f.subida === 'subida' ? <ChipEstado tipo="exito">Subida</ChipEstado>
														: f.subida === 'subiendo' ? <ChipEstado tipo="info">Subiendo…</ChipEstado>
															: f.subida === 'error' ? <ChipEstado tipo="error">No se subió</ChipEstado>
																: <ChipEstado tipo={VISTA[f.estado]?.tipo ?? 'neutro'}>{VISTA[f.estado]?.corto ?? f.estado}</ChipEstado>}
												</TableCell>
												<TableCell>
													{f.se_puede_subir && <Button size="small" sx={{ height: 28, color: colores.marino }} onClick={() => setVer(f)}>Ver</Button>}
												</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</TableContainer>
							{filtradas.length > POR_PAGINA && (
								<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1.5 }}>
									<Button size="small" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>‹ Anteriores</Button>
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{numero(pagina * POR_PAGINA + 1)}–{numero(Math.min(filtradas.length, (pagina + 1) * POR_PAGINA))} de {numero(filtradas.length)}</Typography>
									<Button size="small" disabled={(pagina + 1) * POR_PAGINA >= filtradas.length} onClick={() => setPagina((p) => p + 1)}>Siguientes ›</Button>
								</Box>
							)}
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 1.5 }}>
								Las marcadas “Para revisar” no se suben salvo que las elijas. Pasa el cursor sobre el estado para ver el detalle.
							</Typography>
						</>
					)}
				</Box>

				{/* Mis cargas */}
				<Box component="section" aria-labelledby="mis-cargas" sx={{ pt: 4, borderTop: `1px solid ${colores.linea}` }}>
					<Typography id="mis-cargas" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 2 }}>Tus cargas en este proceso</Typography>
					{!misCargas ? <Skeleton height={64} /> : misCargas.lotes.length === 0 ? (
						<Typography sx={{ color: colores.texto2 }}>Todavía no has subido fotos aquí.</Typography>
					) : (
						<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
							<Table size="small" aria-label="Tus cargas" sx={{ minWidth: 760, '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }}>
								<TableHead>
									<TableRow>
										<TableCell>Carga</TableCell>
										<TableCell>Creada</TableCell>
										<TableCell>Estado</TableCell>
										<TableCell sx={{ textAlign: 'right' }}>Subidas</TableCell>
										<TableCell sx={{ textAlign: 'right' }}>Aplicadas</TableCell>
										<TableCell sx={{ textAlign: 'right' }}>Deshechas</TableCell>
										<TableCell>Motivo</TableCell>
										<TableCell><Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Acciones</Box></TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{misCargas.lotes.map((l) => (
										<TableRow key={l.id} hover>
											<TableCell sx={mono}>#{l.id}</TableCell>
											<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fechaHora(l.creado_en)}</TableCell>
											<TableCell><ChipEstado tipo={ESTADO_CARGA[l.estado]?.tipo ?? 'neutro'}>{ESTADO_CARGA[l.estado]?.texto ?? l.estado}</ChipEstado></TableCell>
											<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{numero(l.subidas)} / {numero(l.total)}</TableCell>
											<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"', color: l.aplicadas ? colores.exito : colores.tinta }}>{numero(l.aplicadas)}</TableCell>
											<TableCell sx={{ textAlign: 'right', fontFeatureSettings: '"tnum"' }}>{numero(l.deshechas)}</TableCell>
											<TableCell sx={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={l.motivo}>{l.motivo}</TableCell>
											<TableCell sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
												{l.puede_deshacer && (
													<Button size="small" sx={{ height: 32, fontSize: letra.apoyo }} onClick={() => setDeshacer({ carga: { id: l.id, aplicadas: l.aplicadas } })}>Deshacer carga</Button>
												)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
					)}
				</Box>
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Cargar fotos"
					descripcion="Sube las fotos que faltan en visitas recientes. Cada foto cuenta al subirla y la carga se puede deshacer."
					acciones={acciones}
				/>
				{contenido}
			</Box>
			<VerFoto fila={ver} onCerrar={() => setVer(null)} />
			<DialogoDeshacer
				pedido={deshacer}
				contexto={contexto}
				motivos={misCargas?.motivos?.deshacer ?? []}
				onCerrar={() => setDeshacer(null)}
				onHecho={(texto, datos) => { setDeshacer(null); setAviso({ tipo: datos?.saltadas?.length ? 'warning' : 'success', texto }); cargarMisCargas() }}
			/>
		</TemaSero>
	)
}

export default CargaFotos

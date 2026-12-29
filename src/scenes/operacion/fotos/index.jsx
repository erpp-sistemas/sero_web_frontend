// S05-H5.16-b Operación › Fotos de las visitas (/operacion/fotos?pestana=…&cuenta=…). Plan:
// docs/sprints/S05-H5.16-fotos-plan.md. Ver: operacion_fotos.read; subir: operacion_fotos.create. Usa el selector de
// contexto de la barra superior y busca en todos los procesos del servicio que la persona tiene asignados.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Tab, Tabs } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import useAnterior from '../../../hooks/useAnterior'
import TemaSero from '../../../tema/TemaSero'
import { colores, estiloPagina } from '../../../tema/nombres'
import useMisPermisos from '../../../hooks/useMisPermisos'
import { conDias, diasDeTexto } from '../../../hooks/useDiasPagos'
import useContexto from '../../../hooks/useContexto'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCancelarCargaRequest, operacionMisCargasRequest } from '../../../api/operacion'
import { EncabezadoPagina, EsqueletoCampos, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { numero } from '../componentes/utilidades'
import useCarga from './useCarga'
import UnaPorUna from './UnaPorUna'
import MisCargas from './MisCargas'
import ArchivosNombre from './ArchivosNombre'
import CapturaRapida from './CapturaRapida'
import InstruccionesFotos from './InstruccionesFotos'
import { ACEPTA } from './comun'

const PESTANAS = [
	{ clave: 'archivos', texto: 'Archivos con nombre', requiere: 'crear' },
	{ clave: 'captura', texto: 'Captura rápida', requiere: 'crear' },
	{ clave: 'una', texto: 'Una por una' },
	{ clave: 'cargas', texto: 'Mis cargas', requiere: 'crear' },
]

const FotosVisitas = () => {
	const navigate = useNavigate()
	const [busqueda, setBusqueda] = useSearchParams()
	// Si arriba ya dice "‹ Volver a…" hacia ahí, no se repite el botón.
	const vieneDeHoy = useAnterior().anterior?.pathname === '/operacion'
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(
		() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null),
		[plaza, servicio, proceso],
	)
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}` : ''
	const puedeVer = puede('operacion_fotos', 'read')
	const puedeCrear = puede('operacion_fotos', 'create')

	const [misCargas, setMisCargas] = useState(null)
	const [aviso, setAviso] = useState(null)
	const inputContinuar = useRef(null)
	const [entrega, setEntrega] = useState(null) // fotos "por revisar" que pasan de Archivos a Captura rápida
	const [fechaVisitas, setFechaVisitas] = useState(null) // S05-H5.18-a: fecha de toda la carga (opcional), la misma en Archivos y Captura

	const cargarMisCargas = useCallback(async () => {
		if (!contexto || !puedeCrear) return
		try {
			const { data } = await operacionMisCargasRequest(contexto)
			setMisCargas(data)
		} catch {
			setMisCargas({ lotes: [], error: true })
		}
	}, [contexto, puedeCrear])

	const carga = useCarga(contexto, cargarMisCargas)

	useEffect(() => {
		if (cargandoPermisos || !puedeVer) return
		setMisCargas(null)
		carga.limpiar()
		cargarMisCargas()
	}, [clave, cargandoPermisos, puedeVer, puedeCrear]) // eslint-disable-line react-hooks/exhaustive-deps

	const pestanas = PESTANAS.filter((p) => p.requiere !== 'crear' || puedeCrear)
	// Sin ?pestana: con ?cuenta se abre "Una por una"; si no, la primera (la forma más automática).
	const pedida = busqueda.get('pestana') ?? (busqueda.get('cuenta') ? 'una' : pestanas[0].clave)
	const pestana = pestanas.find((p) => p.clave === pedida)?.clave ?? 'una'
	const irA = (valor, extra = {}) => {
		const p = new URLSearchParams(busqueda)
		p.set('pestana', valor)
		Object.entries(extra).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
		setBusqueda(p, { replace: true })
	}

	const sinTerminar = (misCargas?.lotes ?? []).find((l) => l.estado === 'subiendo') ?? null
	const continuar = async (e) => {
		const archivos = [...(e.target.files ?? [])]
		e.target.value = ''
		if (sinTerminar && archivos.length) await carga.continuar(sinTerminar, archivos)
	}
	const cancelar = async (id) => {
		try {
			const { data } = await operacionCancelarCargaRequest(contexto, id)
			setAviso({ tipo: 'success', texto: data.estado === 'cancelado' ? 'Carga cancelada.' : `Se canceló lo que faltaba (${numero(data.canceladas)}). Lo ya subido queda aplicado.` })
			carga.limpiar()
			cargarMisCargas()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo cancelar.') })
		}
	}

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoCampos campos={3} columnas={1} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a las fotos de las visitas" descripcion="Pide a un administrador el permiso “Fotos de las visitas: ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else {
		contenido = (
			<>
				{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
				{sinTerminar && !carga.subida?.enCurso && (
					<Alert severity="info" sx={{ mb: 2 }}>
						Tienes una carga sin terminar (#{sinTerminar.id}): {numero(sinTerminar.subidas)} de {numero(sinTerminar.total)} fotos subidas.
						Elige otra vez los mismos archivos para continuarla.
						<Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
							<Button variant="outlined" size="small" sx={{ height: 32 }} onClick={() => inputContinuar.current?.click()}>Elegir archivos y continuar</Button>
							<Button size="small" sx={{ height: 32 }} onClick={() => cancelar(sinTerminar.id)}>Cancelar lo que falta</Button>
						</Box>
						<input ref={inputContinuar} type="file" hidden multiple accept={ACEPTA} onChange={continuar} aria-label="Archivos para continuar la carga" />
					</Alert>
				)}
				<InstruccionesFotos />
				<Tabs value={pestana} onChange={(_, v) => irA(v)} aria-label="Formas de subir fotos" data-ayuda="fotos-formas" variant="scrollable" sx={{ mb: 2, borderBottom: `1px solid ${colores.linea}` }}>
					{pestanas.map((p) => <Tab key={p.clave} value={p.clave} label={p.clave === 'cargas' && misCargas?.lotes?.length ? `${p.texto} (${misCargas.lotes.length})` : p.texto} sx={{ textTransform: 'none' }} />)}
				</Tabs>
				{/* Se ocultan en vez de desmontarse: lo que está "por subir" no se pierde al cambiar de pestaña. */}
				{puedeCrear && (
					<Box hidden={pestana !== 'archivos'} key={`archivos-${clave}`}>
						<ArchivosNombre
							contexto={contexto}
							datosCargas={misCargas}
							carga={carga}
							fechaVisitas={fechaVisitas}
							onFecha={setFechaVisitas}
							onCapturar={(filas) => {
								setEntrega({ id: Date.now(), fotos: filas.map((f) => ({ clave: f.clave, nombre: f.nombre, tamano: f.tamano, leer: f.leer, cuenta: f.cuenta ?? undefined, tipo: f.tipo ?? undefined, fecha: f.fecha_origen === 'nombre' ? f.fecha : undefined })) })
								irA('captura')
							}}
						/>
					</Box>
				)}
				{puedeCrear && (
					<Box hidden={pestana !== 'captura'} key={`captura-${clave}`}>
						<CapturaRapida contexto={contexto} datosCargas={misCargas} carga={carga} entrega={entrega} activa={pestana === 'captura'} fechaVisitas={fechaVisitas} onFecha={setFechaVisitas} />
					</Box>
				)}
				<Box hidden={pestana !== 'una'} key={`una-${clave}`}>
					<UnaPorUna activa={pestana === 'una'} contexto={contexto} datosCargas={misCargas} carga={carga} cuenta={busqueda.get('cuenta') ?? ''} onCuenta={(c) => irA('una', { cuenta: c })} />
				</Box>
				{pestana === 'cargas' && <MisCargas datos={misCargas} contexto={contexto} onCambio={cargarMisCargas} />}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Operación · beta"
					titulo="Fotos de las visitas"
					descripcion="Completa las fotos de las visitas. Cada foto cuenta al subirla, también en Pagos Válidos y las fichas nuevas, y se puede deshacer."
					acciones={puede('operacion', 'read') && !vieneDeHoy ? <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(conDias('/operacion', diasDeTexto(busqueda.get('dias'))), { state: { desdeMenu: true } })}>Hoy en campo</Button> : null}
				/>
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default FotosVisitas

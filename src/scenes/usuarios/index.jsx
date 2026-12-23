// S02-H2.4: lista de usuarios (DESIGN.md: encabezado, filtros como pills, tabla compacta, estados).
// Datos de GET /admin/usuarios (el backend filtra por alcance: Superadmin y Director ven a todos).
// S07-b: último ingreso (bajo el acceso), filtros "Sin app" y "Sin plazas", selección con acciones en grupo (vista previa antes de aplicar;
// POST /admin/usuarios/lote) y "Crear parecido" (abre el alta copiando a esa persona).
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import {
	Alert,
	Autocomplete,
	Box,
	Button,
	ButtonBase,
	Checkbox,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	InputAdornment,
	MenuItem,
	OutlinedInput,
	Select,
	Skeleton,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TablePagination,
	TableRow,
	TextField,
	Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, letra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import { listarUsuariosRequest, loteUsuariosRequest, obtenerCatalogosUsuariosRequest, mensajeDeError } from '../../api/usuariosAdmin'
import { ChipEstado, EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from './componentes/comunes'
import { focoVisible, nombreCompleto } from './componentes/utilidades'

const ESTADOS_FILTRO = [
	{ valor: 'activo', texto: 'Activos' },
	{ valor: 'inactivo', texto: 'Inactivos' },
	{ valor: 'todos', texto: 'Todos' },
]

const CLAVE_DENSIDAD = 'sero.usuarios.densidad'
const leerDensidad = () => {
	try {
		return localStorage.getItem(CLAVE_DENSIDAD) === 'comoda' ? 'comoda' : 'compacta'
	} catch {
		return 'compacta'
	}
}

const Pill = ({ activo, onClick, children }) => (
	<ButtonBase
		onClick={onClick}
		aria-pressed={activo}
		sx={{
			height: 32,
			px: 1.5,
			borderRadius: esquinas.pildora,
			fontSize: letra.apoyo,
			border: `1px solid ${activo ? colores.marino : colores.borde}`,
			bgcolor: activo ? colores.seleccion : colores.tarjeta,
			color: activo ? colores.tinta : colores.texto2,
			fontWeight: activo ? 500 : 400,
			...focoVisible,
		}}
	>
		{children}
	</ButtonBase>
)

Pill.propTypes = { activo: PropTypes.bool, onClick: PropTypes.func, children: PropTypes.node }

const estiloSelect = { height: 32, fontSize: letra.apoyo, minWidth: 160, bgcolor: colores.tarjeta, borderRadius: esquinas.pildora, '& .MuiSelect-select': { py: 0, pl: 1.5 } }

// Marca de orden de bytes: Excel abre el CSV con acentos correctos
const BOM = String.fromCharCode(0xfeff)

const exportarCsv = (usuarios) => {
	const columnas = ['Nombre', 'Correo', 'Rol', 'Plazas', 'Web', 'App', 'Estado', 'Excepciones']
	const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
	const filas = usuarios.map((u) =>
		[nombreCompleto(u), u.usuario, u.rol, u.plazas, u.acceso_web ? 'Sí' : 'No', u.acceso_app ? 'Sí' : 'No', u.activo ? 'Activo' : 'Inactivo', u.excepciones]
			.map(celda)
			.join(','),
	)
	const blob = new Blob([`${BOM}${[columnas.map(celda).join(','), ...filas].join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = `usuarios-${new Date().toISOString().slice(0, 10)}.csv`
	a.click()
	URL.revokeObjectURL(url)
}

// S07-b: último ingreso en palabras (la fecha ya viene en hora de México).
const hoyMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
const textoIngreso = (t) => {
	if (!t) return 'Nunca'
	const dia = t.slice(0, 10)
	const dias = Math.round((Date.parse(`${hoyMexico()}T00:00:00Z`) - Date.parse(`${dia}T00:00:00Z`)) / 86400000)
	if (dias <= 0) return `Hoy, ${t.slice(11, 16)}`
	if (dias === 1) return `Ayer, ${t.slice(11, 16)}`
	if (dias < 7) return `Hace ${dias} días`
	return `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`
}

const ACCIONES_LOTE = {
	activar: { texto: 'Activar', permiso: 'usuarios.deactivate', explica: 'Vuelven a quedar activas. Revisa su acceso a la web antes de avisarles.' },
	desactivar: { texto: 'Desactivar', permiso: 'usuarios.deactivate', explica: 'Dejan de entrar a la web y a la app (se les quita también en la app).' },
	cambiar_jefe: { texto: 'Cambiar jefe', permiso: 'usuarios.update', explica: 'Todas quedan con el mismo jefe directo (o sin jefe). Con las reglas de siempre: rol de mayor nivel y al menos una plaza en común.' },
	agregar_alcance: { texto: 'Agregar proceso', permiso: 'usuarios.update', explica: 'Se agregan los procesos elegidos a lo que ya tiene cada persona.' },
	quitar_alcance: { texto: 'Quitar proceso', permiso: 'usuarios.update', explica: 'Se quitan los procesos elegidos. Un Gestor o un Coordinador debe quedar con al menos uno.' },
}
const TONO_RESULTADO = { ok: 'exito', sin_cambios: 'neutro', error: 'error' }
const TEXTO_RESULTADO = { ok: 'Cambia', sin_cambios: 'Sin cambios', error: 'No se puede' }

// Acciones en grupo: elegir los datos → vista previa (no cambia nada) → aplicar → resultado por persona.
const DialogoLote = ({ accion, ids, catalogos, onCerrar, onHecho }) => {
	const [jefe, setJefe] = useState(null)
	const [procesos, setProcesos] = useState([])
	const [fase, setFase] = useState('datos') // datos | vista | hecho
	const [respuesta, setRespuesta] = useState(null)
	const [ocupado, setOcupado] = useState(false)
	const [error, setError] = useState('')
	const opcionesProceso = useMemo(() => (catalogos?.arbol ?? []).flatMap((p) => p.servicios.flatMap((sv) => sv.procesos.map((pr) => ({
		id_plaza: p.id_plaza, id_servicio: sv.id_servicio, id_proceso: pr.id_proceso, texto: `${p.nombre} › ${sv.nombre} › ${pr.nombre}`,
	})))), [catalogos])
	const def = ACCIONES_LOTE[accion]
	const conProcesos = ['agregar_alcance', 'quitar_alcance'].includes(accion)
	const cuerpo = (aplicar) => ({
		accion, ids, aplicar,
		...(accion === 'cambiar_jefe' ? { id_supervisor: jefe?.id_usuario ?? null } : {}),
		...(conProcesos ? { alcance: procesos.map(({ id_plaza, id_servicio, id_proceso }) => ({ id_plaza, id_servicio, id_proceso })) } : {}),
	})
	const pedir = async (aplicar) => {
		if (conProcesos && !procesos.length) {
			setError('Elige al menos un proceso.')
			return
		}
		setOcupado(true)
		setError('')
		try {
			const { data } = await loteUsuariosRequest(cuerpo(aplicar))
			setRespuesta(data)
			setFase(aplicar ? 'hecho' : 'vista')
			if (aplicar) onHecho()
		} catch (e) {
			setError(mensajeDeError(e))
		} finally {
			setOcupado(false)
		}
	}
	const r = respuesta?.resumen
	return (
		<Dialog open onClose={ocupado ? undefined : onCerrar} maxWidth="md" fullWidth aria-labelledby="lote-titulo">
			<DialogTitle id="lote-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>{def.texto} · {ids.length} {ids.length === 1 ? 'persona' : 'personas'}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{def.explica}</Typography>
				{fase === 'datos' && accion === 'cambiar_jefe' && (
					<Autocomplete
						options={catalogos?.jefes ?? []}
						value={jefe}
						onChange={(_, v) => setJefe(v)}
						getOptionLabel={(o) => `${o.nombre} · ${o.rol}`}
						isOptionEqualToValue={(o, v) => o.id_usuario === v.id_usuario}
						renderInput={(params) => <TextField {...params} size="small" label="Nuevo jefe directo" placeholder="Vacío = sin jefe directo" />}
						noOptionsText="Nadie coincide"
						openText="Abrir"
						closeText="Cerrar"
						clearText="Borrar"
					/>
				)}
				{fase === 'datos' && conProcesos && (
					<Autocomplete
						multiple
						options={opcionesProceso}
						value={procesos}
						onChange={(_, v) => setProcesos(v)}
						getOptionLabel={(o) => o.texto}
						isOptionEqualToValue={(o, v) => o.texto === v.texto}
						renderInput={(params) => <TextField {...params} size="small" label="Procesos" placeholder="Busca plaza, servicio o proceso" />}
						noOptionsText="Nada coincide"
						openText="Abrir"
						closeText="Cerrar"
						clearText="Borrar"
					/>
				)}
				{respuesta && (
					<>
						<Alert severity={fase === 'hecho' ? (r.errores ? 'warning' : 'success') : 'info'} role="status">
							{fase === 'hecho' ? 'Listo: ' : 'Vista previa (todavía no cambia nada): '}
							{r.ok} {fase === 'hecho' ? (r.ok === 1 ? 'cambió' : 'cambiaron') : (r.ok === 1 ? 'cambiaría' : 'cambiarían')}
							{r.sin_cambios ? ` · ${r.sin_cambios} ya estaban así` : ''}
							{r.errores ? ` · ${r.errores} no se ${r.errores === 1 ? 'puede' : 'pueden'} (abajo dice por qué)` : ''}.
						</Alert>
						<TableContainer sx={{ maxHeight: 320, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta }}>
							<Table size="small" stickyHeader aria-label="Resultado por persona">
								<TableHead>
									<TableRow>
										<TableCell>Persona</TableCell>
										<TableCell sx={{ width: 130 }}>Resultado</TableCell>
										<TableCell>Detalle</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{respuesta.resultados.map((x) => (
										<TableRow key={x.id_usuario}>
											<TableCell>{x.nombre}</TableCell>
											<TableCell><ChipEstado tipo={TONO_RESULTADO[x.resultado]}>{TEXTO_RESULTADO[x.resultado]}</ChipEstado></TableCell>
											<TableCell sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{x.mensaje}{x.app?.mensaje ? ` App: ${x.app.mensaje}` : ''}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
					</>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				{fase === 'hecho' ? (
					<Button variant="contained" onClick={onCerrar}>Cerrar</Button>
				) : (
					<>
						<Button variant="outlined" onClick={onCerrar} disabled={ocupado}>Cancelar</Button>
						{fase === 'datos' && <Button variant="contained" onClick={() => pedir(false)} disabled={ocupado}>{ocupado ? 'Revisando…' : 'Ver qué pasará'}</Button>}
						{fase === 'vista' && (
							<>
								<Button onClick={() => { setFase('datos'); setRespuesta(null) }} disabled={ocupado}>Cambiar datos</Button>
								<Button variant="contained" onClick={() => pedir(true)} disabled={ocupado || !r?.ok}>{ocupado ? 'Aplicando…' : `Aplicar a ${r?.ok ?? 0}`}</Button>
							</>
						)}
					</>
				)}
			</DialogActions>
		</Dialog>
	)
}

DialogoLote.propTypes = {
	accion: PropTypes.string.isRequired,
	ids: PropTypes.arrayOf(PropTypes.number).isRequired,
	catalogos: PropTypes.object,
	onCerrar: PropTypes.func.isRequired,
	onHecho: PropTypes.func.isRequired,
}

const Usuarios = () => {
	const navigate = useNavigate()
	const location = useLocation()
	const misPermisos = useMisPermisos()
	const [catalogos, setCatalogos] = useState(null)
	const [buscarTexto, setBuscarTexto] = useState('')
	const [buscar, setBuscar] = useState('')
	const [idRol, setIdRol] = useState('')
	const [idPlaza, setIdPlaza] = useState('')
	const [estado, setEstado] = useState('activo')
	const [sinApp, setSinApp] = useState(false)
	const [sinPlazas, setSinPlazas] = useState(false)
	const [seleccion, setSeleccion] = useState(new Set())
	const [accionLote, setAccionLote] = useState(null)
	const [datos, setDatos] = useState({ cargando: true, error: null, sinPermiso: false, usuarios: [] })
	const [pagina, setPagina] = useState(0)
	const [porPagina, setPorPagina] = useState(50)
	const [densidad, setDensidad] = useState(leerDensidad)
	const [intento, setIntento] = useState(0)
	const avisoInicial = location.state?.aviso ?? null

	const puedeLeer = misPermisos.tiene('usuarios.read')

	// Búsqueda con espera corta para no pedir en cada tecla
	useEffect(() => {
		const t = setTimeout(() => setBuscar(buscarTexto.trim()), 300)
		return () => clearTimeout(t)
	}, [buscarTexto])

	useEffect(() => {
		if (!puedeLeer) return
		obtenerCatalogosUsuariosRequest()
			.then(({ data }) => setCatalogos(data))
			.catch(() => setCatalogos({ roles: [], arbol: [] }))
	}, [puedeLeer])

	useEffect(() => {
		if (misPermisos.cargando || !puedeLeer) return undefined
		let vigente = true
		setDatos((d) => ({ ...d, cargando: true, error: null }))
		listarUsuariosRequest({ buscar, idRol, idPlaza, estado, sinApp, sinPlazas })
			.then(({ data }) => {
				if (!vigente) return
				setDatos({ cargando: false, error: null, sinPermiso: false, usuarios: data.usuarios })
				setPagina(0)
				// La selección se queda solo con quien sigue en la lista
				setSeleccion((sel) => new Set(data.usuarios.filter((u) => sel.has(u.id_usuario)).map((u) => u.id_usuario)))
			})
			.catch((error) => {
				if (!vigente) return
				const status = error?.response?.status
				setDatos({ cargando: false, error: status === 403 ? null : mensajeDeError(error), sinPermiso: status === 403, usuarios: [] })
			})
		return () => {
			vigente = false
		}
	}, [buscar, idRol, idPlaza, estado, sinApp, sinPlazas, misPermisos.cargando, puedeLeer, intento])

	const cambiarDensidad = (valor) => {
		setDensidad(valor)
		try {
			localStorage.setItem(CLAVE_DENSIDAD, valor)
		} catch {
			/* sin almacenamiento: solo esta vez */
		}
	}

	const visibles = useMemo(() => datos.usuarios.slice(pagina * porPagina, pagina * porPagina + porPagina), [datos.usuarios, pagina, porPagina])
	const hayFiltros = Boolean(buscar || idRol || idPlaza || estado !== 'activo' || sinApp || sinPlazas)
	const compacta = densidad === 'compacta'
	const accionesLote = Object.entries(ACCIONES_LOTE).filter(([, a]) => misPermisos.tiene(a.permiso))
	const puedeSeleccionar = accionesLote.length > 0
	const puedeCrear = misPermisos.tiene('usuarios.create')
	const idsVisibles = visibles.map((u) => u.id_usuario)
	const todosVisibles = idsVisibles.length > 0 && idsVisibles.every((id) => seleccion.has(id))
	const algunoVisible = idsVisibles.some((id) => seleccion.has(id))
	const alternar = (id) => setSeleccion((sel) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); return n })
	const alternarVisibles = () => setSeleccion((sel) => { const n = new Set(sel); if (todosVisibles) idsVisibles.forEach((id) => n.delete(id)); else idsVisibles.forEach((id) => n.add(id)); return n })
	const columnas = 6 + (puedeSeleccionar ? 1 : 0)

	const acciones = (
		<>
			{misPermisos.tiene('usuarios.export') && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} disabled={!datos.usuarios.length} onClick={() => exportarCsv(datos.usuarios)} sx={focoVisible}>
					Exportar
				</Button>
			)}
			{misPermisos.tiene('usuarios.create') && (
				<Button variant="contained" startIcon={<PersonAddAlt1OutlinedIcon />} onClick={() => navigate('/usuarios/nuevo')} sx={focoVisible}>
					Nuevo usuario
				</Button>
			)}
		</>
	)

	let contenido
	if (misPermisos.cargando) {
		contenido = <EsqueletoTabla columnas={5} />
	} else if (misPermisos.error) {
		contenido = (
			<EstadoPantalla
				icono={ErrorOutlineIcon}
				titulo="No se pudieron revisar tus permisos"
				descripcion="Revisa tu conexión e intenta de nuevo."
				accion={<Button variant="outlined" onClick={misPermisos.recargar}>Reintentar</Button>}
			/>
		)
	} else if (!puedeLeer || datos.sinPermiso) {
		contenido = (
			<EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a usuarios" descripcion="Pide a un administrador que te dé el permiso para ver usuarios." />
		)
	} else {
		contenido = (
			<>
				{/* Filtros */}
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 2 }}>
					<OutlinedInput
						value={buscarTexto}
						onChange={(e) => setBuscarTexto(e.target.value)}
						placeholder="Buscar por nombre o correo"
						inputProps={{ 'aria-label': 'Buscar por nombre o correo', maxLength: 100 }}
						startAdornment={
							<InputAdornment position="start">
								<SearchIcon fontSize="small" sx={{ color: colores.texto3 }} />
							</InputAdornment>
						}
						sx={{ height: 32, fontSize: letra.apoyo, width: { xs: '100%', sm: 280 }, bgcolor: colores.tarjeta, borderRadius: esquinas.pildora }}
					/>
					<Select
						value={idRol}
						onChange={(e) => setIdRol(e.target.value)}
						displayEmpty
						inputProps={{ 'aria-label': 'Filtrar por rol' }}
						sx={estiloSelect}
					>
						<MenuItem value="">Todos los roles</MenuItem>
						{(catalogos?.roles ?? []).map((r) => (
							<MenuItem key={r.id_rol} value={r.id_rol}>
								{r.nombre}
								{r.es_heredado ? ' (heredado)' : ''}
							</MenuItem>
						))}
					</Select>
					<Select
						value={idPlaza}
						onChange={(e) => setIdPlaza(e.target.value)}
						displayEmpty
						inputProps={{ 'aria-label': 'Filtrar por plaza' }}
						sx={estiloSelect}
					>
						<MenuItem value="">Todas las plazas</MenuItem>
						{(catalogos?.arbol ?? []).map((p) => (
							<MenuItem key={p.id_plaza} value={p.id_plaza}>
								{p.nombre}
							</MenuItem>
						))}
					</Select>
					<Box role="group" aria-label="Estado" sx={{ display: 'flex', gap: 0.5 }}>
						{ESTADOS_FILTRO.map((e) => (
							<Pill key={e.valor} activo={estado === e.valor} onClick={() => setEstado(e.valor)}>
								{e.texto}
							</Pill>
						))}
					</Box>
					<Box role="group" aria-label="Solo quienes" sx={{ display: 'flex', gap: 0.5 }}>
						<Pill activo={sinApp} onClick={() => setSinApp((v) => !v)}>Sin app</Pill>
						<Pill activo={sinPlazas} onClick={() => setSinPlazas((v) => !v)}>Sin plazas</Pill>
					</Box>
					<Box sx={{ flex: 1 }} />
					<Box role="group" aria-label="Densidad de la tabla" sx={{ display: 'flex', gap: 0.5 }}>
						<Pill activo={compacta} onClick={() => cambiarDensidad('compacta')}>
							Compacta
						</Pill>
						<Pill activo={!compacta} onClick={() => cambiarDensidad('comoda')}>
							Cómoda
						</Pill>
					</Box>
				</Box>

				{datos.error ? (
					<EstadoPantalla
						icono={ErrorOutlineIcon}
						titulo="No se pudo cargar la lista"
						descripcion={datos.error}
						accion={<Button variant="outlined" onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>}
					/>
				) : !datos.cargando && datos.usuarios.length === 0 ? (
					<EstadoPantalla
						icono={GroupOutlinedIcon}
						titulo={hayFiltros ? 'Nadie coincide con los filtros' : 'Todavía no hay usuarios'}
						descripcion={hayFiltros ? 'Cambia la búsqueda o quita algún filtro.' : 'Da de alta a la primera persona.'}
						accion={
							hayFiltros ? (
								<Button
									variant="outlined"
									onClick={() => {
										setBuscarTexto('')
										setIdRol('')
										setIdPlaza('')
										setEstado('activo')
										setSinApp(false)
										setSinPlazas(false)
									}}
								>
									Quitar filtros
								</Button>
							) : null
						}
					/>
				) : (
					<Box sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, overflow: 'hidden' }}>
						{seleccion.size > 0 && (
							<Box role="region" aria-label="Acciones con las personas seleccionadas" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', px: 2, py: 1, bgcolor: colores.seleccion, borderBottom: `1px solid ${colores.linea}` }}>
								<Typography sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, mr: 1, fontFeatureSettings: '"tnum"' }}>
									{seleccion.size} {seleccion.size === 1 ? 'seleccionada' : 'seleccionadas'}
								</Typography>
								{accionesLote.map(([clave, a]) => (
									<Button key={clave} size="small" variant="outlined" onClick={() => setAccionLote(clave)} sx={{ height: 30, bgcolor: colores.tarjeta, ...(clave === 'desactivar' ? { color: colores.error, borderColor: colores.errorLinea } : {}), ...focoVisible }}>
										{a.texto}
									</Button>
								))}
								<Box sx={{ flex: 1 }} />
								<Button size="small" onClick={() => setSeleccion(new Set())} sx={focoVisible}>Quitar selección</Button>
							</Box>
						)}
						<TableContainer sx={{ maxHeight: { xs: 'none', md: 'calc(100vh - 330px - var(--sero-nav-config, 0px))' } }}>
							<Table stickyHeader size={compacta ? 'small' : 'medium'} aria-label="Usuarios" aria-busy={datos.cargando} sx={{ tableLayout: 'fixed', width: '100%' }}>
								<TableHead>
									<TableRow>
										{puedeSeleccionar && (
											<TableCell padding="checkbox" sx={{ '&.MuiTableCell-paddingCheckbox': { width: 52, px: '6px' } }}>
												<Checkbox size="small" checked={todosVisibles} indeterminate={algunoVisible && !todosVisibles} onChange={alternarVisibles} inputProps={{ 'aria-label': todosVisibles ? 'Quitar la selección de esta página' : 'Seleccionar a todos los de esta página' }} />
											</TableCell>
										)}
										<TableCell sx={{ width: { xs: '62%', sm: '27%' } }}>Persona</TableCell>
										<TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, width: 150 }}>Rol</TableCell>
										<TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Plazas</TableCell>
										<TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, width: 130 }}>Acceso</TableCell>
										<TableCell sx={{ display: { xs: 'none', lg: 'table-cell' }, width: 120 }} align="right">
											Excepciones
										</TableCell>
										<TableCell sx={{ width: { xs: '32%', sm: 110 } }}>Estado</TableCell>
									</TableRow>
								</TableHead>
								<TableBody>
									{datos.cargando
										? Array.from({ length: 8 }).map((_, i) => (
												<TableRow key={i}>
													{Array.from({ length: columnas }).map((__, j) => (
														<TableCell key={j} sx={j === 1 ? { display: { xs: 'none', sm: 'table-cell' } } : j === 2 ? { display: { xs: 'none', md: 'table-cell' } } : j === 3 ? { display: { xs: 'none', sm: 'table-cell' } } : j === 4 ? { display: { xs: 'none', lg: 'table-cell' } } : undefined}>
															<Skeleton width={j === 0 ? 180 : 80} />
														</TableCell>
													))}
												</TableRow>
										))
										: visibles.map((u) => (
												<TableRow
													key={u.id_usuario}
													hover
													onClick={() => navigate(`/usuarios/${u.id_usuario}`)}
													selected={seleccion.has(u.id_usuario)}
													sx={{ cursor: 'pointer', '&:hover': { bgcolor: `${colores.banda} !important` } }}
												>
													{puedeSeleccionar && (
														<TableCell padding="checkbox" onClick={(e) => e.stopPropagation()} sx={{ '&.MuiTableCell-paddingCheckbox': { px: '6px' } }}>
															<Checkbox size="small" checked={seleccion.has(u.id_usuario)} onChange={() => alternar(u.id_usuario)} inputProps={{ 'aria-label': `Seleccionar a ${nombreCompleto(u) || 'esta persona'}` }} />
														</TableCell>
													)}
													<TableCell>
														<Box
															component={RouterLink}
															to={`/usuarios/${u.id_usuario}`}
															onClick={(e) => e.stopPropagation()}
															sx={{
																color: colores.tinta,
																fontWeight: 500,
																textDecoration: 'none',
																display: 'block',
																overflow: 'hidden',
																textOverflow: 'ellipsis',
																whiteSpace: 'nowrap',
																'&:focus-visible': { outline: `2px solid ${colores.marino}`, outlineOffset: 2, borderRadius: esquinas.minima },
															}}
														>
															{nombreCompleto(u) || 'Sin nombre'}
														</Box>
														<Typography sx={{ fontSize: letra.nota, color: colores.texto3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
															{u.usuario || 'Sin usuario de acceso'}
														</Typography>
														{/* En celular el rol va aquí (su columna se oculta) */}
														<Typography sx={{ display: { xs: 'block', sm: 'none' }, fontSize: letra.nota, color: colores.texto2 }}>{u.rol || 'Sin rol'}</Typography>
													</TableCell>
													<TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
														{u.rol || '—'}
														{u.rol_heredado && (
															<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3 }}>
																{' '}
																· heredado
															</Typography>
														)}
													</TableCell>
													<TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
														<Box title={u.plazas} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: u.plazas ? colores.tinta : colores.texto3 }}>
															{u.plazas || 'Sin plazas'}
														</Box>
													</TableCell>
													<TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
														<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
															{u.acceso_web && <ChipEstado tipo="info">Web</ChipEstado>}
															{u.acceso_app && <ChipEstado tipo="info">App</ChipEstado>}
															{!u.acceso_web && !u.acceso_app && <ChipEstado tipo="neutro">Sin acceso</ChipEstado>}
														</Box>
														<Typography sx={{ fontSize: letra.nota, mt: 0.25, color: u.ultimo_ingreso ? colores.texto2 : colores.texto3, fontFeatureSettings: '"tnum"' }} title={u.ultimo_ingreso ? `Último ingreso: ${u.ultimo_ingreso.replace('T', ' ')}` : 'No hay ingresos registrados (o fueron antes de que se guardaran)'}>
															{u.ultimo_ingreso ? `Entró: ${textoIngreso(u.ultimo_ingreso).replace(/^./, (c) => c.toLowerCase())}` : 'Nunca ha entrado'}
														</Typography>
													</TableCell>
													<TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }} align="right">
														{u.excepciones ? (
															<ChipEstado tipo="advertencia">{u.excepciones}</ChipEstado>
														) : (
															<Typography component="span" sx={{ fontSize: 'inherit', color: colores.texto3 }}>
																—
															</Typography>
														)}
													</TableCell>
													<TableCell>
														<ChipEstado tipo={u.activo ? 'exito' : 'neutro'}>{u.activo ? 'Activo' : 'Inactivo'}</ChipEstado>
														{puedeCrear && (
															<Box
																component={RouterLink}
																to={`/usuarios/nuevo?copiar=${u.id_usuario}`}
																onClick={(e) => e.stopPropagation()}
																title="Abre el alta con el rol, jefe, plazas y accesos de esta persona"
																sx={{ display: { xs: 'none', sm: 'block' }, mt: 0.5, fontSize: letra.nota, color: colores.marino, textDecoration: 'none', '&:hover': { textDecoration: 'underline' }, '&:focus-visible': { outline: `2px solid ${colores.marino}`, outlineOffset: 2 } }}
															>
																Crear parecido
															</Box>
														)}
													</TableCell>
												</TableRow>
										))}
								</TableBody>
							</Table>
						</TableContainer>
						{!datos.cargando && (
							<TablePagination
								component="div"
								count={datos.usuarios.length}
								page={pagina}
								onPageChange={(_, p) => setPagina(p)}
								rowsPerPage={porPagina}
								onRowsPerPageChange={(e) => {
									setPorPagina(Number(e.target.value))
									setPagina(0)
								}}
								rowsPerPageOptions={[25, 50, 100]}
								labelRowsPerPage="Filas por página"
								labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
								sx={{ borderTop: `1px solid ${colores.linea}`, color: colores.texto2 }}
							/>
						)}
					</Box>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Configuración"
					titulo="Usuarios"
					descripcion="Quién entra a la web y a la app, con qué rol, en qué plazas y qué puede hacer."
					acciones={!misPermisos.cargando && puedeLeer ? acciones : null}
				/>
				{avisoInicial && (
					<Alert severity="success" sx={{ mb: 2 }} onClose={() => navigate(location.pathname, { replace: true, state: null })}>
						{avisoInicial}
					</Alert>
				)}
				{contenido}
				{accionLote && (
					<DialogoLote
						accion={accionLote}
						ids={[...seleccion]}
						catalogos={catalogos}
						onCerrar={() => setAccionLote(null)}
						onHecho={() => setIntento((n) => n + 1)}
					/>
				)}
			</Box>
		</TemaSero>
	)
}

export default Usuarios

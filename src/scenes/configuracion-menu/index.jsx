// S07-d: Configuración › Menú. Editor del menú de la web con una sola fuente (plan docs/sprints/S07-configuracion-plan.md,
// sección 4; resultado docs/sprints/S07-cd-menu.md).
// - Secciones: crear, renombrar, ícono, ordenar y ocultar. Opciones: mover, renombrar, ícono, ordenar, ocultar y agregar
//   (solo pantallas del catálogo: nunca se escribe una dirección).
// - Cada cambio se guarda al momento, con "Deshacer" en el aviso y en el historial. Quién ve cada opción lo deciden sus
//   permisos (Roles y permisos); aquí solo se decide dónde y cómo se ve.
// - "Así lo ve un rol": vista previa con los permisos de cada rol. Las opciones que agrega el código del menú lateral
//   (Armazon.jsx, del otro desarrollador) se muestran como fijas.
// Reemplaza en el menú a la pantalla vieja /menu (que editaba db_prueba); esa ruta se retira en S07-e.
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Link, Tab, Tabs, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra } from '../../tema/nombres'
import { RELLENO } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import {
	agregarOpcionRequest,
	avisarCambioDeMenu,
	crearSeccionRequest,
	deshacerCambioMenuRequest,
	editarOpcionRequest,
	editarSeccionRequest,
	historialMenuRequest,
	obtenerMenuRequest,
	ordenarOpcionesRequest,
	ordenarSeccionesRequest,
} from '../../api/menuAdmin'
import { EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import TarjetaSeccion from './componentes/TarjetaSeccion'
import VistaPrevia from './componentes/VistaPrevia'
import Historial from './componentes/Historial'
import { DialogoAgregar, DialogoConfirmarMenu, DialogoIcono, DialogoMover, DialogoNombre } from './componentes/Dialogos'
import { IconoMenu } from './componentes/comunes'
import { textoRoles } from './componentes/utilidades'

const ROL_INICIAL = 4 // Coordinador: el rol de la web con más personas (Gestor solo usa la app)

const mover = (lista, i, delta) => {
	const copia = [...lista]
	const [x] = copia.splice(i, 1)
	copia.splice(i + delta, 0, x)
	return copia
}

const GruposFijos = ({ fijas, secciones, roles }) => {
	const grupos = []
	for (const f of fijas) {
		const nombre = f.dentro_de ? secciones.find((s) => s.codigo === f.dentro_de)?.nombre ?? 'Configuración' : f.grupo
		let g = grupos.find((x) => x.nombre === nombre && Boolean(x.dentro) === Boolean(f.dentro_de))
		if (!g) {
			g = { nombre, dentro: f.dentro_de, icono: f.grupo_icono, items: [] }
			grupos.push(g)
		}
		g.items.push(f)
	}
	return (
		<Box component="section" aria-label="Opciones fijas" sx={{ border: `1px dashed ${colores.borde}`, borderRadius: esquinas.tarjeta, bgcolor: colores.banda, p: RELLENO, mt: 2 }}>
			<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
				<LockOutlinedIcon sx={{ fontSize: iconos.medio, color: colores.texto3 }} />
				<Typography component="h2" sx={{ fontSize: letra.lectura, fontWeight: 600, color: colores.tinta }}>Fijas: las agrega el código del menú</Typography>
			</Box>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, mb: 1 }}>
				Estas opciones no se editan aquí: las agrega el código del menú lateral, según la condición de cada una. Para cambiarlas, pídelo al equipo de desarrollo.
			</Typography>
			{grupos.map((g) => (
				<Box key={`${g.nombre}-${g.dentro ?? ''}`} sx={{ mt: 1 }}>
					<Typography sx={{ fontSize: letra.apoyo, fontWeight: 600, color: colores.texto2 }}>
						{g.dentro ? `Dentro de "${g.nombre}"` : g.nombre}
					</Typography>
					{g.items.map((f) => (
						<Box key={f.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', pl: 1, py: 0.5 }}>
							<IconoMenu nombre={f.icono} sx={{ fontSize: iconos.medio, color: colores.texto3, mt: '2px' }} />
							<Box>
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>
									{f.nombre}
									<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3, ml: 1 }}>{f.ruta}</Typography>
								</Typography>
								<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>
									{f.condicion}. Hoy la ven: {f.roles_ver.length ? textoRoles(f.roles_ver, roles, 3) : 'ningún rol por su permiso'}
								</Typography>
							</Box>
						</Box>
					))}
				</Box>
			))}
		</Box>
	)
}

GruposFijos.propTypes = { fijas: PropTypes.array.isRequired, secciones: PropTypes.array.isRequired, roles: PropTypes.array.isRequired }

const ConfiguracionMenu = () => {
	const misPermisos = useMisPermisos()
	const puedeVer = misPermisos.puede('menus', 'read')
	const puedeEditar = misPermisos.puede('menus', 'update')
	const puedeCrear = misPermisos.puede('menus', 'create')

	const [estado, setEstado] = useState(null)
	const [carga, setCarga] = useState({ cargando: true, error: null, sinPermiso: false })
	// S07-e: la pestaña va en la dirección (?pestana=historial), para abrirla desde Configuración › Sistema.
	const [parametros, setParametros] = useSearchParams()
	const pestana = parametros.get('pestana') === 'historial' ? 'historial' : 'secciones'
	const setPestana = (v) => setParametros(v === 'historial' ? { pestana: 'historial' } : {}, { replace: true })
	const [historial, setHistorial] = useState({ cambios: [], cargando: false, error: null, cargado: false })
	const [idRol, setIdRol] = useState(null)
	const [aviso, setAviso] = useState(null) // { tipo, texto, cambio? }
	const [ocupado, setOcupado] = useState(false)
	const [dialogo, setDialogo] = useState(null) // { tipo, seccion?, opcion? }
	const [intento, setIntento] = useState(0)

	useEffect(() => {
		if (misPermisos.cargando) return undefined
		if (!puedeVer) {
			setCarga({ cargando: false, error: null, sinPermiso: true })
			return undefined
		}
		let vigente = true
		setCarga({ cargando: true, error: null, sinPermiso: false })
		obtenerMenuRequest()
			.then(({ data }) => {
				if (!vigente) return
				setEstado(data)
				setIdRol((actual) => actual ?? (data.roles.some((r) => r.id_rol === ROL_INICIAL) ? ROL_INICIAL : data.roles[0]?.id_rol ?? null))
				setCarga({ cargando: false, error: null, sinPermiso: false })
			})
			.catch((error) => {
				if (!vigente) return
				const status = error?.response?.status
				setCarga({ cargando: false, error: status === 403 ? null : mensajeDeError(error), sinPermiso: status === 403 })
			})
		return () => {
			vigente = false
		}
	}, [misPermisos.cargando, puedeVer, intento])

	const cargarHistorial = useCallback(() => {
		setHistorial((h) => ({ ...h, cargando: !h.cargado, error: null }))
		historialMenuRequest(200)
			.then(({ data }) => setHistorial({ cambios: data, cargando: false, error: null, cargado: true }))
			.catch((error) => setHistorial({ cambios: [], cargando: false, error: mensajeDeError(error), cargado: false }))
	}, [])

	useEffect(() => {
		if (pestana === 'historial' && puedeVer) cargarHistorial()
	}, [pestana, puedeVer, cargarHistorial])

	// Ejecuta un cambio: guarda, redibuja con el estado que regresa y ofrece Deshacer.
	const ejecutar = useCallback(async (peticion, { relanzar = false, sinDeshacer = false } = {}) => {
		setOcupado(true)
		try {
			const { data } = await peticion()
			setEstado(data.estado)
			// Un "deshacer" no se deshace: ese aviso no ofrece el botón.
			setAviso({ tipo: 'success', texto: `Listo: ${data.cambio.resumen}.`, cambio: sinDeshacer ? null : data.cambio })
			avisarCambioDeMenu()
			if (historial.cargado) cargarHistorial()
			return data
		} catch (error) {
			if (relanzar) throw error
			setAviso({ tipo: 'error', texto: mensajeDeError(error) })
			return null
		} finally {
			setOcupado(false)
		}
	}, [historial.cargado, cargarHistorial])

	const deshacer = (cambio) => ejecutar(() => deshacerCambioMenuRequest(cambio.id_cambio), { sinDeshacer: true })

	// Los diálogos guardan con relanzar: el error se muestra dentro del diálogo y no se cierra.
	const guardarYCerrar = async (peticion) => {
		await ejecutar(peticion, { relanzar: true })
		setDialogo(null)
	}

	const alSeccion = (accion, s) => {
		const secciones = estado.secciones
		const i = secciones.findIndex((x) => x.id_menu === s.id_menu)
		if (accion === 'subir' || accion === 'bajar') {
			const ids = mover(secciones, i, accion === 'subir' ? -1 : 1).map((x) => x.id_menu)
			ejecutar(() => ordenarSeccionesRequest(ids))
		} else if (accion === 'mostrar') {
			ejecutar(() => editarSeccionRequest(s.id_menu, { activo: true }))
		} else {
			setDialogo({ tipo: `seccion-${accion}`, seccion: s })
		}
	}

	const alOpcion = (accion, o, s) => {
		const i = s.opciones.findIndex((x) => x.id_sub_menu === o.id_sub_menu)
		if (accion === 'subir' || accion === 'bajar') {
			const ids = mover(s.opciones, i, accion === 'subir' ? -1 : 1).map((x) => x.id_sub_menu)
			ejecutar(() => ordenarOpcionesRequest(s.id_menu, ids))
		} else if (accion === 'mostrar') {
			ejecutar(() => editarOpcionRequest(o.id_sub_menu, { activo: true }))
		} else {
			setDialogo({ tipo: `opcion-${accion}`, seccion: s, opcion: o })
		}
	}

	const cerrar = () => setDialogo(null)
	// Mientras un diálogo se cierra (animación), conserva sus datos para que el título no quede en blanco.
	const ultimoDialogo = useRef({})
	if (dialogo) ultimoDialogo.current = dialogo
	const d = dialogo ?? { ...ultimoDialogo.current, tipo: null }

	let contenido
	if (carga.cargando || misPermisos.cargando) {
		contenido = (
			<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 300px' } }}>
				<EsqueletoTabla columnas={3} filas={12} />
				<EsqueletoTabla columnas={1} filas={10} />
			</Box>
		)
	} else if (carga.sinPermiso) {
		contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para ver el editor del menú" descripcion="Pide a un administrador el permiso de ver Menú en Roles y permisos." />
	} else if (carga.error) {
		contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar el menú" descripcion={carga.error} accion={<Button variant="outlined" onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>} />
	} else if (estado) {
		contenido = (
			<>
				<Tabs value={pestana} onChange={(_, v) => setPestana(v)} aria-label="Partes del editor del menú" data-ayuda="menu-partes" sx={{ mb: 2, borderBottom: `1px solid ${colores.linea}` }}>
					<Tab value="secciones" label={`Secciones (${estado.secciones.length})`} />
					<Tab value="historial" label="Historial" />
				</Tabs>
				{pestana === 'secciones' ? (
					<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 300px' }, alignItems: 'start' }}>
						<Box data-ayuda="menu-secciones">
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>
								Aquí decides dónde y cómo se ve cada pantalla. Quién la ve lo deciden sus permisos en{' '}
								<Link component={RouterLink} to="/roles-y-permisos">Roles y permisos</Link>. Una sección se muestra si tiene al menos una opción visible. Cada cambio se guarda al momento y se puede deshacer.
							</Typography>
							{estado.secciones.map((s, i) => (
								<TarjetaSeccion
									key={s.id_menu}
									seccion={s}
									indice={i}
									total={estado.secciones.length}
									roles={estado.roles}
									puedeEditar={puedeEditar}
									puedeCrear={puedeCrear}
									ocupado={ocupado}
									alSeccion={alSeccion}
									alOpcion={alOpcion}
								/>
							))}
							{estado.sin_seccion.length > 0 && (
								<Alert severity="warning" sx={{ mt: 1 }}>
									Hay {estado.sin_seccion.length} opciones sin sección: {estado.sin_seccion.map((o) => o.nombre).join(', ')}. Agrégalas a una sección desde &quot;Agregar opción&quot;.
								</Alert>
							)}
							<GruposFijos fijas={estado.fijas} secciones={estado.secciones} roles={estado.roles} />
						</Box>
						<Box data-ayuda="menu-vista" sx={{ position: { lg: 'sticky' }, top: { lg: 16 } }}>
							<VistaPrevia estado={estado} idRol={idRol} onCambiarRol={setIdRol} />
						</Box>
					</Box>
				) : (
					<Historial
						cambios={historial.cambios}
						cargando={historial.cargando}
						error={historial.error}
						puedeEditar={puedeEditar}
						ocupado={ocupado}
						onDeshacer={deshacer}
						onReintentar={cargarHistorial}
					/>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Configuración"
					titulo="Menú"
					descripcion="Secciones y opciones del menú lateral: nombre, ícono, orden y dónde va cada pantalla."
					acciones={puedeCrear && estado ? (
						<Button variant="contained" startIcon={<AddIcon />} disabled={ocupado} onClick={() => setDialogo({ tipo: 'seccion-crear' })}>
							Nueva sección
						</Button>
					) : null}
				/>
				{aviso && (
					<Alert
						severity={aviso.tipo}
						role={aviso.tipo === 'error' ? 'alert' : 'status'}
						onClose={() => setAviso(null)}
						closeText="Cerrar"
						sx={{ mb: 2 }}
						action={aviso.cambio && puedeEditar ? (
							<Box sx={{ display: 'flex', alignItems: 'center' }}>
								<Button color="inherit" size="small" disabled={ocupado} onClick={() => deshacer(aviso.cambio)}>Deshacer</Button>
								<Button color="inherit" size="small" onClick={() => setAviso(null)}>Cerrar</Button>
							</Box>
						) : undefined}
					>
						{aviso.texto}
					</Alert>
				)}
				{contenido}
			</Box>

			{estado && (
				<>
					<DialogoNombre
						abierto={d.tipo === 'seccion-crear'}
						titulo="Nueva sección"
						ayuda="Se crea vacía y no se muestra en el menú hasta que tenga una opción visible: agrégale opciones o mueve aquí opciones de otras secciones."
						iconos={estado.iconos}
						iconoInicial="FolderOutlined"
						textoGuardar="Crear sección"
						onCerrar={cerrar}
						onGuardar={(datos) => guardarYCerrar(() => crearSeccionRequest(datos))}
					/>
					<DialogoNombre
						abierto={d.tipo === 'seccion-renombrar'}
						titulo="Renombrar la sección"
						inicial={d.seccion?.nombre}
						textoGuardar="Guardar nombre"
						onCerrar={cerrar}
						onGuardar={({ nombre }) => guardarYCerrar(() => editarSeccionRequest(d.seccion.id_menu, { nombre }))}
					/>
					<DialogoNombre
						abierto={d.tipo === 'opcion-renombrar'}
						titulo="Renombrar la opción"
						ayuda="Cambia el nombre en el menú lateral, en la búsqueda (Ctrl K) y en Roles y permisos. La pantalla y sus permisos no cambian."
						inicial={d.opcion?.nombre}
						textoGuardar="Guardar nombre"
						onCerrar={cerrar}
						onGuardar={({ nombre }) => guardarYCerrar(() => editarOpcionRequest(d.opcion.id_sub_menu, { nombre }))}
					/>
					<DialogoIcono
						abierto={d.tipo === 'seccion-icono' || d.tipo === 'opcion-icono'}
						titulo={d.tipo === 'seccion-icono' ? `Ícono de "${d.seccion?.nombre}"` : `Ícono de "${d.opcion?.nombre}"`}
						iconos={estado.iconos}
						inicial={d.tipo === 'seccion-icono' ? d.seccion?.icono : d.opcion?.icono}
						onCerrar={cerrar}
						onGuardar={(icono) => guardarYCerrar(() => (d.tipo === 'seccion-icono'
							? editarSeccionRequest(d.seccion.id_menu, { icono })
							: editarOpcionRequest(d.opcion.id_sub_menu, { icono })))}
					/>
					<DialogoMover
						abierto={d.tipo === 'opcion-mover'}
						opcion={d.opcion}
						secciones={estado.secciones}
						onCerrar={cerrar}
						onGuardar={(idSeccion) => guardarYCerrar(() => editarOpcionRequest(d.opcion.id_sub_menu, { id_seccion: idSeccion }))}
					/>
					<DialogoAgregar
						abierto={d.tipo === 'seccion-agregar'}
						seccion={d.seccion}
						pantallas={estado.pantallas}
						onCerrar={cerrar}
						onGuardar={(recurso) => guardarYCerrar(() => agregarOpcionRequest(recurso, d.seccion.id_menu))}
					/>
					<DialogoConfirmarMenu
						abierto={d.tipo === 'seccion-ocultar'}
						titulo={`¿Ocultar la sección "${d.seccion?.nombre}"?`}
						texto="Ni la sección ni sus opciones aparecerán en el menú de nadie. Los permisos no cambian: quien tenga permiso todavía puede abrir esas pantallas con su dirección. Se puede deshacer."
						confirmar="Ocultar sección"
						onCerrar={cerrar}
						onConfirmar={() => guardarYCerrar(() => editarSeccionRequest(d.seccion.id_menu, { activo: false }))}
					/>
					<DialogoConfirmarMenu
						abierto={d.tipo === 'opcion-ocultar'}
						titulo={`¿Ocultar "${d.opcion?.nombre}" del menú?`}
						texto={`Nadie la verá en el menú${d.opcion ? ` (hoy la ven: ${textoRoles(d.opcion.roles_ver, estado.roles, 3)})` : ''}. Los permisos no cambian: quien tenga permiso todavía puede abrirla con su dirección. Se puede deshacer.`}
						confirmar="Ocultar del menú"
						onCerrar={cerrar}
						onConfirmar={() => guardarYCerrar(() => editarOpcionRequest(d.opcion.id_sub_menu, { activo: false }))}
					/>
				</>
			)}
		</TemaSero>
	)
}

export default ConfiguracionMenu

// S02-H2.1 / S13-2a: menú lateral (docs/DESIGN.md › Menú lateral): ícono por sección, la sección de la pantalla actual marcada
// aunque esté cerrada y la persona abajo. S13-2b: arriba, el selector de plaza, servicio y proceso. Solo cambia cómo se ve: orden, nombres, rutas y permisos llegan en `grupos`.
// Muestra los mismos menús que el menú anterior (/MenusUserId). 232px abierto, 64px cerrado; en celular, panel deslizable.
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, ButtonBase, Drawer, IconButton, ListSubheader, Menu, MenuItem, Skeleton, Tooltip, Typography } from '@mui/material'
import { visuallyHidden } from '@mui/utils'
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft'
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import Profile from '../Topbar/Profile'
import IconoMenu from './IconoMenu'
import LugarContexto from './LugarContexto'
import Logo from '../../tema/Logo' // S13
import { useHoja } from '../../tema/hojas'
import { colores, esquinas, fuentes, iconos, letra, medidas, sombras } from '../../tema/nombres'
import { rutaAbsoluta } from '../../hooks/useMenusUsuario'
import useMisPermisos from '../../hooks/useMisPermisos'
import { INICIO, INICIO_ANTERIOR } from '../../hooks/rutaInicio' // S19

const CLAVE_GRUPOS = 'sero.menu.gruposAbiertos'

const foco = { '&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 } }

// Al marcarse como actual, la opción (o el ícono en compacta) se acomoda a la vista dentro del menú si quedaba abajo.
const dejarALaVista = (elemento) => {
	elemento?.scrollIntoView({ block: 'nearest' }) // sin devolverlo: en algunos navegadores es una promesa
}

// Punto de "la pantalla actual está en esta sección"; el texto es para lectores de pantalla.
const PuntoActual = ({ sx }) => (
	<Box component="span" sx={{ width: 6, height: 6, flexShrink: 0, borderRadius: esquinas.pildora, bgcolor: colores.accion, ...sx }}>
		<Box component="span" sx={visuallyHidden}>, sección de la pantalla actual</Box>
	</Box>
)
PuntoActual.propTypes = { sx: PropTypes.object }

const Beta = () => (
	<Box component="span" sx={{ ml: 0.75, px: 0.75, py: '1px', borderRadius: esquinas.pildora, bgcolor: colores.seleccion, color: colores.accion, fontSize: letra.minimaMas, fontWeight: 500 }}>
		beta
	</Box>
)

const leerGruposAbiertos = () => {
	try {
		const valor = JSON.parse(localStorage.getItem(CLAVE_GRUPOS))
		return valor && typeof valor === 'object' ? valor : {}
	} catch {
		return {}
	}
}

const ItemMenu = ({ item, activo, onIr }) => (
	<ButtonBase
		ref={activo ? dejarALaVista : undefined}
		data-actual={activo || undefined}
		onClick={() => onIr(item)}
		aria-current={activo ? 'page' : undefined}
		title={item.nombre}
		sx={{
			width: '100%',
			height: 34,
			pl: 3.25, // su ícono queda debajo del nombre de la sección
			pr: 1,
			gap: 1,
			justifyContent: 'flex-start',
			borderRadius: esquinas.control,
			color: activo ? colores.tinta : colores.texto2,
			backgroundColor: activo ? colores.seleccion : 'transparent',
			fontSize: letra.cuerpo,
			fontWeight: activo ? 500 : 400,
			textAlign: 'left',
			'&:hover': { backgroundColor: activo ? colores.seleccion : colores.resalte, color: colores.tinta },
			...foco,
		}}
	>
		<IconoMenu nombre={item.icono} sx={{ fontSize: iconos.chico, color: activo ? colores.accion : colores.texto3 }} />
		<Box component="span" sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
			{item.nombre}
		</Box>
	</ButtonBase>
)
ItemMenu.propTypes = { item: PropTypes.object.isRequired, activo: PropTypes.bool, onIr: PropTypes.func.isRequired }

const ContenidoMenu = ({ grupos, cargando, error, cerrado, onAlternar, onIr, esActiva, mostrarAlternar, abiertos, grupoActivo, onAlternarGrupo }) => {
	const { tiene } = useMisPermisos() // S19: el logo lleva al inicio de cada quien
	const [menuFlotante, setMenuFlotante] = useState({ ancla: null, grupo: null })

	// Todos los grupos se abren y se cierran, también el de la pantalla actual.
	const estaAbierto = (id) => Boolean(abiertos[id])

	// Las secciones llegan por partes (menú y permisos): si las que llegan después empujan a la actual, se vuelve a acomodar.
	const nav = useRef(null)
	useEffect(() => dejarALaVista(nav.current?.querySelector('[data-actual]')), [grupos.length])

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
			<Box
				sx={{
					height: medidas.barra,
					minHeight: medidas.barra,
					display: 'flex',
					alignItems: 'center',
					justifyContent: cerrado ? 'center' : 'space-between',
					px: cerrado ? 0 : 2,
					borderBottom: `1px solid ${colores.linea}`,
				}}
			>
				{!cerrado && (
					<ButtonBase onClick={() => onIr({ ruta: tiene('inicio_beta.read') ? INICIO : INICIO_ANTERIOR })} aria-label="Ir al inicio" sx={{ borderRadius: esquinas.control }}>
						<Logo alto={24} />
					</ButtonBase>
				)}
				{mostrarAlternar && (
					<Tooltip title={cerrado ? 'Abrir menú' : 'Cerrar menú'} placement="right">
						<IconButton size="small" onClick={onAlternar} aria-label={cerrado ? 'Abrir menú' : 'Cerrar menú'} sx={{ color: colores.texto3 }}>
							{cerrado ? <KeyboardDoubleArrowRightIcon fontSize="small" /> : <KeyboardDoubleArrowLeftIcon fontSize="small" />}
						</IconButton>
					</Tooltip>
				)}
			</Box>

			<LugarContexto compacto={cerrado} />

			<Box
				ref={nav}
				component="nav"
				aria-label="Menú principal"
				sx={{
					flex: 1,
					overflowY: 'auto',
					overflowX: 'hidden',
					py: 1.5,
					px: 1,
					'&::-webkit-scrollbar-thumb': { backgroundColor: colores.borde, borderRadius: esquinas.pildora },
					'&::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
				}}
			>
				{cargando && [1, 2, 3, 4, 5, 6].map((n) => <Skeleton key={n} variant="rounded" height={28} sx={{ mb: 1 }} />)}

				{!cargando && error && (
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, px: cerrado ? 0 : 1.5, textAlign: cerrado ? 'center' : 'left' }}>
						{cerrado ? '!' : 'No se pudo cargar el menú. Recarga la página.'}
					</Typography>
				)}

				{!cargando && !error && grupos.length === 0 && !cerrado && (
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, px: 1.5 }}>No tienes pantallas asignadas.</Typography>
				)}

				{!cargando && !error && grupos.map((grupo) => {
					const tieneActiva = grupo.id === grupoActivo
					if (cerrado) {
						const desplegado = menuFlotante.grupo?.id === grupo.id
						return (
							<Tooltip key={grupo.id} title={desplegado ? '' : grupo.nombre} placement="right">
								<ButtonBase
									ref={tieneActiva ? dejarALaVista : undefined}
									data-actual={tieneActiva || undefined}
									onClick={(e) => setMenuFlotante({ ancla: e.currentTarget, grupo })}
									aria-label={tieneActiva ? `${grupo.nombre}, sección de la pantalla actual` : grupo.nombre}
									aria-haspopup="menu"
									aria-expanded={desplegado}
									sx={{
										position: 'relative',
										width: 40,
										height: 36,
										mx: 'auto',
										mb: 0.25,
										display: 'flex',
										borderRadius: esquinas.control,
										backgroundColor: tieneActiva ? colores.seleccion : desplegado ? colores.resalte : 'transparent',
										color: tieneActiva ? colores.accion : colores.texto2,
										'&:hover': { backgroundColor: tieneActiva ? colores.seleccion : colores.resalte, color: tieneActiva ? colores.accion : colores.tinta },
										...foco,
									}}
								>
									<IconoMenu nombre={grupo.icono} recurso={grupo.recurso} sx={{ fontSize: iconos.normal }} />
									{tieneActiva && <PuntoActual sx={{ position: 'absolute', top: 5, right: 5 }} />}
								</ButtonBase>
							</Tooltip>
						)
					}
					const abierto = estaAbierto(grupo.id)
					return (
						<Box key={grupo.id} sx={{ mb: abierto ? 1 : 0.25 }}>
							<ButtonBase
								onClick={() => onAlternarGrupo(grupo.id)}
								aria-expanded={abierto}
								sx={{
									width: '100%',
									height: 34,
									px: 1,
									gap: 1.25,
									justifyContent: 'flex-start',
									borderRadius: esquinas.control,
									color: tieneActiva || abierto ? colores.tinta : colores.texto2,
									fontWeight: tieneActiva || abierto ? 500 : 400,
									fontSize: letra.cuerpo,
									'&:hover': { backgroundColor: colores.resalte, color: colores.tinta },
									...foco,
								}}
							>
								<IconoMenu nombre={grupo.icono} recurso={grupo.recurso} sx={{ color: tieneActiva ? colores.accion : colores.texto3 }} />
								<Box component="span" sx={{ flex: 1, minWidth: 0, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
									{grupo.nombre}
									{grupo.beta && <Beta />}
								</Box>
								{tieneActiva && !abierto && <PuntoActual />}
								<ExpandMoreIcon sx={{ fontSize: iconos.chico, color: colores.texto3, transform: abierto ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }} />
							</ButtonBase>
							{abierto && grupo.items.map((item) => <ItemMenu key={item.id} item={item} activo={esActiva(item.ruta)} onIr={onIr} />)}
						</Box>
					)
				})}
			</Box>

			<Menu
				anchorEl={menuFlotante.ancla}
				open={Boolean(menuFlotante.ancla)}
				onClose={() => setMenuFlotante({ ancla: null, grupo: null })}
				anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'left' }}
				slotProps={{ paper: { sx: { minWidth: 220, border: `1px solid ${colores.linea}`, boxShadow: sombras.menu } } }}
			>
				{/* ListSubheader: el menú lo salta y el foco empieza en la primera opción */}
				<ListSubheader role="none" disableSticky sx={{ px: 1.5, py: 0.75, lineHeight: 1.5, bgcolor: 'transparent', fontSize: letra.nota, fontWeight: 500, color: colores.texto3 }}>
					{menuFlotante.grupo?.nombre}
				</ListSubheader>
				{menuFlotante.grupo?.items.map((item) => (
					<MenuItem
						key={item.id}
						selected={esActiva(item.ruta)}
						onClick={() => {
							setMenuFlotante({ ancla: null, grupo: null })
							onIr(item)
						}}
						sx={{ fontSize: letra.cuerpo, fontWeight: esActiva(item.ruta) ? 500 : 400, gap: 1.25, color: colores.tinta }}
					>
						<IconoMenu nombre={item.icono} sx={{ color: esActiva(item.ruta) ? colores.accion : colores.texto3 }} />
						{item.nombre}
					</MenuItem>
				))}
			</Menu>

			<Box sx={{ flexShrink: 0, display: 'flex', justifyContent: 'center', px: 1, py: 1, borderTop: `1px solid ${colores.linea}` }}>
				<Profile variante={cerrado ? 'compacta' : 'fila'} />
			</Box>
		</Box>
	)
}
ContenidoMenu.propTypes = {
	grupos: PropTypes.array.isRequired,
	cargando: PropTypes.bool,
	error: PropTypes.bool,
	cerrado: PropTypes.bool,
	onAlternar: PropTypes.func,
	onIr: PropTypes.func.isRequired,
	esActiva: PropTypes.func.isRequired,
	mostrarAlternar: PropTypes.bool,
	abiertos: PropTypes.object.isRequired,
	grupoActivo: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
	onAlternarGrupo: PropTypes.func.isRequired,
}

const MenuLateral = ({ grupos, cargando, error, cerrado, onAlternar, esMovil, abiertoMovil, onCerrarMovil }) => {
	const navigate = useNavigate()
	const location = useLocation()
	const tema = useHoja()

	const esActiva = useMemo(() => (ruta) => rutaAbsoluta(ruta) === location.pathname, [location.pathname])

	// Qué grupos están abiertos vive aquí (no en ContenidoMenu) para que sobreviva al cerrar y abrir el panel del celular.
	const [abiertos, setAbiertos] = useState(leerGruposAbiertos)
	const grupoActivo = useMemo(() => grupos.find((g) => g.items.some((i) => esActiva(i.ruta)))?.id, [grupos, esActiva])

	const guardarAbiertos = (siguiente) => {
		try {
			localStorage.setItem(CLAVE_GRUPOS, JSON.stringify(siguiente))
		} catch {
			/* sin almacenamiento local: solo no se recuerda */
		}
		return siguiente
	}

	// Solo un grupo abierto a la vez: abrir uno cierra el anterior; cerrar el abierto deja todos cerrados.
	const alternarGrupo = (id) => setAbiertos((prev) => guardarAbiertos(prev[id] ? {} : { [id]: true }))

	// Al entrar a una pantalla se abre su grupo (y se cierran los demás); después la persona puede cerrarlo.
	useEffect(() => {
		if (!grupoActivo) return
		setAbiertos((prev) =>
			prev[grupoActivo] && Object.keys(prev).filter((k) => prev[k]).length === 1 ? prev : guardarAbiertos({ [grupoActivo]: true }),
		)
		// esActiva cambia solo al cambiar de pantalla: así se reabre al entrar a otra pantalla del mismo grupo.
	}, [grupoActivo, esActiva])

	// Igual que el menú anterior: se navega con la ruta tal como viene de la base.
	const irA = (item) => {
		if (!item.ruta || item.ruta === '#') return
		navigate(item.ruta, { state: { desdeMenu: true } }) // por el menú no hay "‹ Volver a…"
		if (esMovil) onCerrarMovil()
	}

	useEffect(() => {
		if (esMovil) onCerrarMovil()
		// Solo al cambiar de pantalla.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [location.pathname])

	const fondo = { backgroundColor: colores.menuLateral, color: colores.tinta, fontFamily: fuentes.texto, borderRight: `1px solid ${colores.linea}` }

	if (esMovil) {
		return (
			<Drawer open={abiertoMovil} onClose={onCerrarMovil} PaperProps={{ sx: { width: medidas.menuAbierto, border: 'none', ...fondo } }}>
				<ContenidoMenu grupos={grupos} cargando={cargando} error={error} cerrado={false} onIr={irA} esActiva={esActiva} mostrarAlternar={false} abiertos={abiertos} grupoActivo={grupoActivo} onAlternarGrupo={alternarGrupo} />
			</Drawer>
		)
	}

	const ancho = cerrado ? medidas.menuCerrado : medidas.menuAbierto
	return (
		<Box
			component="aside"
			data-tema={tema}
			sx={{
				...fondo,
				width: ancho,
				minWidth: ancho,
				height: '100vh',
				position: 'sticky',
				top: 0,
				transition: 'width 150ms ease, min-width 150ms ease',
				zIndex: 1200,
			}}
		>
			<ContenidoMenu
				grupos={grupos}
				cargando={cargando}
				error={error}
				cerrado={cerrado}
				onAlternar={onAlternar}
				onIr={irA}
				esActiva={esActiva}
				mostrarAlternar
				abiertos={abiertos}
				grupoActivo={grupoActivo}
				onAlternarGrupo={alternarGrupo}
			/>
		</Box>
	)
}

MenuLateral.propTypes = {
	grupos: PropTypes.array.isRequired,
	cargando: PropTypes.bool,
	error: PropTypes.bool,
	cerrado: PropTypes.bool,
	onAlternar: PropTypes.func.isRequired,
	esMovil: PropTypes.bool,
	abiertoMovil: PropTypes.bool,
	onCerrarMovil: PropTypes.func.isRequired,
}

export default MenuLateral

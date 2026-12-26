// La persona que tiene la sesión y su menú: perfil, tema (S13-1b) y cerrar sesión.
// S13-2a: abajo en el menú lateral ('fila': foto, nombre y rol; 'compacta': solo la foto). En el mapa de una plaza, que no
// tiene ese menú, se queda en la barra superior ('barra').
import { useState } from 'react'
import PropTypes from 'prop-types'
import { useDispatch, useSelector } from 'react-redux'
import { Link as RouterLink } from 'react-router-dom'
import Cookies from 'js-cookie'
import { Avatar, Box, ButtonBase, Divider, Drawer, IconButton, ListItemIcon, ListSubheader, Menu, MenuItem, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined'
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore'
import { salirRequest } from '../../api/miCuenta'
import { apagarEsteEquipo } from '../avisos/equipo'
import { logoutUser } from '../../features/user/userSlice'
import { anotarFin, olvidarDestino } from '../../hooks/sesion'
import useMisPermisos from '../../hooks/useMisPermisos'
import { useModo } from '../../tema/modo'
import { altos, colores, esquinas, iconos, letra } from '../../tema/nombres'

const TEMAS = [
	{ valor: 'claro', nombre: 'Claro', Icono: LightModeOutlinedIcon },
	{ valor: 'oscuro', nombre: 'Oscuro', Icono: DarkModeOutlinedIcon },
	{ valor: 'sistema', nombre: 'Sistema', Icono: SettingsBrightnessOutlinedIcon },
]

const SelectorTema = () => {
	const { preferencia, elegir } = useModo()
	return (
		<Box component="li" role="none" sx={{ px: 1.5, py: 1 }}>
			<Typography id="titulo-tema" sx={{ fontSize: letra.nota, fontWeight: 500, color: colores.texto3, mb: 0.75 }}>Tema</Typography>
			<ToggleButtonGroup exclusive fullWidth value={preferencia} onChange={(_, v) => v && elegir(v)?.catch(() => {})} aria-labelledby="titulo-tema">
				{TEMAS.map(({ valor, nombre, Icono }) => (
					<ToggleButton
						key={valor}
						value={valor}
						role="menuitemradio"
						aria-checked={preferencia === valor}
						aria-pressed={undefined}
						sx={{
							height: altos.control, px: 1.25, gap: 0.75, textTransform: 'none', fontSize: letra.apoyo, color: colores.texto2, borderColor: colores.borde, borderRadius: esquinas.control,
							'&.Mui-selected, &.Mui-selected:hover': { bgcolor: colores.seleccion, color: colores.accion },
						}}
					>
						<Icono sx={{ fontSize: iconos.chico }} />
						{nombre}
					</ToggleButton>
				))}
			</ToggleButtonGroup>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.75, maxWidth: 250 }}>
				{preferencia === 'sistema' ? 'Sigue el tema de tu computadora. ' : ''}Las pantallas que aún no están listas se ven en claro.
			</Typography>
		</Box>
	)
}

// Las flechas recorren todo el menú, también los tres botones del tema (el de MUI solo recorre sus renglones y los saltaba).
const moverConFlechas = (e) => {
	const paso = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
	if (!paso) return
	const opciones = [...e.currentTarget.querySelectorAll('[role^="menuitem"]')]
	const i = opciones.indexOf(document.activeElement)
	e.preventDefault()
	e.stopPropagation()
	opciones[(i + paso + opciones.length) % opciones.length]?.focus()
}

// Dónde se abre el menú según el lugar: hacia arriba desde el pie del menú lateral, hacia abajo desde la barra.
const POSICION = {
	fila: { anchorOrigin: { vertical: 'top', horizontal: 'left' }, transformOrigin: { vertical: 'bottom', horizontal: 'left' } },
	compacta: { anchorOrigin: { vertical: 'bottom', horizontal: 'right' }, transformOrigin: { vertical: 'bottom', horizontal: 'left' } },
	barra: { anchorOrigin: { vertical: 'bottom', horizontal: 'right' }, transformOrigin: { vertical: 'top', horizontal: 'right' } },
}
const SEPARACION = { fila: { mt: -1 }, compacta: { ml: 1.5 }, barra: { mt: 1 } } // del menú a la foto o a la fila
const unaLinea = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }

const Profile = ({ variante = 'barra' }) => {
	const user = useSelector((state) => state.user)
	const dispatch = useDispatch()
	const { puedeElegir } = useModo()
	const { rol: rolPermisos, rolPersonalizado, tiene } = useMisPermisos()
	const [profile, setProfile] = useState(false)
	const [anchorElUser, setAnchorElUser] = useState(null)
	const fila = variante === 'fila'
	const rol = rolPersonalizado ?? rolPermisos ?? user.profile

	const handleCloseUserMenu = () => setAnchorElUser(null)

	const handleGoPerfil = () => {
		handleCloseUserMenu()
		setProfile(true)
	}

	// S20: además cierra la sesión en el servidor. Si falla o tarda, se sale igual.
	const handleCerrarSesion = async () => {
		handleCloseUserMenu()
		await salirRequest().catch(() => {})
		// S20-d: también se apagan aquí las notificaciones; el servidor ya quitó este equipo. No retiene a nadie.
		await Promise.race([apagarEsteEquipo(), new Promise((r) => setTimeout(r, 1500))])
		anotarFin(null)
		olvidarDestino()
		localStorage.removeItem('token')
		localStorage.removeItem('selectedMenu')
		Cookies.remove('token')
		dispatch(logoutUser())
		window.location.replace('/') // no reload(): se guardaría esta pantalla para volver a ella
	}

	const datos = [user.username, user.profile, user.birthdate, user.active ? 'Activo' : 'Desactivado']
	const nombreYRol = (
		<Box component="span" sx={{ display: 'block', minWidth: 0, flex: 1, textAlign: 'left' }}>
			<Box component="span" sx={{ display: 'block', fontSize: letra.cuerpo, lineHeight: 1.3, fontWeight: 500, color: colores.tinta, ...unaLinea }}>{user.name}</Box>
			<Box component="span" sx={{ display: 'block', fontSize: letra.nota, lineHeight: 1.35, color: colores.texto3, ...unaLinea }}>{rol}</Box>
		</Box>
	)

	return (
		<>
			<Tooltip title={fila || anchorElUser ? '' : `${user.name}${rol ? ` · ${rol}` : ''}`} placement={variante === 'compacta' ? 'right' : 'bottom'}>
				<ButtonBase
					onClick={(e) => setAnchorElUser(e.currentTarget)}
					aria-label={`Tu cuenta: ${user.name}${rol ? `, ${rol}` : ''}`}
					aria-haspopup="menu"
					aria-expanded={Boolean(anchorElUser)}
					sx={{
						borderRadius: fila ? esquinas.control : esquinas.pildora,
						...(fila ? { width: '100%', gap: 1.25, px: 1, py: 0.75, justifyContent: 'flex-start', '&:hover': { bgcolor: colores.resalte }, ...(anchorElUser ? { bgcolor: colores.resalte } : {}) } : {}),
						'&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: fila ? -2 : 2 },
					}}
				>
					<Avatar alt="" src={user.photo} sx={{ width: fila ? 32 : 36, height: fila ? 32 : 36 }} />
					{fila && nombreYRol}
					{fila && <UnfoldMoreIcon sx={{ fontSize: iconos.chico, color: colores.texto3 }} />}
				</ButtonBase>
			</Tooltip>

			<Menu
				id="menu-appbar"
				anchorEl={anchorElUser}
				{...POSICION[variante]}
				open={Boolean(anchorElUser)}
				onClose={handleCloseUserMenu}
				onKeyDownCapture={moverConFlechas}
				slotProps={{ paper: { sx: { minWidth: 208, ...SEPARACION[variante] } } }}
			>
				{!fila && <ListSubheader role="none" disableSticky sx={{ px: 1.5, py: 1, maxWidth: 260, bgcolor: 'transparent' }}>{nombreYRol}</ListSubheader>}
				{!fila && <Divider component="li" />}
				{/* S20: con el permiso, la página Mi cuenta; sin él, el panel de siempre. */}
				<MenuItem {...(tiene('mi_cuenta.read') ? { component: RouterLink, to: '/mi-cuenta', onClick: handleCloseUserMenu } : { onClick: handleGoPerfil })} sx={{ fontSize: letra.cuerpo }}>
					<ListItemIcon><PersonOutlineIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} /></ListItemIcon>
					{tiene('mi_cuenta.read') ? 'Mi cuenta' : 'Perfil'}
				</MenuItem>
				{puedeElegir && <Divider component="li" />}
				{puedeElegir && <SelectorTema />}
				{puedeElegir && <Divider component="li" />}
				<MenuItem onClick={handleCerrarSesion} sx={{ fontSize: letra.cuerpo }}>
					<ListItemIcon><LogoutIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} /></ListItemIcon>
					Cerrar sesión
				</MenuItem>
			</Menu>

			<Drawer
				anchor="right"
				open={profile}
				onClose={() => setProfile(false)}
				PaperProps={{ 'role': 'dialog', 'aria-label': 'Tu perfil', 'sx': { width: { xs: '85%', md: 300 }, p: 3 } }}
			>
				<IconButton onClick={() => setProfile(false)} aria-label="Cerrar perfil" size="small" sx={{ alignSelf: 'flex-start', color: colores.texto2 }}>
					<CloseIcon sx={{ fontSize: iconos.normal }} />
				</IconButton>
				<Avatar alt="" src={user.photo} sx={{ width: 120, height: 120, mx: 'auto', mt: 3, border: `1px solid ${colores.linea}` }} />
				<Typography component="h2" sx={{ mt: 3, textAlign: 'center', fontSize: letra.subtitulo, fontWeight: 600 }}>{user.name}</Typography>
				{datos.filter(Boolean).map((dato) => (
					<Typography key={dato} sx={{ mt: 1, textAlign: 'center', fontSize: letra.cuerpo, color: colores.texto2, overflowWrap: 'anywhere' }}>{dato}</Typography>
				))}
			</Drawer>
		</>
	)
}

Profile.propTypes = { variante: PropTypes.oneOf(['fila', 'compacta', 'barra']) }

export default Profile

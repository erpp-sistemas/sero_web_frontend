// Menú de la persona que tiene la sesión: perfil, tema (S13-1b) y cerrar sesión.
import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Cookies from 'js-cookie'
import { Avatar, Box, Divider, IconButton, ListItemIcon, Menu, MenuItem, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined'
import { logoutUser } from '../../features/user/userSlice'
import { useModo } from '../../tema/modo'
import { altos, colores, esquinas, iconos, letra, sombras } from '../../tema/nombres'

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
			<ToggleButtonGroup exclusive fullWidth value={preferencia} onChange={(_, v) => v && elegir(v)} aria-labelledby="titulo-tema">
				{TEMAS.map(({ valor, nombre, Icono }) => (
					<ToggleButton
						key={valor}
						value={valor}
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

const Profile = () => {
	const user = useSelector((state) => state.user)
	const dispatch = useDispatch()
	const { puedeElegir } = useModo()
	const [profile, setProfile] = useState(false)
	const [anchorElUser, setAnchorElUser] = useState(null)
	const profileRef = useRef(null)

	const handleCloseUserMenu = () => setAnchorElUser(null)

	const handleGoPerfil = () => {
		handleCloseUserMenu()
		setProfile(true)
	}

	const handleCerrarSesion = () => {
		localStorage.removeItem('token')
		localStorage.removeItem('selectedMenu')
		Cookies.remove('token')
		dispatch(logoutUser())
		window.location.reload()
	}

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (profileRef.current && !profileRef.current.contains(event.target)) setProfile(false)
		}
		document.addEventListener('mousedown', handleClickOutside)
		return () => document.removeEventListener('mousedown', handleClickOutside)
	}, [])

	const datos = [user.username, user.profile, user.birthdate, user.active ? 'Activo' : 'Desactivado']

	return (
		<>
			<IconButton onClick={(e) => setAnchorElUser(e.currentTarget)} aria-label="Tu cuenta" aria-haspopup="menu" sx={{ p: 0 }}>
				<Avatar alt="Foto usuario" src={user.photo} sx={{ width: 36, height: 36 }} />
			</IconButton>

			<Menu
				id="menu-appbar"
				anchorEl={anchorElUser}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
				keepMounted
				open={Boolean(anchorElUser)}
				onClose={handleCloseUserMenu}
				slotProps={{ paper: { sx: { mt: 1, minWidth: 200 } } }}
			>
				<MenuItem onClick={handleGoPerfil} sx={{ fontSize: letra.cuerpo }}>
					<ListItemIcon><PersonOutlineIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} /></ListItemIcon>
					Perfil
				</MenuItem>
				{puedeElegir && <Divider component="li" />}
				{puedeElegir && <SelectorTema />}
				{puedeElegir && <Divider component="li" />}
				<MenuItem onClick={handleCerrarSesion} sx={{ fontSize: letra.cuerpo }}>
					<ListItemIcon><LogoutIcon sx={{ fontSize: iconos.normal, color: colores.texto3 }} /></ListItemIcon>
					Cerrar sesión
				</MenuItem>
			</Menu>

			{/* Cerrado queda fuera de la pantalla y oculto (también para el teclado y los lectores de pantalla). */}
			<Box
				ref={profileRef}
				role="dialog"
				aria-label="Tu perfil"
				aria-hidden={!profile}
				sx={{
					width: { xs: '85%', md: 300 },
					height: '100%',
					position: 'absolute',
					top: 0,
					right: profile ? 0 : { xs: '-100%', md: '-50%' },
					visibility: profile ? 'visible' : 'hidden',
					zIndex: 9999,
					bgcolor: colores.flotante,
					color: colores.tinta,
					borderLeft: `1px solid ${colores.linea}`,
					boxShadow: profile ? sombras.lista : 'none',
					p: 3,
					transition: 'right 300ms ease, visibility 300ms',
				}}
			>
				<IconButton onClick={() => setProfile(false)} aria-label="Cerrar perfil" size="small" sx={{ color: colores.texto2 }}>
					<CloseIcon sx={{ fontSize: iconos.normal }} />
				</IconButton>
				<Avatar alt="" src={user.photo} sx={{ width: 120, height: 120, mx: 'auto', mt: 3, border: `1px solid ${colores.linea}` }} />
				<Typography component="h2" sx={{ mt: 3, textAlign: 'center', fontSize: letra.subtitulo, fontWeight: 600 }}>{user.name}</Typography>
				{datos.filter(Boolean).map((dato) => (
					<Typography key={dato} sx={{ mt: 1, textAlign: 'center', fontSize: letra.cuerpo, color: colores.texto2, overflowWrap: 'anywhere' }}>{dato}</Typography>
				))}
			</Box>
		</>
	)
}

export default Profile

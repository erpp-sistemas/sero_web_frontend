// S02-H2.1: barra superior del diseño nuevo (docs/DESIGN.md › Barra superior).
// Izquierda: con qué se trabaja, "Plaza · Servicio · Proceso"; al tocarlo abre el mismo selector del menú lateral (S13-2b). En /map/:place_id, el título del mapa. Derecha: buscador y campana (la persona, abajo en el menú lateral).
// Siempre visible: Armazon.jsx la deja fuera de la zona que se desplaza (2026-12-22).
// Sigue el tema elegido (S13; en el mapa de una plaza, siempre claro). Campana autenticada para SOS y tickets según permisos vigentes.
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { Box, Button, IconButton, Typography } from '@mui/material'
import MenuIcon from '@mui/icons-material/Menu'
import LayersIcon from '@mui/icons-material/Layers'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Profile from '../Topbar/Profile'
import Notifications from '../notifications/Notifications'
import useAvisos from '../avisos/useAvisos' // S20-c
import BotonAyuda from '../../ayuda/BotonAyuda' // S21
import SelectorContexto from './SelectorContexto'
import { contextoDe } from './contextoPantalla'
import BuscadorPantallas from './BuscadorPantallas'
import { useHoja } from '../../tema/hojas'
import { colores, fuentes, letra, medidas } from '../../tema/nombres'

const BarraSuperior = ({ pantallas, esMovil, onAbrirMenu }) => {
	const location = useLocation()
	const tema = useHoja()
	const mapa = useSelector((state) => state.plaza_mapa)
	const enMapa = location.pathname === `/map/${mapa.place_id}`
	const avisos = useAvisos()
	const { usa, sinProceso } = contextoDe(location.pathname) // en las demás pantallas no se muestra: dirían otra plaza

	return (
		<Box
			component="header"
			data-tema={tema}
			sx={{
				height: medidas.barra,
				minHeight: medidas.barra,
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				px: { xs: 2, md: 3 },
				backgroundColor: colores.tarjeta,
				color: colores.tinta,
				fontFamily: fuentes.texto,
				borderBottom: `1px solid ${colores.linea}`,
				flexShrink: 0,
			}}
		>
			{esMovil && !enMapa && (
				<IconButton onClick={onAbrirMenu} aria-label="Abrir menú" sx={{ ml: -1, color: colores.tinta }}>
					<MenuIcon />
				</IconButton>
			)}

			{enMapa && (
				<Button component={Link} to="/map-list" variant="outlined"
					aria-label="Volver a Ser0 Space" title="Volver a Ser0 Space"
					sx={{ flexShrink: 0, minWidth: 40, minHeight: 40, px: 1, gap: 1 }}>
					<ArrowBackIcon fontSize="small" />
					<Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
						Volver a Ser0 Space
					</Box>
				</Button>
			)}

			<Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
				{enMapa ? (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
						<LayersIcon sx={{ color: colores.marino }} />
						<Typography noWrap sx={{ fontSize: letra.lectura, color: colores.texto2 }}>
							Sistema de información geográfica{' '}
							<Box component="span" sx={{ color: colores.tinta, fontWeight: 500 }}>
								{mapa.name}
							</Box>
						</Typography>
					</Box>
				) : (
					usa && <SelectorContexto variante="barra" sinProceso={sinProceso} />
				)}
			</Box>

			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<BuscadorPantallas pantallas={pantallas} />
				<BotonAyuda />
				{/* La campana es de otro módulo y trae su color marino fijo: en oscuro no se vería. Su lista sigue el tema de la pantalla. */}
				<Box sx={{ display: 'contents', '& > .MuiIconButton-root': { color: colores.accion } }}>
					<Notifications avisos={avisos} />
				</Box>
				{/* S13-2a: la persona está abajo en el menú lateral; en el mapa de una plaza no hay ese menú y se queda aquí. */}
				{enMapa && <Profile />}
			</Box>
		</Box>
	)
}

BarraSuperior.propTypes = {
	pantallas: PropTypes.array.isRequired,
	esMovil: PropTypes.bool,
	onAbrirMenu: PropTypes.func.isRequired,
}

export default BarraSuperior

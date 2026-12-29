// S20 Mi cuenta (beta): datos, preferencias, seguridad y actividad de quien tiene la sesión. La sección vive en la dirección (?ver=).
// En teléfono, sin ?ver= se muestra la lista de secciones y cada una abre sola; en pantallas anchas la lista queda a la izquierda.
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import PropTypes from 'prop-types'
import { Box, ButtonBase, Link, Skeleton, Typography } from '@mui/material'
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined'
import HistoryIcon from '@mui/icons-material/History'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import TuneIcon from '@mui/icons-material/Tune'
import useMisPermisos from '../../hooks/useMisPermisos'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra } from '../../tema/nombres'
import { estiloTarjeta } from '../../components/piezas/estilos'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import Actividad from './Actividad'
import Avisos from './Avisos'
import Datos from './Datos'
import Preferencias from './Preferencias'
import Seguridad from './Seguridad'

const SECCIONES = [
	{ clave: 'datos', nombre: 'Mis datos', nota: 'Puesto, jefe directo y plazas', Icono: BadgeOutlinedIcon, Vista: Datos },
	{ clave: 'preferencias', nombre: 'Preferencias', nota: 'Tema, plaza al entrar y días', Icono: TuneIcon, Vista: Preferencias },
	{ clave: 'avisos', nombre: 'Avisos', nota: 'Cuándo y dónde te avisamos', Icono: NotificationsOutlinedIcon, Vista: Avisos, permiso: ['avisos', 'read'] }, // S20-c y d
	{ clave: 'seguridad', nombre: 'Seguridad', nota: 'Sesiones y contraseña', Icono: ShieldOutlinedIcon, Vista: Seguridad },
	{ clave: 'actividad', nombre: 'Mi actividad', nota: 'Lo que hiciste en 90 días', Icono: HistoryIcon, Vista: Actividad },
]

const Opcion = ({ a, nombre, nota, Icono, activa }) => (
	<li>
		<ButtonBase component={RouterLink} to={a} aria-current={activa ? 'page' : undefined}
			sx={{
				display: 'flex', width: '100%', gap: 1.5, px: 1.5, py: 1.25, textAlign: 'left', borderRadius: esquinas.control, bgcolor: activa ? { md: colores.seleccion } : 'transparent',
				'&:hover': { bgcolor: activa ? colores.seleccion : colores.banda }, '&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 },
			}}>
			<Icono sx={{ fontSize: iconos.normal, color: activa ? { xs: colores.texto2, md: colores.accion } : colores.texto2 }} />
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta }}>{nombre}</Typography>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{nota}</Typography>
			</Box>
			<ChevronRightIcon sx={{ fontSize: iconos.normal, color: colores.texto3, display: { md: 'none' } }} />
		</ButtonBase>
	</li>
)
Opcion.propTypes = { a: PropTypes.string, nombre: PropTypes.string, nota: PropTypes.string, Icono: PropTypes.elementType, activa: PropTypes.bool }

const MiCuenta = () => {
	const [busqueda] = useSearchParams()
	const { puede, cargando } = useMisPermisos()
	const secciones = SECCIONES.filter((s) => !s.permiso || puede(...s.permiso))
	const ver = secciones.find((s) => s.clave === busqueda.get('ver'))
	const { clave, Vista } = ver ?? SECCIONES[0]
	return (
		<TemaSero>
			<Box sx={{ ...estiloPagina, maxWidth: 1040 }}>
				<Box data-ayuda="mi-cuenta-titulo"><EncabezadoPagina titulo="Mi cuenta" descripcion="Tus datos, cómo quieres ver SERO y lo que has hecho." /></Box>
				{cargando ? <Skeleton variant="rounded" height={240} aria-label="Cargando" /> : !puede('mi_cuenta', 'read')
					? <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes permiso para esta pantalla" descripcion="Pídele a un administrador el permiso de Mi cuenta." />
					: (
						<Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '240px minmax(0, 1fr)' }, alignItems: 'start' }}>
							<Box component="nav" aria-label="Secciones de Mi cuenta" data-ayuda="mi-cuenta-secciones" sx={{ ...estiloTarjeta, p: 1, display: { xs: ver ? 'none' : 'block', md: 'block' }, position: { md: 'sticky' }, top: { md: 16 } }}>
								<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}>
									{secciones.map((s) => <Opcion key={s.clave} a={`?ver=${s.clave}`} {...s} activa={s.clave === clave} />)}
									{puede('mi_asistencia', 'read') && <Opcion a="/mi-asistencia" nombre="Mi asistencia" nota="Tus entradas y salidas" Icono={EventAvailableOutlinedIcon} />}
								</Box>
							</Box>
							<Box data-ayuda="mi-cuenta-contenido" sx={{ display: { xs: ver ? 'grid' : 'none', md: 'grid' }, gap: 2, gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0 }}>
								<Link component={RouterLink} to="/mi-cuenta" sx={{ display: { md: 'none' }, justifySelf: 'start', py: 0.5 }}>‹ Todas las secciones</Link>
								<Vista key={clave} />
							</Box>
						</Box>
					)}
			</Box>
		</TemaSero>
	)
}
export default MiCuenta

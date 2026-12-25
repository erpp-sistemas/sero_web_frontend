// S07-e: navegación interna de Configuración (D2), arriba de cada pantalla de ajustes. Pestañas = secciones; debajo, las
// pantallas de la sección actual si hay más de una. Los enlaces pasan por el router, así que el aviso de cambios sin
// guardar sigue funcionando. Las pantallas no se modifican: la barra la pone el armazón.
import PropTypes from 'prop-types'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { Box, ButtonBase, IconButton, Tab, Tabs, Tooltip } from '@mui/material'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import { colores, esquinas, iconos, letra } from '../../tema/nombres'
import { pantallaActual } from './secciones'

const NavConfiguracion = ({ secciones }) => {
	const { pathname, search } = useLocation()
	const actual = pantallaActual(secciones, pathname, search)
	if (!actual) return null
	return (
		// Va pegada a la barra superior (mt -2: el contenido empieza 16px abajo) y se queda visible al bajar. En pantallas
		// angostas o bajas no se fija, para no quitarle espacio al contenido.
		<Box component="nav" aria-label="Configuración" sx={{ mt: -2, position: 'static', '@media (min-width: 900px) and (min-height: 700px)': { position: 'sticky', top: 0, zIndex: 30 }, bgcolor: colores.tarjeta, borderBottom: `1px solid ${colores.linea}`, px: { xs: 2, md: 3 } }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
				{/* Ícono en lugar del texto: así las seis secciones caben a 1024 px sin desplazarse. */}
				<Tooltip title="Todas las opciones de Configuración">
					<IconButton component={RouterLink} to="/configuracion" state={{ desdeMenu: true }} size="small" aria-label="Configuración" sx={{ color: colores.tinta }}>
						<SettingsOutlinedIcon sx={{ fontSize: iconos.normal }} />
					</IconButton>
				</Tooltip>
				<Tabs value={actual.seccion.clave} variant="scrollable" scrollButtons="auto" aria-label="Secciones de Configuración" sx={{ minHeight: 44, minWidth: 0, flex: 1 }}>
					{secciones.map((s) => (
						<Tab key={s.clave} value={s.clave} label={s.nombre} component={RouterLink} to={s.pantallas[0].ruta} state={{ desdeMenu: true }} sx={{ textTransform: 'none', fontSize: letra.apoyo, px: 1, minWidth: 0 }} />
					))}
				</Tabs>
			</Box>
			{actual.seccion.pantallas.length > 1 && (
				<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', py: 0.75, borderTop: `1px solid ${colores.linea}` }}>
					{actual.seccion.pantallas.map((p) => {
						const activa = p === actual.pantalla
						return (
							<ButtonBase
								key={p.ruta}
								component={RouterLink}
								to={p.ruta}
								state={{ desdeMenu: true }}
								aria-current={activa ? 'page' : undefined}
								sx={{
									px: 1.25,
									py: 0.5,
									borderRadius: esquinas.control,
									fontSize: letra.apoyo,
									color: activa ? colores.accion : colores.texto2,
									bgcolor: activa ? colores.accionSuave : 'transparent',
									fontWeight: activa ? 600 : 400,
									'&:hover': { bgcolor: colores.accionSuave },
									'&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: 1 },
								}}
							>
								{p.nombre}
							</ButtonBase>
						)
					})}
				</Box>
			)}
		</Box>
	)
}

NavConfiguracion.propTypes = { secciones: PropTypes.array.isRequired }

export default NavConfiguracion

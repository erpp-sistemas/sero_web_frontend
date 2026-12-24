// S07-e: Configuración (D2). Portada con las secciones de ajustes; cada pantalla abre con la navegación interna
// (components/configuracion/NavConfiguracion). Solo se ve lo que la persona ve en su menú.
import { useContext } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, ButtonBase, Skeleton, Typography } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra } from '../../tema/nombres'
import { Tarjeta } from '../../components/piezas'
import { EncabezadoPagina, EstadoPantalla } from '../usuarios/componentes/comunes'
import { ContextoPantallas } from '../../components/configuracion/contextoPantallas'
import { seccionesVisibles } from '../../components/configuracion/secciones'
import { IconoMenu } from '../configuracion-menu/componentes/comunes'

const rejilla = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }

const Configuracion = () => {
	const { pantallas, cargando, error } = useContext(ContextoPantallas)
	const secciones = seccionesVisibles(pantallas)

	let contenido
	if (cargando) {
		contenido = (
			<Box sx={rejilla} aria-busy="true">
				{[0, 1, 2, 3].map((i) => (
					<Tarjeta key={i}>
						<Skeleton width="40%" />
						<Skeleton width="80%" />
						<Skeleton height={44} />
					</Tarjeta>
				))}
			</Box>
		)
	} else if (error) {
		contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar tu menú" descripcion="Recarga la página para intentarlo de nuevo." />
	} else if (!secciones.length) {
		contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="Tu rol no tiene opciones de configuración" descripcion="Si necesitas alguna, pídesela a quien administra los roles." />
	} else {
		contenido = (
			<Box sx={rejilla}>
				{secciones.map((s) => (
					<Tarjeta key={s.clave} id={`cfg-${s.clave}`} titulo={s.nombre} descripcion={s.descripcion}>
						<Box component="ul" sx={{ listStyle: 'none', m: 0, mx: -1.5, mb: -1, p: 0 }}>
							{s.pantallas.map((p) => (
								<li key={p.ruta}>
									<ButtonBase
										component={RouterLink}
										to={p.ruta}
										sx={{ display: 'flex', width: '100%', gap: 1.5, px: 1.5, py: 1, textAlign: 'left', borderRadius: esquinas.control, '&:hover': { bgcolor: colores.banda }, '&.Mui-focusVisible': { outline: `2px solid ${colores.accion}`, outlineOffset: -2 } }}
									>
										<IconoMenu nombre={p.icono} sx={{ color: colores.texto2 }} />
										<Box sx={{ flex: 1, minWidth: 0 }}>
											<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontWeight: 500 }}>{p.nombre}</Typography>
											<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{p.descripcion}</Typography>
										</Box>
										<ChevronRightIcon sx={{ fontSize: iconos.medio, color: colores.texto3 }} />
									</ButtonBase>
								</li>
							))}
						</Box>
					</Tarjeta>
				))}
			</Box>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina titulo="Configuración" descripcion="Personas, plazas, menú, formularios de la app, dispositivos y sistema. Solo ves lo que tu rol permite." />
				{contenido}
			</Box>
		</TemaSero>
	)
}

export default Configuracion

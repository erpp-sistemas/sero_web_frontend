// S07-d: "Así lo ve un rol": el menú que vería una persona de ese rol con lo que hay ahora (secciones visibles con sus
// opciones visibles, D3) más las opciones fijas del código. Se calcula en la pantalla con los mismos datos del editor;
// las pruebas comparan este cálculo con el menú real de una persona de cada rol.
import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { Box, MenuItem, Select, Typography } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { estiloInput } from '../../usuarios/componentes/utilidades'
import { IconoMenu } from './comunes'
import { menuDeRol } from './utilidades'

const VistaPrevia = ({ estado, idRol, onCambiarRol }) => {
	const grupos = useMemo(() => menuDeRol(estado, idRol), [estado, idRol])
	const opciones = grupos.reduce((n, g) => n + g.items.length, 0)
	const rol = estado.roles.find((r) => r.id_rol === idRol)
	return (
		<Box component="aside" aria-label="Vista previa del menú por rol" sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }}>
			<Box sx={{ px: 1.5, py: 1.25, borderBottom: `1px solid ${colores.linea}` }}>
				<Typography component="h2" sx={{ fontSize: letra.lectura, fontWeight: 600, color: colores.tinta }}>Así lo ve un rol</Typography>
				<Typography component="label" htmlFor="vista-previa-rol" sx={{ fontSize: letra.nota, color: colores.texto2, display: 'block', mt: 1, mb: 0.5 }}>Rol</Typography>
				<Select id="vista-previa-rol" value={idRol ?? ''} onChange={(e) => onCambiarRol(Number(e.target.value))} fullWidth sx={estiloInput}>
					{estado.roles.map((r) => (
						<MenuItem key={r.id_rol} value={r.id_rol}>
							{r.nombre}
							<Typography component="span" sx={{ ml: 1, fontSize: letra.nota, color: colores.texto3 }}>
								{r.personas === 1 ? '1 persona' : `${r.personas} personas`}
							</Typography>
						</MenuItem>
					))}
				</Select>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
					{grupos.length} {grupos.length === 1 ? 'sección' : 'secciones'} · {opciones} {opciones === 1 ? 'opción' : 'opciones'}. Según los permisos del rol: las excepciones de cada persona pueden agregar o quitar opciones.
				</Typography>
			</Box>
			<Box component="nav" aria-label={`Menú de ${rol?.nombre ?? 'este rol'}`} sx={{ py: 1, maxHeight: { lg: 'calc(100vh - 260px)' }, overflow: 'auto' }}>
				{grupos.length === 0 && <Typography sx={{ px: 1.5, py: 1, fontSize: letra.apoyo, color: colores.texto3 }}>Este rol no ve ninguna opción.</Typography>}
				{grupos.map((g) => (
					<Box key={g.id} sx={{ mb: 0.5 }}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 0.5 }}>
							<IconoMenu nombre={g.icono} sx={{ fontSize: iconos.medio, color: colores.marino }} />
							<Typography sx={{ fontSize: letra.nota, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: colores.texto2 }}>{g.nombre}</Typography>
						</Box>
						{g.items.map((it) => (
							<Box key={it.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 4, pr: 1.5, py: 0.25 }}>
								<IconoMenu nombre={it.icono} sx={{ fontSize: iconos.chico, color: colores.texto3 }} />
								<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, flex: 1, minWidth: 0 }}>{it.nombre}</Typography>
								{it.fija && <LockOutlinedIcon titleAccess="Fija: la agrega el código" sx={{ fontSize: iconos.mini, color: colores.texto3 }} />}
							</Box>
						))}
					</Box>
				))}
			</Box>
		</Box>
	)
}

VistaPrevia.propTypes = { estado: PropTypes.object.isRequired, idRol: PropTypes.number, onCambiarRol: PropTypes.func.isRequired }

export default VistaPrevia

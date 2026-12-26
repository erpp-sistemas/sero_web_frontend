// S20 Mi cuenta › Mis datos. Solo se ven: los cambia quien administra Usuarios.
import { Avatar, Box, Typography } from '@mui/material'
import { misDatosRequest } from '../../api/miCuenta'
import { Tarjeta } from '../../components/piezas'
import { colores, letra } from '../../tema/nombres'
import { Apoyo, Fallo, Lista, Renglones } from './comun'
import useLeer from './useLeer'

const Datos = () => {
	const { datos, error, leer } = useLeer(misDatosRequest)
	const filas = datos ? [
		['Usuario', datos.usuario], ['Correo', datos.correo], ['Puesto', datos.puesto], ['Rol', datos.rol], ['Jefe directo', datos.jefe],
		['App de campo', datos.app ? 'Con acceso' : 'Sin acceso'],
	] : []
	return (
		<>
			<Tarjeta id="mc-datos" titulo="Mis datos" descripcion="Si algo está mal, pídele el cambio a quien administra Usuarios.">
				{error ? <Fallo texto={error} onReintentar={leer} /> : !datos ? <Renglones n={6} /> : (
					<>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
							<Avatar alt="" src={datos.foto ?? undefined} sx={{ width: 72, height: 72, border: `1px solid ${colores.linea}` }} />
							<Typography sx={{ fontSize: letra.seccion, fontWeight: 600, color: colores.tinta, overflowWrap: 'anywhere' }}>{datos.nombre}</Typography>
						</Box>
						<Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '160px minmax(0, 1fr)' }, columnGap: 2, rowGap: { xs: 0, sm: 1.25 } }}>
							{filas.map(([etiqueta, valor]) => (
								<Box key={etiqueta} sx={{ display: 'contents' }}>
									<Apoyo component="dt">{etiqueta}</Apoyo>
									<Typography component="dd" sx={{ m: 0, mb: { xs: 1.5, sm: 0 }, color: valor ? colores.tinta : colores.texto3, overflowWrap: 'anywhere' }}>{valor || 'Sin registrar'}</Typography>
								</Box>
							))}
						</Box>
					</>
				)}
			</Tarjeta>
			<Tarjeta id="mc-plazas" titulo="Dónde trabajas" descripcion="Las plazas, servicios y procesos que tienes asignados.">
				{error ? <Apoyo>No se pudieron cargar.</Apoyo> : !datos ? <Renglones n={2} /> : datos.todas_las_plazas ? <Typography>Todas las plazas, por tu rol.</Typography>
					: !datos.plazas.length ? <Typography>No tienes plazas asignadas. Pídeselas a quien administra Usuarios.</Typography> : (
						<Lista>
							{datos.plazas.map((p) => (
								<li key={`${p.id_plaza}-${p.id_servicio}`}>
									<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{p.plaza} · {p.servicio}</Typography>
									<Apoyo>{p.procesos.join(', ')}</Apoyo>
								</li>
							))}
						</Lista>
					)}
			</Tarjeta>
		</>
	)
}
export default Datos

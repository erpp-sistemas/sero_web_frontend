// S19 Inicio › "Vuelve a lo tuyo": las pantallas recientes que ya guarda Ctrl+K (de esta persona, en este navegador; nunca cuentas) o, si no hay,
// las primeras de su menú.
import { useContext } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { Box, Button, Skeleton, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import IconoMenu from '../../components/armazon/IconoMenu'
import { MAX_RECIENTES, abrirBuscador, pantallasRecientes } from '../../components/armazon/buscador'
import { ContextoPantallas } from '../../components/configuracion/contextoPantallas'
import { Tarjeta } from '../../components/piezas'
import { colores, esquinas, letra } from '../../tema/nombres'
import { INICIO } from '../../hooks/rutaInicio'

// En la columna derecha (desde 1280 px), sin recuadros y de dos en dos, para que el Inicio quepa sin desplazar.
const ANCHA = '@media (min-width: 1280px)'

const Accesos = () => {
	const { pantallas, cargando } = useContext(ContextoPantallas)
	const idUsuario = useSelector((state) => state.user.user_id)
	const recientes = pantallasRecientes(idUsuario, pantallas, INICIO)
	const lista = recientes.length ? recientes : pantallas.filter((p) => p.ruta && p.ruta !== '#').slice(0, MAX_RECIENTES)
	if (!cargando && !lista.length) return null
	return (
		<Tarjeta id="inicio-accesos" data-ayuda="inicio-accesos" titulo="Vuelve a lo tuyo" acciones={<Button variant="outlined" startIcon={<SearchIcon />} onClick={abrirBuscador} sx={{ display: { md: 'none' } }}>Buscar</Button>}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, [ANCHA]: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 1, rowGap: 0, mx: -1, mb: -1 } }}>
				{cargando ? [0, 1, 2, 3, 4].map((n) => <Skeleton key={n} variant="rounded" width={150} height={40} />) : lista.map((p) => (
					<Box key={`${p.id}|${p.ruta}`} component={Link} to={p.ruta.startsWith('/') ? p.ruta : `/${p.ruta}`} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, minHeight: 40, px: 1.5, border: `1px solid ${colores.borde}`, borderRadius: esquinas.control, color: colores.tinta, textDecoration: 'none', '&:hover': { bgcolor: colores.banda }, [ANCHA]: { border: 0, px: 1, minHeight: 36, minWidth: 0 } }}>
						<IconoMenu nombre={p.icono} /><Box component="span" sx={{ minWidth: 0 }}>{p.nombre}</Box>
					</Box>
				))}
			</Box>
			<Typography sx={{ display: { xs: 'none', md: 'block' }, fontSize: letra.apoyo, color: colores.texto3, mt: 1.5, [ANCHA]: { display: 'none' } }}>Ctrl + K busca una pantalla o una cuenta.</Typography>
		</Tarjeta>
	)
}

export default Accesos

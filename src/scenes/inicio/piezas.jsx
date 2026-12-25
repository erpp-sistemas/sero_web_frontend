// S19: el renglón del Inicio. Todo el renglón es un enlace a la pantalla donde se resuelve (con Ctrl o el botón de en medio abre otra pestaña).
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { Box, Button, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, letra, pesoLetra } from '../../tema/nombres'
import { ORILLA, RELLENO } from '../../components/piezas/estilos'
import { tnum } from '../tableros/gerente/comun'

const columnas = { xs: '72px minmax(0, 1fr) 12px', sm: '92px minmax(0, 1fr) 12px' }

export const Renglon = ({ cifra, titulo, detalle, etiqueta, a, onClick }) => (
	<Box component="li" sx={{ borderTop: `1px solid ${colores.linea}`, mx: ORILLA }}>
		<Box component={Link} to={a} onClick={onClick} sx={{
			display: 'grid', gridTemplateColumns: columnas, columnGap: 1.5, alignItems: 'baseline', px: RELLENO, py: 1.5, color: colores.tinta, textDecoration: 'none',
			'&:hover': { bgcolor: colores.banda }, '&:focus-visible': { outline: `2px solid ${colores.accion}`, outlineOffset: '-2px', borderRadius: esquinas.control },
		}}>
			<Typography component="span" sx={{ fontSize: letra.destacado, fontWeight: pesoLetra.titulo, textAlign: 'right', whiteSpace: 'nowrap', ...tnum }}>{cifra}</Typography>
			<Box component="span" sx={{ minWidth: 0 }}>
				<Typography component="span" sx={{ display: 'block' }}>{titulo}</Typography>
				<Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, mt: 0.25, ...tnum }}>
					{etiqueta && <Box component="span" sx={{ color: colores.texto3 }}>{etiqueta} · </Box>}{detalle}
				</Typography>
			</Box>
			<Box component="span" aria-hidden sx={{ color: colores.accion }}>›</Box>
		</Box>
	</Box>
)
Renglon.propTypes = { cifra: PropTypes.node, titulo: PropTypes.node.isRequired, detalle: PropTypes.node, etiqueta: PropTypes.string, a: PropTypes.string.isRequired, onClick: PropTypes.func }

export const Lista = ({ children, etiqueta }) => <Box component="ul" aria-label={etiqueta} sx={{ listStyle: 'none', p: 0, m: 0 }}>{children}</Box>
Lista.propTypes = { children: PropTypes.node, etiqueta: PropTypes.string }

export const EsqueletoRenglones = ({ n = 5 }) => (
	<Box aria-busy="true" aria-label="Cargando">
		{Array.from({ length: n }, (_, i) => (
			<Box key={i} sx={{ display: 'grid', gridTemplateColumns: columnas, columnGap: 1.5, borderTop: `1px solid ${colores.linea}`, mx: ORILLA, px: RELLENO, py: 1.5 }}>
				<Skeleton width={40} sx={{ justifySelf: 'end' }} /><Box><Skeleton width="60%" /><Skeleton width="85%" /></Box>
			</Box>
		))}
	</Box>
)
EsqueletoRenglones.propTypes = { n: PropTypes.number }

export const NoSePudo = ({ texto, onReintentar }) => (
	<Box role="alert" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5, py: 1.25, color: colores.error }}>
		<Typography sx={{ minWidth: 0 }}>{texto}</Typography>
		<Button size="small" onClick={onReintentar}>Reintentar</Button>
	</Box>
)
NoSePudo.propTypes = { texto: PropTypes.string.isRequired, onReintentar: PropTypes.func.isRequired }

export const VerMas = ({ a, children }) => (
	<Typography component={Link} to={a} sx={{ color: colores.accion, fontWeight: 500, fontSize: letra.apoyo, textDecoration: 'none', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', minHeight: 40, '&:hover': { textDecoration: 'underline' } }}>{children} ›</Typography>
)
VerMas.propTypes = { a: PropTypes.string.isRequired, children: PropTypes.node }

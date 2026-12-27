// S13-3: piezas del estilo nuevo que comparten las pantallas (docs/DESIGN.md): la tarjeta con su título, la cifra, el chip
// de filtro y el selector de vista. Los estilos de sus tablas están en ./estilos.js.
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, Typography } from '@mui/material'
import { altos, colores, esquinas, letra, pesoLetra } from '../../tema/nombres'
import { RELLENO, estiloTarjeta } from './estilos'

// Tarjeta con título (h2), frase y acciones a la derecha. `id` es el del título: la sección queda nombrada por él; `ancla`, el de la
// sección, para llegar a ella con un enlace o un índice.
export const Tarjeta = ({ id, ancla, titulo, descripcion, acciones, children, sx, ...resto }) => (
	<Box component="section" id={ancla} aria-labelledby={titulo && id ? id : undefined} sx={{ ...estiloTarjeta, p: RELLENO, minWidth: 0, ...sx }} {...resto}>
		{(titulo || acciones) && (
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', columnGap: 2, rowGap: 1, mb: 1.5 }}>
				<Box sx={{ minWidth: 0, flex: '1 1 260px' }}>
					{titulo && <Typography id={id} variant="h2" component="h2" sx={{ color: colores.tinta }}>{titulo}</Typography>}
					{descripcion && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5 }}>{descripcion}</Typography>}
				</Box>
				{acciones}
			</Box>
		)}
		{children}
	</Box>
)
Tarjeta.propTypes = { id: PropTypes.string, ancla: PropTypes.string, titulo: PropTypes.node, descripcion: PropTypes.node, acciones: PropTypes.node, children: PropTypes.node, sx: PropTypes.object }

// Cifra en su tarjeta: número, etiqueta debajo y una o dos líneas de apoyo. Con `onValor`, el número también es un botón.
export const Cifra = ({ valor, etiqueta, detalle, extra, onValor, etiquetaValor, children, sx, ...resto }) => (
	<Box sx={{ ...estiloTarjeta, p: RELLENO, minWidth: 0, ...sx }} {...resto}>
		<Typography component="div" sx={{ fontSize: { xs: letra.cifraChica, md: letra.cifraMedia }, fontWeight: pesoLetra.titulo, lineHeight: 1.1, letterSpacing: '-0.02em', color: colores.tinta, fontFeatureSettings: '"tnum"', overflowWrap: 'anywhere' }}>
			{onValor ? (
				<ButtonBase onClick={onValor} aria-label={etiquetaValor} sx={{ font: 'inherit', letterSpacing: 'inherit', color: 'inherit', borderRadius: esquinas.control, '&:hover': { textDecoration: 'underline' } }}>
					{valor}
				</ButtonBase>
			) : valor}
		</Typography>
		<Typography sx={{ color: colores.texto2, mt: 0.75 }}>{etiqueta}</Typography>
		{detalle && <Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25 }}>{detalle}</Typography>}
		{extra && <Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25 }}>{extra}</Typography>}
		{children}
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node, extra: PropTypes.node, onValor: PropTypes.func, etiquetaValor: PropTypes.string, children: PropTypes.node, sx: PropTypes.object }

// Chip de filtro (píldora): el elegido, en fondo marino tenue con borde marino.
export const Pill = ({ activo = false, texto, conteo, onClick, alto = 32, ...resto }) => (
	<ButtonBase
		onClick={onClick}
		aria-pressed={activo}
		sx={{
			height: alto,
			px: 1.5,
			gap: 0.75,
			borderRadius: esquinas.pildora,
			fontSize: letra.apoyo,
			whiteSpace: 'nowrap',
			border: `1px solid ${activo ? colores.marino : colores.borde}`,
			bgcolor: activo ? colores.seleccion : colores.tarjeta,
			color: activo ? colores.tinta : colores.texto2,
			'&:hover': { bgcolor: activo ? colores.seleccion : colores.banda },
		}}
		{...resto}
	>
		{texto}
		{conteo !== undefined && <Box component="span" sx={{ color: colores.texto3, fontFeatureSettings: '"tnum"' }}>{conteo}</Box>}
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, texto: PropTypes.node, conteo: PropTypes.node, onClick: PropTypes.func, alto: PropTypes.number }

// Selector entre dos o más vistas de la misma información: [{ clave, texto, onClick }]. `ayuda` (S21): marca para señalarla en un recorrido.
export const SelectorVista = ({ vistas, actual, etiqueta = 'Vista' }) => (
	<Box role="group" aria-label={etiqueta} sx={{ display: 'flex', gap: '2px', p: '2px', border: `1px solid ${colores.borde}`, borderRadius: esquinas.control, bgcolor: colores.tarjeta, height: altos.control }}>
		{vistas.map((v) => {
			const activa = v.clave === actual
			return (
				<Button
					key={v.clave}
					data-ayuda={v.ayuda}
					aria-pressed={activa ? 'true' : undefined}
					onClick={activa ? undefined : v.onClick}
					sx={{ height: '100%', minWidth: 0, px: 1.75, fontWeight: activa ? 500 : 400, color: activa ? colores.tinta : colores.texto2, bgcolor: activa ? colores.seleccion : 'transparent', '&:hover': { bgcolor: activa ? colores.seleccion : colores.banda } }}
				>
					{v.texto}
				</Button>
			)
		})}
	</Box>
)
SelectorVista.propTypes = { vistas: PropTypes.arrayOf(PropTypes.shape({ clave: PropTypes.string, texto: PropTypes.string, onClick: PropTypes.func, ayuda: PropTypes.string })).isRequired, actual: PropTypes.string.isRequired, etiqueta: PropTypes.string }

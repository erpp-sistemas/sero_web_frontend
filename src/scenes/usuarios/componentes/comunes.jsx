// S02-H2.4: piezas comunes de las pantallas de usuarios (DESIGN.md: encabezado de página, estados, chip, campo).
import PropTypes from 'prop-types'
import { Box, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { ORILLA } from '../../../components/piezas/estilos'
import { ESTADOS } from './utilidades'

// Encabezado igual en todas: eyebrow → título 30/300 → frase → acciones a la derecha.
export const EncabezadoPagina = ({ eyebrow, titulo, descripcion, acciones }) => (
	<Box
		// Revisión UX 2026-12 (#3): el título se queda con al menos 360 px; si los botones no caben a su lado, bajan
		// a una línea propia (antes el título se partía en dos: "Hoy en / campo").
		sx={{
			display: 'flex',
			flexDirection: { xs: 'column', sm: 'row' },
			flexWrap: 'wrap',
			alignItems: { xs: 'stretch', sm: 'flex-end' },
			justifyContent: 'space-between',
			gap: 2,
			mb: 3,
		}}
	>
		<Box sx={{ minWidth: 0, flex: { sm: '1 1 360px' } }}>
			{eyebrow && (
				<Typography variant="overline" component="p" sx={{ lineHeight: 1.45, display: 'block' }}>
					{eyebrow}
				</Typography>
			)}
			<Typography variant="h1" component="h1" sx={{ color: colores.tinta, mt: 0.5 }}>
				{titulo}
			</Typography>
			{descripcion && <Typography sx={{ color: colores.texto2, mt: 1 }}>{descripcion}</Typography>}
		</Box>
		{acciones && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', flex: { sm: '0 1 auto' }, justifyContent: { sm: 'flex-end' }, ml: { sm: 'auto' } }}>{acciones}</Box>}
	</Box>
)

EncabezadoPagina.propTypes = {
	eyebrow: PropTypes.string,
	titulo: PropTypes.string.isRequired,
	descripcion: PropTypes.node,
	acciones: PropTypes.node,
}

// Estado vacío / error / sin permiso: ícono de línea 32px, título 16/500, una frase, una acción.
// `dentro`: va dentro de una tarjeta, sin su propio marco.
export const EstadoPantalla = ({ icono: Icono, titulo, descripcion, accion, dentro = false }) => (
	<Box
		role="status"
		sx={{
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			textAlign: 'center',
			py: 6,
			px: 2,
			...(dentro ? {} : { border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }),
		}}
	>
		{Icono && <Icono sx={{ fontSize: iconos.aviso, color: colores.texto3 }} />}
		<Typography sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mt: 1.5 }}>{titulo}</Typography>
		{descripcion && <Typography sx={{ color: colores.texto2, mt: 0.5, maxWidth: 420 }}>{descripcion}</Typography>}
		{accion && <Box sx={{ mt: 2 }}>{accion}</Box>}
	</Box>
)

EstadoPantalla.propTypes = {
	icono: PropTypes.elementType,
	titulo: PropTypes.string.isRequired,
	descripcion: PropTypes.node,
	accion: PropTypes.node,
	dentro: PropTypes.bool,
}

// Chip de estado: pill 12px con punto de 6px (nunca solo color: siempre lleva texto).
export const ChipEstado = ({ tipo = 'neutro', children }) => {
	const c = ESTADOS[tipo] ?? ESTADOS.neutro
	return (
		<Box
			component="span"
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: '6px',
				px: 1,
				py: '2px',
				borderRadius: esquinas.pildora,
				bgcolor: c.fondo,
				color: c.texto,
				fontSize: letra.nota,
				lineHeight: 1.45,
				whiteSpace: 'nowrap',
			}}
		>
			<Box component="span" aria-hidden sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: c.texto, flexShrink: 0 }} />
			{children}
		</Box>
	)
}

ChipEstado.propTypes = { tipo: PropTypes.oneOf(Object.keys(ESTADOS)), children: PropTypes.node }

// Campo de formulario con etiqueta real arriba (13–14px) y error debajo (12px).
export const Campo = ({ id, etiqueta, ayuda, error, obligatorio, children, sx }) => (
	<Box sx={sx}>
		<Typography component="label" htmlFor={id} sx={{ display: 'block', mb: 0.75, fontSize: letra.cuerpo, color: colores.tinta }}>
			{etiqueta}
			{obligatorio && (
				<Box component="span" aria-hidden sx={{ color: colores.texto3 }}>
					{' '}
					*
				</Box>
			)}
		</Typography>
		{children}
		{error ? (
			<Typography id={`${id}-error`} role="alert" sx={{ mt: 0.75, fontSize: letra.nota, color: colores.error }}>
				{error}
			</Typography>
		) : (
			ayuda && (
				<Typography id={`${id}-ayuda`} sx={{ mt: 0.75, fontSize: letra.nota, color: colores.texto3 }}>
					{ayuda}
				</Typography>
			)
		)}
	</Box>
)

Campo.propTypes = {
	id: PropTypes.string.isRequired,
	etiqueta: PropTypes.string.isRequired,
	ayuda: PropTypes.node,
	error: PropTypes.string,
	obligatorio: PropTypes.bool,
	children: PropTypes.node.isRequired,
	sx: PropTypes.object,
}

// Revisión UX 2026-12 (regla c de DESIGN.md): mientras carga una tabla, su forma (encabezado y filas), nunca un bloque
// en blanco ni un spinner.
// `dentro`: va dentro de una tarjeta y llega a sus orillas, como la tabla que espera.
export const EsqueletoTabla = ({ columnas = 4, filas = 8, dentro = false }) => (
	<Box aria-busy="true" aria-label="Cargando la tabla" sx={{ ...(dentro ? { mx: ORILLA, borderTop: `1px solid ${colores.linea}` } : { border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta }), overflow: 'hidden' }}>
		<Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))`, gap: 2, px: 2, py: 1.25, bgcolor: colores.banda, borderBottom: `1px solid ${colores.linea}` }}>
			{Array.from({ length: columnas }).map((_, i) => <Skeleton key={i} width="50%" sx={{ fontSize: letra.nota }} />)}
		</Box>
		{Array.from({ length: filas }).map((_, f) => (
			<Box key={f} sx={{ display: 'grid', gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))`, gap: 2, px: 2, py: 1.25, borderBottom: f < filas - 1 ? `1px solid ${colores.linea}` : 'none' }}>
				{Array.from({ length: columnas }).map((_, c) => <Skeleton key={c} width={`${50 + ((f * 7 + c * 13) % 45)}%`} sx={{ fontSize: letra.apoyo }} />)}
			</Box>
		))}
	</Box>
)

EsqueletoTabla.propTypes = { columnas: PropTypes.number, filas: PropTypes.number, dentro: PropTypes.bool }

// Regla c: mientras carga un formulario, sus etiquetas y campos.
export const EsqueletoCampos = ({ campos = 6, columnas = 2 }) => (
	<Box aria-busy="true" aria-label="Cargando" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${columnas}, minmax(0, 1fr))` }, gap: 2.5 }}>
		{Array.from({ length: campos }).map((_, i) => (
			<Box key={i}>
				<Skeleton width={`${30 + ((i * 11) % 30)}%`} sx={{ fontSize: letra.apoyo, mb: 0.75 }} />
				<Skeleton variant="rounded" height={40} />
			</Box>
		))}
	</Box>
)

EsqueletoCampos.propTypes = { campos: PropTypes.number, columnas: PropTypes.number }

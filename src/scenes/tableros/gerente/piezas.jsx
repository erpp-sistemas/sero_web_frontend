// S08-b Tablero de Gerente: piezas que comparten sus secciones.
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, letra, pesoLetra } from '../../../tema/nombres'
import { ALTO_INDICE, SEMAFORO, numero, pct, pesos, tnum } from './comun'

export const Punto = ({ color, lado = 10 }) => <Box component="span" aria-hidden sx={{ display: 'inline-block', width: lado, height: lado, borderRadius: '50%', bgcolor: SEMAFORO[color].hex, border: `1px solid ${colores.aroSemaforo}`, flexShrink: 0 }} />
Punto.propTypes = { color: PropTypes.string.isRequired, lado: PropTypes.number }

export const Pill = ({ activo, onClick, children, disabled }) => (
	<ButtonBase onClick={onClick} aria-pressed={activo} disabled={disabled}
		sx={{
			height: 32, px: 1.5, gap: 0.75, borderRadius: esquinas.pildora, fontSize: letra.apoyo, border: `1px solid ${activo ? colores.marino : colores.borde}`, ...tnum,
			bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2, '&:hover': { bgcolor: activo ? colores.seleccion : colores.banda },
			'&.Mui-disabled': { color: colores.texto3, bgcolor: colores.banda },
		}}>
		{children}
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, onClick: PropTypes.func, children: PropTypes.node, disabled: PropTypes.bool }

// Enlace-botón de texto: acciones secundarias dentro de una sección.
export const Accion = ({ onClick, children, sx, ...resto }) => (
	<ButtonBase onClick={onClick} {...resto}
		sx={{ color: colores.accion, fontSize: letra.apoyo, fontWeight: 500, minHeight: 32, px: 0.75, mx: -0.75, borderRadius: esquinas.control, textAlign: 'left', '&:hover': { textDecoration: 'underline', bgcolor: colores.banda }, ...sx }}>
		{children}
	</ButtonBase>
)
Accion.propTypes = { onClick: PropTypes.func, children: PropTypes.node, sx: PropTypes.object }

// Páginas de una tabla: nunca se dibujan miles de filas.
export const Paginas = ({ pagina, porPagina, total, onPagina, que, cargando = false }) => {
	const ultima = Math.max(1, Math.ceil(total / porPagina))
	if (ultima === 1) return null
	return (
		<Box component="nav" aria-label={`Páginas de ${que}`} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 1.5 }}>
			<Button variant="outlined" size="small" sx={{ height: 32 }} disabled={pagina <= 1 || cargando} onClick={() => onPagina(pagina - 1)}>Anteriores</Button>
			<Button variant="outlined" size="small" sx={{ height: 32 }} disabled={pagina >= ultima || cargando} onClick={() => onPagina(pagina + 1)}>Siguientes</Button>
			<Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{numero((pagina - 1) * porPagina + 1)} a {numero(Math.min(total, pagina * porPagina))} de {numero(total)} {que}</Typography>
		</Box>
	)
}
Paginas.propTypes = { pagina: PropTypes.number.isRequired, porPagina: PropTypes.number.isRequired, total: PropTypes.number.isRequired, onPagina: PropTypes.func.isRequired, que: PropTypes.string.isRequired, cargando: PropTypes.bool }

export const Cifra = ({ valor, etiqueta, detalle, sx }) => (
	<Box sx={{ minWidth: 0, ...sx }}>
		<Typography sx={{ fontSize: { xs: letra.cifra, md: letra.cifraGrande }, fontWeight: pesoLetra.titulo, lineHeight: 1.05, letterSpacing: '-0.02em', color: colores.tinta, ...tnum }}>{valor}</Typography>
		<Typography sx={{ color: colores.texto2, mt: 1 }}>{etiqueta}</Typography>
		{detalle && <Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 0.25, ...tnum }}>{detalle}</Typography>}
	</Box>
)
Cifra.propTypes = { valor: PropTypes.node, etiqueta: PropTypes.node, detalle: PropTypes.node, sx: PropTypes.object }

export const Seccion = ({ id, titulo, descripcion, acciones, children, sx }) => (
	<Box component="section" id={id} aria-labelledby={`${id}-titulo`} sx={{ pt: 4, mt: 4, borderTop: `1px solid ${colores.linea}`, minWidth: 0, scrollMarginTop: `${ALTO_INDICE}px`, ...sx }}>
		<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 2, flexWrap: 'wrap' }}>
			<Box sx={{ minWidth: 0, maxWidth: 820 }}>
				<Typography id={`${id}-titulo`} variant="h2" component="h2" sx={{ color: colores.tinta }}>{titulo}</Typography>
				{descripcion && <Typography sx={{ color: colores.texto2, mt: 0.5 }}>{descripcion}</Typography>}
			</Box>
			{acciones}
		</Box>
		{children}
	</Box>
)
Seccion.propTypes = { id: PropTypes.string.isRequired, titulo: PropTypes.string.isRequired, descripcion: PropTypes.node, acciones: PropTypes.node, children: PropTypes.node, sx: PropTypes.object }

// Cambio contra el periodo anterior, en puntos o en %. Sin datos antes no se inventa un porcentaje.
export const Cambio = ({ actual, anterior, contra, puntos = false, dinero = false, sinAntes = 'Sin datos en el periodo anterior' }) => {
	if (anterior === null || anterior === undefined || (!puntos && !anterior)) return <span>{sinAntes}</span>
	if (actual === null || actual === undefined) return null
	const v = puntos ? Math.round((actual - anterior) * 10) / 10 : Math.round(((actual - anterior) / anterior) * 100)
	const antes = puntos ? pct(anterior) : dinero ? pesos(anterior) : numero(anterior)
	return (
		<span>
			{v === 0 ? 'Igual que' : <><Box component="span" sx={{ color: v > 0 ? colores.exito : colores.error, fontWeight: 500 }}>{v > 0 ? '▲' : '▼'} {numero(Math.abs(v))}{puntos ? ' puntos' : '%'}</Box> contra</>} {contra} ({antes})
		</span>
	)
}
Cambio.propTypes = { actual: PropTypes.number, anterior: PropTypes.number, contra: PropTypes.string, puntos: PropTypes.bool, dinero: PropTypes.bool, sinAntes: PropTypes.string }

// Cada sección carga por su cuenta: si una falla, las demás siguen. Con datos de otros filtros en pantalla, se atenúan mientras llegan los nuevos.
export const Parte = ({ parte, alto = 200, nombre, esqueleto, children }) => {
	if (parte.error && !parte.actual) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={parte.recargar}>Reintentar</Button>}>{parte.error.mensaje}</Alert>
	if (!parte.data) return <Box aria-busy="true" aria-label={`Cargando ${nombre}`}>{esqueleto ?? <Skeleton variant="rounded" height={alto} />}</Box>
	return <Box aria-busy={!parte.actual} sx={{ opacity: parte.actual ? 1 : 0.45, transition: 'opacity 150ms', pointerEvents: parte.actual ? 'auto' : 'none' }}>{children(parte.data)}</Box>
}
Parte.propTypes = { parte: PropTypes.object.isRequired, alto: PropTypes.number, nombre: PropTypes.string, esqueleto: PropTypes.node, children: PropTypes.func.isRequired }

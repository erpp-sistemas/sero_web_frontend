// S08-b Tablero de Gerente: piezas que comparten sus secciones.
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { Cifra, Pill as PillComun, Tarjeta } from '../../../components/piezas'
import { MARGEN_SECCION, SEMAFORO, numero, pct, pesos, tnum } from './comun'

export { Cifra }

export const Punto = ({ color, lado = 10 }) => <Box component="span" aria-hidden sx={{ display: 'inline-block', width: lado, height: lado, borderRadius: '50%', bgcolor: SEMAFORO[color].hex, border: `1px solid ${colores.aroSemaforo}`, flexShrink: 0 }} />
Punto.propTypes = { color: PropTypes.string.isRequired, lado: PropTypes.number }

export const Pill = ({ children, ...resto }) => <PillComun texto={children} {...resto} />
Pill.propTypes = { children: PropTypes.node }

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

// Una sección del tablero: una tarjeta con su título, a la que llegan el índice y los enlaces de Dirección (`id`).
export const Seccion = ({ id, titulo, descripcion, sx, ...resto }) => (
	<Tarjeta ancla={id} id={`${id}-titulo`} titulo={titulo} descripcion={descripcion && <Box component="span" sx={{ display: 'block', maxWidth: 820, ...tnum }}>{descripcion}</Box>}
		sx={{ mt: 2, scrollMarginTop: `${MARGEN_SECCION}px`, ...sx }} {...resto} />
)
Seccion.propTypes = { id: PropTypes.string.isRequired, titulo: PropTypes.string.isRequired, descripcion: PropTypes.node, sx: PropTypes.object }

// Mientras llega una sección o las cifras.
export const EsqueletoFilas = ({ filas = 6 }) => <Box sx={{ display: 'grid', gap: 1 }}>{Array.from({ length: filas }).map((_, i) => <Skeleton key={i} variant="rounded" height={40} />)}</Box>
EsqueletoFilas.propTypes = { filas: PropTypes.number }
export const EsqueletoCifra = () => <Tarjeta><Skeleton height={36} width="70%" /><Skeleton width="60%" /><Skeleton width="85%" /></Tarjeta>

// Cambio contra el periodo anterior, en puntos o en %. Sin datos antes no se inventa un porcentaje.
export const Cambio = ({ actual, anterior, contra, puntos = false, dinero = false, sinAntes = 'Sin datos en el periodo anterior' }) => {
	if (anterior === null || anterior === undefined || (!puntos && !anterior)) return <span>{sinAntes}</span>
	if (actual === null || actual === undefined) return null
	const v = puntos ? Math.round((actual - anterior) * 10) / 10 : Math.round(((actual - anterior) / anterior) * 100)
	const antes = puntos ? pct(anterior) : dinero ? pesos(anterior) : numero(anterior)
	const cuanto = `${numero(Math.abs(v))}${puntos ? (Math.abs(v) === 1 ? ' punto' : ' puntos') : '%'} ${v > 0 ? 'más' : 'menos'}`
	return (
		<span>
			{v === 0 ? 'Igual' : <Box component="span" sx={{ color: v > 0 ? colores.exito : colores.error, fontWeight: 500 }}>{cuanto}</Box>} que en {contra} ({antes})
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

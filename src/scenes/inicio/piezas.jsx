// S19: el renglón del Inicio. Todo el renglón lleva a la pantalla donde se resuelve (con Ctrl o el botón de en medio abre otra pestaña): el enlace
// es el título y cubre el renglón completo, para que el detalle pueda llevar los suyos.
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { Box, Button, Skeleton, Typography } from '@mui/material'
import { colores, esquinas, letra, pesoLetra } from '../../tema/nombres'
import { ORILLA, RELLENO } from '../../components/piezas/estilos'
import { tnum } from '../tableros/gerente/comun'

const columnas = { xs: '56px minmax(0, 1fr) 12px', sm: '64px minmax(0, 1fr) auto 12px' }
const foco = { outline: `2px solid ${colores.accion}`, outlineOffset: '-2px', borderRadius: esquinas.control }

// El detalle, con las palabras de `enlaces` ({ texto, ruta }) vueltas enlaces propios, por encima del del renglón.
const conEnlaces = (detalle, enlaces, onClick) => {
	const partes = []
	let resto = detalle
	for (const e of enlaces) {
		const en = resto.indexOf(e.texto)
		if (en < 0) continue
		partes.push(resto.slice(0, en), <Box key={e.texto} component={Link} to={e.ruta} onClick={onClick} sx={{ position: 'relative', zIndex: 1, display: 'inline-block', py: '4px', my: '-4px', color: colores.accion, fontWeight: 500, textDecoration: 'underline', textUnderlineOffset: '3px', '&:focus-visible': foco }}>{e.texto}</Box>)
		resto = resto.slice(en + e.texto.length)
	}
	return [...partes, resto]
}

// marca = no hay número que dar ("Falta"): etiqueta pequeña. gravedad = { texto, color }. discreto = "Para planear": el número, del tamaño del texto.
export const Renglon = ({ cifra, marca, titulo, detalle, enlaces = [], gravedad, etiqueta, a, onClick, discreto = false }) => (
	<Box component="li" sx={{ borderTop: `1px solid ${colores.linea}`, mx: ORILLA }}>
		<Box sx={{ position: 'relative', display: 'grid', gridTemplateColumns: columnas, columnGap: 1.5, alignItems: 'baseline', px: RELLENO, py: discreto ? 1 : 1.25, color: discreto ? colores.texto2 : colores.tinta, '&:hover': { bgcolor: colores.banda }, '&:has(> div > a:focus-visible)': foco }}>
			<Box sx={{ textAlign: 'right', whiteSpace: 'nowrap', ...tnum }}>
				{marca ? <Box component="span" sx={{ fontSize: letra.nota, fontWeight: 500, color: colores.aviso, bgcolor: colores.avisoFondo, borderRadius: esquinas.control, px: 0.75, py: '3px' }}>{marca}</Box>
					: <Typography component="span" sx={discreto ? {} : { fontSize: letra.destacado, fontWeight: pesoLetra.titulo }}>{cifra}</Typography>}
			</Box>
			<Box sx={{ minWidth: 0 }}>
				<Typography component={Link} to={a} onClick={onClick} aria-label={`${marca ? `${marca}:` : cifra} ${titulo}`}
					sx={{ display: 'block', color: 'inherit', textDecoration: 'none', '&:focus-visible': { outline: 'none' }, '&::after': { content: '""', position: 'absolute', inset: 0 } }}>{titulo}</Typography>
				<Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, mt: 0.25, ...tnum }}>
					{etiqueta && <Box component="span" sx={{ color: colores.texto3 }}>{etiqueta} · </Box>}{conEnlaces(detalle, enlaces, onClick)}
				</Typography>
			</Box>
			{gravedad && (
				<Box component="span" sx={{ gridColumn: { xs: 2, sm: 3 }, mt: { xs: 0.5, sm: 0 }, display: 'inline-flex', alignItems: 'center', gap: 0.75, minWidth: { sm: 102 }, fontSize: letra.nota, color: colores.texto2, whiteSpace: 'nowrap' }}>
					<Box component="span" aria-hidden data-punto="" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: gravedad.color, flexShrink: 0 }} />{gravedad.texto}
				</Box>
			)}
			<Box component="span" aria-hidden sx={{ gridColumn: { xs: 3, sm: 4 }, gridRow: 1, color: colores.accion }}>›</Box>
		</Box>
	</Box>
)
Renglon.propTypes = {
	cifra: PropTypes.string, marca: PropTypes.string, titulo: PropTypes.string.isRequired, detalle: PropTypes.string.isRequired, enlaces: PropTypes.arrayOf(PropTypes.shape({ texto: PropTypes.string, ruta: PropTypes.string })),
	gravedad: PropTypes.shape({ texto: PropTypes.string, color: PropTypes.string }), etiqueta: PropTypes.string, a: PropTypes.string.isRequired, onClick: PropTypes.func, discreto: PropTypes.bool,
}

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

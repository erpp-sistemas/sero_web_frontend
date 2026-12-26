// S20 Mi cuenta: lo que comparten sus secciones.
import PropTypes from 'prop-types'
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'

export const Fallo = ({ texto, onReintentar }) => (
	<Alert severity="error" action={onReintentar && <Button size="small" onClick={onReintentar}>Reintentar</Button>}>{texto}</Alert>
)
Fallo.propTypes = { texto: PropTypes.string, onReintentar: PropTypes.func }

export const Renglones = ({ n = 4 }) => <Box aria-busy="true" aria-label="Cargando">{Array.from({ length: n }).map((_, i) => <Skeleton key={i} height={40} width={`${90 - ((i * 17) % 40)}%`} />)}</Box>
Renglones.propTypes = { n: PropTypes.number }

// Lista de renglones separados por una línea.
export const Lista = ({ children, ...resto }) => (
	<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, '& > li': { py: 1.25, borderTop: `1px solid ${colores.linea}` }, '& > li:first-of-type': { borderTop: 'none', pt: 0 }, '& > li:last-of-type': { pb: 0 } }} {...resto}>{children}</Box>
)
Lista.propTypes = { children: PropTypes.node }

export const Apoyo = ({ children, sx, ...resto }) => <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...sx }} {...resto}>{children}</Typography>
Apoyo.propTypes = { children: PropTypes.node, sx: PropTypes.object }

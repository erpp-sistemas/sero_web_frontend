// S18 Fichas (beta): el camino del mes, Completar › Revisar › Generar › Entregar. Ninguno está bloqueado: si algo todavía no se puede, el paso dice por qué.
// En teléfono se ve solo el paso en el que se está, con un menú para ver los demás.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, Menu, MenuItem, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { colores, esquinas, letra } from '../../tema/nombres'
import { tnum } from './comun'
import { PASOS } from './pasos'

const Numero = ({ n, listo, actual }) => (
	<Box component="span" aria-hidden sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: 24, height: 24, borderRadius: '50%', fontSize: letra.apoyo, fontWeight: 500, border: `1px solid ${actual ? colores.marino : colores.borde}`, color: listo ? colores.exito : actual ? colores.tinta : colores.texto2, bgcolor: colores.tarjeta }}>
		{listo ? <CheckIcon sx={{ fontSize: 16 }} /> : n}
	</Box>
)
Numero.propTypes = { n: PropTypes.number.isRequired, listo: PropTypes.bool, actual: PropTypes.bool }

const Camino = ({ actual, estado, onIr }) => {
	const [ancla, setAncla] = useState(null)
	const i = PASOS.findIndex(([k]) => k === actual)
	return (
		<Box component="nav" aria-label="Pasos del mes" data-ayuda="fichas-pasos" sx={{ mb: 2 }}>
			<Box component="ol" sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, listStyle: 'none', m: 0, p: 0 }}>
				{PASOS.map(([k, t], j) => (
					<Box component="li" key={k} sx={{ display: 'flex', minWidth: 0 }}>
						<ButtonBase onClick={() => onIr(k)} aria-current={k === actual ? 'step' : undefined}
							sx={{ width: '100%', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', gap: 1, p: 1.5, borderRadius: esquinas.tarjeta, border: `1px solid ${k === actual ? colores.marino : colores.borde}`, bgcolor: k === actual ? colores.seleccion : colores.tarjeta, '&:hover': { bgcolor: k === actual ? colores.seleccion : colores.banda } }}>
							<Numero n={j + 1} listo={estado[k].listo} actual={k === actual} />
							<Box component="span" sx={{ minWidth: 0 }}>
								<Box component="span" sx={{ display: 'block', fontWeight: 500, color: colores.tinta }}>{t}</Box>
								<Box component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{estado[k].texto}</Box>
							</Box>
						</ButtonBase>
					</Box>
				))}
			</Box>
			<Box sx={{ display: { xs: 'block', sm: 'none' } }}>
				<Button fullWidth variant="outlined" aria-haspopup="menu" aria-expanded={Boolean(ancla)} endIcon={<ExpandMoreIcon />} onClick={(e) => setAncla(e.currentTarget)} sx={{ justifyContent: 'space-between' }}>{`Paso ${i + 1} de 4: ${PASOS[i][1]}`}</Button>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.75, ...tnum }}>{estado[actual].texto}</Typography>
				<Menu anchorEl={ancla} open={Boolean(ancla)} onClose={() => setAncla(null)} MenuListProps={{ 'aria-label': 'Pasos del mes' }}>
					{PASOS.map(([k, t], j) => <MenuItem key={k} selected={k === actual} onClick={() => { setAncla(null); onIr(k) }} sx={{ gap: 1.5 }}><Numero n={j + 1} listo={estado[k].listo} actual={k === actual} /><Box component="span">{t}<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2 }}>{estado[k].texto}</Box></Box></MenuItem>)}
				</Menu>
			</Box>
		</Box>
	)
}
Camino.propTypes = { actual: PropTypes.string.isRequired, estado: PropTypes.object.isRequired, onIr: PropTypes.func.isRequired }

export default Camino

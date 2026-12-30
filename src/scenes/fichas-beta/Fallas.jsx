// S18: las fichas a las que les falta algo (la entrega no se cierra) o, ya cerrada, los PDF que no salieron. De cada una, qué pasó, qué hacer y el botón que lo arregla.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'
import { numero, plural } from './comun'

const DE_ENTRADA = 5
const Fallas = ({ fallas, sonPdf = false, cerrada = false, puedeCompletar, puedeReintentar, ocupado, onCompletar, onReintentar }) => {
	const [todas, setTodas] = useState(false)
	const vistas = todas ? fallas : fallas.slice(0, DE_ENTRADA)
	const pasajeras = fallas.filter((f) => f.accion === 'reintentar').length
	return (
		<Alert severity="warning" sx={{ mb: 2, '& .MuiAlert-message': { flex: 1, minWidth: 0 } }}>
			<Typography sx={{ fontWeight: 500, color: colores.tinta }}>{sonPdf ? `${plural(fallas.length, 'PDF no salió', 'PDF no salieron')}.${cerrada ? ' La entrega sigue cerrada.' : ''}` : fallas.length === 1 ? 'A 1 ficha le falta algo' : `A ${numero(fallas.length)} fichas les falta algo`}</Typography>
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{vistas.map((f) => (
					<Box component="li" key={f.cuenta} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 0.75, py: 1, borderBottom: `1px solid ${colores.linea}` }}>
						<Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
							<Typography sx={{ color: colores.tinta }}><strong>{f.cuenta}.</strong> {f.que}</Typography>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{f.hacer}</Typography>
						</Box>
						{f.accion === 'completar' && puedeCompletar && <Button size="small" variant="outlined" onClick={() => onCompletar(f)}>Completar</Button>}
					</Box>
				))}
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
				{puedeReintentar && <Button size="small" variant={pasajeras === fallas.length ? 'contained' : 'outlined'} disabled={ocupado} onClick={onReintentar}>{ocupado ? 'Pidiendo…' : fallas.length === 1 ? 'Volver a intentar' : `Volver a intentar las ${fallas.length}`}</Button>}
				{fallas.length > DE_ENTRADA && <Button size="small" onClick={() => setTodas((x) => !x)}>{todas ? 'Ver menos' : `Ver las ${fallas.length}`}</Button>}
			</Box>
		</Alert>
	)
}
Fallas.propTypes = { fallas: PropTypes.array.isRequired, sonPdf: PropTypes.bool, cerrada: PropTypes.bool, puedeCompletar: PropTypes.bool, puedeReintentar: PropTypes.bool, ocupado: PropTypes.bool, onCompletar: PropTypes.func, onReintentar: PropTypes.func }

export default Fallas

// S21-c: las novedades, arriba de "Avisos de SERO". "Ver cómo funciona" abre el panel de ayuda encima de la pantalla actual.
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import { abrirAyuda } from '../../ayuda/pedir'
import { colores, letra } from '../../tema/nombres'

const Novedades = ({ lista, onLeer, onIr }) => (
	<Box component="ul" aria-label="Novedades" sx={{ listStyle: 'none', m: 0, p: 0 }}>
		{lista.map((n) => (
			<Box component="li" key={n.clave} sx={{ borderTop: `1px solid ${colores.linea}`, bgcolor: n.leida ? 'transparent' : colores.accionSuave, px: 2, py: 1.25 }}>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{n.leida ? 'Novedad' : 'Novedad · Nueva'}</Typography>
				<Typography sx={{ fontSize: letra.cuerpo, fontWeight: n.leida ? 400 : 600, color: colores.tinta }}>{n.titulo}</Typography>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.25 }}>{n.texto}</Typography>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, mt: 1 }}>
					<Button size="small" variant="outlined" onClick={() => { onLeer([n]); onIr?.(); abrirAyuda(n.modulo, n.tarea) }}>Ver cómo funciona</Button>
					{!n.leida && <Button size="small" onClick={() => onLeer([n])} sx={{ px: 0, minWidth: 0 }}>Marcar como leída</Button>}
				</Box>
			</Box>
		))}
	</Box>
)
Novedades.propTypes = { lista: PropTypes.array.isRequired, onLeer: PropTypes.func.isRequired, onIr: PropTypes.func }
export default Novedades

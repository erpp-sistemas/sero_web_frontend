// S20-c Lo que dice un aviso: por plaza, los mismos asuntos y en el mismo orden que el Inicio, con el enlace a esa plaza.
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Link, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'
import { GRAVEDAD } from '../../scenes/inicio/gravedad'

// Un aviso al momento de un solo asunto ya lo dice en su título: no se repite. Los que llevan a una pantalla propia (una
// solicitud, por ejemplo) sí traen texto que el título no dice.
const yaLoDice = (a, s) => a.tipo === 'inmediato' && a.asuntos === 1 && !s.enlace

const ContenidoAviso = ({ a, onIr }) => (
	<Box sx={{ display: 'grid', gap: 1.5 }}>
		{(a.secciones ?? []).map((s) => (
			<Box key={`${s.lugar}|${s.ruta}`}>
				<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{[s.lugar ?? 'Todo el sistema', a.hora && `revisado a las ${a.hora}`].filter(Boolean).join(' · ')}</Typography>
				<Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 0.5, p: 0, display: yaLoDice(a, s) ? 'none' : 'grid', gap: 0.75 }}>
					{s.filas.map((f, i) => (
						<Box component="li" key={`${f.clave}-${i}`} sx={{ fontSize: letra.apoyo, color: colores.tinta }}>
							{GRAVEDAD[f.gravedad] && (
								<>
									<Box component="span" aria-hidden sx={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', mr: 0.75, verticalAlign: 'middle', bgcolor: GRAVEDAD[f.gravedad].color }} />
									<Box component="span" sx={{ color: colores.texto2 }}>{GRAVEDAD[f.gravedad].texto} · </Box>
								</>
							)}{f.texto}
						</Box>
					))}
				</Box>
				{s.sin_revisar?.length > 0 && <Typography sx={{ mt: 0.75, fontSize: letra.nota, color: colores.texto2 }}>No se pudo revisar: {s.sin_revisar.join(', ')}.</Typography>}
				{onIr && <Link component={RouterLink} to={`${s.ruta}${s.ruta.includes('?') ? '&' : '?'}aviso=${a.id}`} onClick={onIr} underline="always" sx={{ display: 'inline-block', mt: 0.75, fontSize: letra.apoyo }}>{s.enlace ?? 'Abrir el Inicio'}{a.secciones.length > 1 && s.lugar ? ` de ${s.lugar}` : ''}</Link>}
			</Box>
		))}
		{a.planear > 0 && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Además, {a.planear === 1 ? '1 tema' : `${a.planear} temas`} para planear.</Typography>}
	</Box>
)
ContenidoAviso.propTypes = { a: PropTypes.object.isRequired, onIr: PropTypes.func }
export default ContenidoAviso

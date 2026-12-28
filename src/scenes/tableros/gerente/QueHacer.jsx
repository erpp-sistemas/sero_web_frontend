// S08-b "Qué hay que resolver" (antes "Qué hacer esta semana"; S22-f, D8: un solo nombre con Dirección y el Inicio): hasta 5 cosas, ordenadas por lo que cuesta no hacerlas, cada una con el botón que lleva a resolverla.
// Se arman en tareas.js.
import PropTypes from 'prop-types'
import { Box, Skeleton, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores, iconos, letra } from '../../../tema/nombres'
import { tnum } from './comun'
import { Accion, Seccion } from './piezas'

const QueHacer = ({ tareas, cargando, conError }) => (
	<Seccion id="que-hacer" data-ayuda="gerente-que-hacer" titulo="Qué hay que resolver" descripcion="Lo de esta semana, lo más urgente primero.">
		{cargando ? (
			<Box aria-busy="true" aria-label="Cargando qué hay que resolver" sx={{ display: 'grid', gap: 1 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={64} />)}</Box>
		) : (
			<>
				{tareas.length === 0 && !conError && (
					<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', color: colores.texto2 }}><CheckCircleOutlineIcon sx={{ fontSize: iconos.normal, color: colores.exito }} aria-hidden /> Nada urgente por ahora.</Box>
				)}
				<Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
					{tareas.map((t, i) => (
						<Box component="li" key={t.clave} sx={{ display: 'grid', gridTemplateColumns: { xs: '24px minmax(0, 1fr)', md: '24px minmax(0, 1fr) auto' }, columnGap: 1.5, rowGap: 0.5, alignItems: 'start', py: 1.25, '&:last-of-type': { pb: 0 }, borderTop: i ? `1px solid ${colores.linea}` : 'none' }}>
							<Typography aria-hidden sx={{ color: colores.texto3, ...tnum }}>{i + 1}</Typography>
							<Box sx={{ minWidth: 0 }}>
								<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>{t.titulo}</Typography>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{t.detalle}</Typography>
							</Box>
							<Box sx={{ gridColumn: { xs: 2, md: 3 }, display: 'flex', flexWrap: 'wrap', columnGap: 2, justifyContent: { md: 'flex-end' }, maxWidth: { md: 340 } }}>
								{t.acciones.map((a) => <Accion key={a.texto} onClick={a.hacer} sx={{ mx: 0 }}>{a.texto} ›</Accion>)}
							</Box>
						</Box>
					))}
				</Box>
				{conError && <Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.aviso, mt: 1 }}>Una parte del tablero no cargó: puede faltar algo en esta lista.</Typography>}
			</>
		)}
	</Seccion>
)
QueHacer.propTypes = { tareas: PropTypes.array.isRequired, cargando: PropTypes.bool, conError: PropTypes.bool }

export default QueHacer

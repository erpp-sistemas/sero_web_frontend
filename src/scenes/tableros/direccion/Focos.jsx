// S08-e "Qué hay que resolver" (antes "Focos rojos"; S22-f, D8: un solo nombre con el Tablero de Gerente y el Inicio), por plaza, en orden de urgencia y con su monto. Cada uno abre el Tablero de Gerente de esa plaza en la sección que lo explica.
// Los textos y las reglas vienen del servidor (config/focosDireccion.js).
import PropTypes from 'prop-types'
import { Box, ButtonBase, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { pesos, plural, tnum } from '../gerente/comun'
import { Seccion } from '../gerente/piezas'

const Foco = ({ f, plaza, onAbrir }) => (
	<Box component={onAbrir ? ButtonBase : 'div'} {...(onAbrir ? { onClick: onAbrir, 'aria-label': `${plaza}: ${f.titulo}${f.monto === null ? '' : `, ${pesos(f.monto)} ${f.monto_de}`}. Abrir su Tablero de Gerente` } : {})}
		sx={{ width: 'calc(100% + 16px)', display: 'grid', gridTemplateColumns: { xs: '20px minmax(0, 1fr)', sm: '20px minmax(0, 1fr) auto' }, columnGap: 1.5, rowGap: 0.25, alignItems: 'start', textAlign: 'left', py: 1.25, px: 1, mx: -1, borderRadius: esquinas.control, ...(onAbrir ? { '&:hover': { bgcolor: colores.banda }, '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } } : {}) }}>
		<ErrorOutlineIcon aria-hidden sx={{ fontSize: iconos.normal, color: colores.error }} />
		<Box sx={{ minWidth: 0 }}>
			<Typography component="span" sx={{ display: 'block', fontWeight: 500, color: colores.tinta }}>{f.titulo}{onAbrir && <Box component="span" aria-hidden sx={{ color: colores.accion }}> ›</Box>}</Typography>
			<Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{f.detalle}</Typography>
		</Box>
		{f.monto !== null && (
			<Box sx={{ gridColumn: { xs: 2, sm: 3 }, textAlign: { sm: 'right' }, ...tnum }}>
				<Typography component="span" sx={{ display: 'block', color: colores.tinta }}>{pesos(f.monto)}</Typography>
				<Typography component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{f.monto_de}</Typography>
			</Box>
		)}
	</Box>
)
Foco.propTypes = { f: PropTypes.object.isRequired, plaza: PropTypes.string.isRequired, onAbrir: PropTypes.func }

const Focos = ({ plazas, abrirGerente }) => (
	<Seccion id="focos" data-ayuda="direccion-focos" titulo="Qué hay que resolver" descripcion="Lo que hoy cuesta dinero en cada plaza, lo más urgente primero.">
		<Box sx={{ display: 'grid', gap: 3 }}>
			{plazas.map((p) => {
				const abrir = abrirGerente(p)
				return (
					<Box key={`${p.id_plaza}-${p.id_servicio}`}>
						<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, pb: 0.5, borderBottom: `1px solid ${colores.linea}` }}>
							{p.nombre} <Box component="span" sx={{ fontWeight: 400, fontSize: letra.apoyo, color: colores.texto2, ml: 1 }}>{p.focos.length ? plural(p.focos.length, 'asunto', 'asuntos') : 'nada por resolver'}</Box>
						</Typography>
						{p.focos.length ? p.focos.map((f) => <Foco key={f.clave} f={f} plaza={p.nombre} onAbrir={abrir ? () => abrir(f.seccion) : undefined} />)
							: <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', color: colores.texto2, py: 1.25 }}><CheckCircleOutlineIcon aria-hidden sx={{ fontSize: iconos.normal, color: colores.exito }} /> Nada urgente por ahora.</Box>}
					</Box>
				)
			})}
		</Box>
	</Seccion>
)
Focos.propTypes = { plazas: PropTypes.array.isRequired, abrirGerente: PropTypes.func.isRequired }

export default Focos

// S08-e ¿Conviene más gente? La cuenta completa a la vista y una conclusión en palabras (la escribe el servidor: cuentaDeGente).
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { colores, iconos, letra } from '../../../tema/nombres'
import { enDias } from '../../../hooks/useDiasPagos'
import { nombrePeriodo, numero, plural, tnum } from '../gerente/comun'
import { Seccion } from '../gerente/piezas'

const ICONO = { no: [CheckCircleOutlineIcon, colores.exito], al_dia: [CheckCircleOutlineIcon, colores.exito], justo: [WarningAmberIcon, colores.aviso], si: [GroupAddOutlinedIcon, colores.error], sin_visitas: [HelpOutlineIcon, colores.texto3] }

const Paso = ({ cuenta, resultado, que }) => (
	<Box component="li" sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, columnGap: 3, py: 1, borderTop: `1px solid ${colores.linea}`, ...tnum }}>
		<Typography component="span" sx={{ color: colores.texto2 }}>{cuenta}</Typography>
		<Typography component="span" sx={{ color: colores.tinta }}><Box component="span" sx={{ fontWeight: 500 }}>{resultado}</Box> {que}</Typography>
	</Box>
)
Paso.propTypes = { cuenta: PropTypes.node, resultado: PropTypes.node, que: PropTypes.node }

// La respuesta con 60, 90 y 120 días a la vez (las opciones las manda el servidor); la de los días elegidos, resaltada.
const PorDias = ({ opciones, dias }) => {
	const con = opciones.filter((o) => o.corta)
	return con.length ? (
		<Typography sx={{ fontSize: letra.destacado, color: colores.texto2, mt: 0.5, ...tnum }}>
			{con.map((o, i) => <Box component="span" key={o.dias} sx={o.dias === dias ? { color: colores.tinta, fontWeight: 500 } : undefined}>{i > 0 && <Box component="span" aria-hidden sx={{ color: colores.texto3, fontWeight: 400 }}>{' · '}</Box>}Con {enDias(o.dias)}: {o.corta}</Box>)}
		</Typography>
	) : null
}
PorDias.propTypes = { opciones: PropTypes.array.isRequired, dias: PropTypes.number.isRequired }

const MasGente = ({ d, plazas }) => (
	<Seccion id="mas-gente" data-ayuda="direccion-mas-gente" titulo="¿Conviene más gente?" descripcion={`Cuántos gestores hacen falta para que ninguna cuenta pase más de ${enDias(d.dias)} sin visita.${plazas.some((p) => p.gente.por_dias.some((o) => o.corta)) ? ` Arriba, la respuesta con cada opción de días; abajo, la cuenta con ${enDias(d.dias)}.` : ''}`}>
		<Box sx={{ display: 'grid', gap: 4 }}>
			{plazas.map((p) => {
				const g = p.gente
				const [Icono, color] = ICONO[g.conclusion]
				return (
					<Box key={`${p.id_plaza}-${p.id_servicio}`}>
						<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>{p.nombre}</Typography>
						<PorDias opciones={g.por_dias} dias={d.dias} />
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', my: 1 }}>
							<Icono aria-hidden sx={{ color, fontSize: iconos.mayor, flexShrink: 0 }} />
							<Typography sx={{ fontSize: letra.subtitulo, fontWeight: 400, color: colores.tinta, lineHeight: 1.35, ...tnum }}>{g.texto}</Typography>
						</Box>
						<Box component="ol" aria-label={`La cuenta de ${p.nombre}`} sx={{ m: 0, p: 0, listStyle: 'none' }}>
							{g.visitas_al_dia !== null && <Paso cuenta={`${numero(g.cuentas)} cuentas ÷ ${plural(g.dias_habiles, 'día hábil', 'días hábiles')} en ${enDias(d.dias)}`} resultado={numero(g.visitas_al_dia)} que="visitas al día" />}
							{g.por_gestor && <Paso cuenta={`${numero(g.visitas_al_dia)} visitas ÷ ${numero(g.por_gestor)} que hace un gestor al día`} resultado={numero(g.necesarios)} que={g.necesarios === 1 ? 'gestor trabajando todos los días hábiles' : 'gestores trabajando todos los días hábiles'} />}
							{g.salen !== undefined && <Paso cuenta={`Los que salieron ${d.periodo.meses === 1 ? 'en' : 'de'} ${nombrePeriodo(d.periodo)}`} resultado={numero(g.salen)} que={`en promedio por día hábil (${numero(g.distintos)} distintos en ${plural(g.dias_periodo, 'día hábil', 'días hábiles')})`} />}
						</Box>
					</Box>
				)
			})}
		</Box>
	</Seccion>
)
MasGente.propTypes = { d: PropTypes.object.isRequired, plazas: PropTypes.array.isRequired }

export default MasGente

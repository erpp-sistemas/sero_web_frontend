// S08-e ¿Conviene más gente? S22-f: primero la conclusión en una frase (la escribe el servidor: cuentaDeGente) y las otras opciones de días; la cuenta,
// en "¿Cómo se calcula?".
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { colores, iconos, letra } from '../../../tema/nombres'
import { enDias } from '../../../hooks/useDiasPagos'
import { nombrePeriodo, numero, plural, tnum } from '../gerente/comun'
import { Accion, Seccion } from '../gerente/piezas'

const ICONO = { no: [CheckCircleOutlineIcon, colores.exito], al_dia: [CheckCircleOutlineIcon, colores.exito], justo: [WarningAmberIcon, colores.aviso], si: [GroupAddOutlinedIcon, colores.error], sin_visitas: [HelpOutlineIcon, colores.texto3] }

// La respuesta con las demás opciones de días (las manda el servidor), en una frase: "Con 90 días, faltan unos 2; con 120 días, no falta gente."
const enOtrosDias = (opciones, dias) => {
	const t = opciones.filter((o) => o.corta && o.dias !== dias).map((o) => `con ${enDias(o.dias)}, ${o.corta}`).join('; ')
	return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : ''
}

// La cuenta, paso por paso.
const pasos = (g, d) => [
	g.visitas_al_dia !== null && `Para visitar las ${numero(g.cuentas)} cuentas en ${plural(g.dias_habiles, 'día hábil', 'días hábiles')}, que son los que caben en ${enDias(d.dias)}, hacen falta ${numero(g.visitas_al_dia)} visitas al día.`,
	g.por_gestor && `Un gestor hace en promedio ${numero(g.por_gestor)} visitas al día: ${g.necesarios === 1 ? 'hace falta 1 gestor' : `hacen falta ${numero(g.necesarios)} gestores`} trabajando todos los días hábiles.`,
	g.salen !== undefined && `${d.periodo.meses === 1 ? 'En' : 'De'} ${nombrePeriodo(d.periodo)} salieron en promedio ${numero(g.salen)} por día hábil (${plural(g.distintos, 'persona distinta', 'personas distintas')} en ${plural(g.dias_periodo, 'día hábil', 'días hábiles')}).`,
].filter(Boolean)

const Cuenta = ({ nombre, lista }) => {
	const [abierta, setAbierta] = useState(false)
	if (!lista.length) return null
	const Flecha = abierta ? KeyboardArrowDownIcon : KeyboardArrowRightIcon
	return (
		<>
			<Accion onClick={() => setAbierta(!abierta)} aria-expanded={abierta} aria-label={`¿Cómo se calcula lo de ${nombre}?`} sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mt: 0.5 }}>
				<Flecha aria-hidden sx={{ fontSize: iconos.normal }} />¿Cómo se calcula?</Accion>
			{abierta && (
				<Box component="ol" aria-label={`La cuenta de ${nombre}`} sx={{ m: 0, p: 0, listStyle: 'none' }}>
					{lista.map((t) => <Typography component="li" key={t} sx={{ py: 1, borderTop: `1px solid ${colores.linea}`, color: colores.tinta, ...tnum }}>{t}</Typography>)}
				</Box>
			)}
		</>
	)
}
Cuenta.propTypes = { nombre: PropTypes.string.isRequired, lista: PropTypes.arrayOf(PropTypes.string).isRequired }

const MasGente = ({ d, plazas }) => (
	<Seccion id="mas-gente" data-ayuda="direccion-mas-gente" titulo="¿Conviene más gente?" descripcion={`Cuántos gestores hacen falta para que ninguna cuenta pase más de ${enDias(d.dias)} sin visita.`}>
		<Box sx={{ display: 'grid', gap: 4 }}>
			{plazas.map((p) => {
				const g = p.gente
				const [Icono, color] = ICONO[g.conclusion]
				const otros = enOtrosDias(g.por_dias, d.dias)
				return (
					<Box key={`${p.id_plaza}-${p.id_servicio}`}>
						<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>{p.nombre}</Typography>
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mt: 1 }}>
							<Icono aria-hidden sx={{ color, fontSize: iconos.mayor, flexShrink: 0 }} />
							<Typography sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta, lineHeight: 1.35, ...tnum }}>{g.texto}</Typography>
						</Box>
						{otros && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5, ...tnum }}>{otros}</Typography>}
						<Cuenta nombre={p.nombre} lista={pasos(g, d)} />
					</Box>
				)
			})}
		</Box>
	</Seccion>
)
MasGente.propTypes = { d: PropTypes.object.isRequired, plazas: PropTypes.array.isRequired }

export default MasGente

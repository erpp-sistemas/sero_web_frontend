// S22-g: la columna "Incidencias" de Asistencia (beta), en frases. Lo que cae en días en que era obligatorio checar va en ámbar;
// lo demás se dice igual, en gris (no se le reclama a nadie una regla que no existía).
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { numero } from './utilidades'

const FALTAS = [
	['sin_registro', 'día sin registro', 'días sin registro'],
	['sin_salida', 'día sin entrada o salida', 'días sin entrada o salida'],
	['revisar', 'día con horas que no cuadran', 'días con horas que no cuadran'],
]
const frase = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`

const renglones = (p, enParte) => {
	const lista = []
	if (!p.exento_todo) {
		for (const [clave, uno, varios] of FALTAS) {
			const total = p[clave]
			if (!total) continue
			const atender = p.por_atender[clave]
			if (atender) lista.push({ clave, texto: frase(atender, uno, varios), color: colores.aviso })
			const resto = total - atender
			if (!resto) continue
			const texto = atender ? `y ${numero(resto)} más que no ${resto === 1 ? 'cuenta' : 'cuentan'}` : `${frase(resto, uno, varios)}${enParte ? ` que no ${resto === 1 ? 'cuenta' : 'cuentan'}` : ''}`
			lista.push({ clave: `${clave}-resto`, texto, color: colores.texto2 })
		}
	}
	if (p.corregidos) lista.push({ clave: 'corregidos', texto: frase(p.corregidos, 'día corregido', 'días corregidos'), color: colores.texto2 })
	if (p.por_aprobar) lista.push({ clave: 'por_aprobar', texto: frase(p.por_aprobar, 'corrección por aprobar', 'correcciones por aprobar'), color: colores.tinta })
	return lista
}

const IncidenciasPersona = ({ persona, enParte }) => {
	const lista = renglones(persona, enParte)
	if (!lista.length) return <Box component="span" sx={{ color: colores.texto2 }}>{persona.exento_todo ? 'No se revisan' : 'Ninguna'}</Box>
	return lista.map((r) => <Box key={r.clave} sx={{ color: r.color, fontSize: letra.apoyo }}>{r.texto}</Box>)
}
IncidenciasPersona.propTypes = { persona: PropTypes.object.isRequired, enParte: PropTypes.bool }

export default IncidenciasPersona

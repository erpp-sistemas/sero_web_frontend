// S22-d: las tres cifras de "Hoy en campo", cada una en una frase (DESIGN.md › Claridad para cualquier persona).
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import { colores } from '../../../tema/nombres'
import { Cifra } from '../../../components/piezas'
import { comparacionEnFrase } from './hoy'
import { numero } from './utilidades'

// En el Inicio (S19), bajo las visitas del día.
export const Variacion = ({ pct, normal, esDia }) => {
	if (pct === null || pct === undefined) return null
	const comparado = `lo normal ${esDia ? 'en un día' : 'a esta hora'} (${numero(Math.round(normal))})`
	if (pct === 0) return <>Igual que {comparado}</>
	return (
		<>
			<Box component="span" sx={{ color: pct > 0 ? colores.exito : colores.error, fontWeight: 500 }}>
				{Math.abs(pct)}% {pct > 0 ? 'más' : 'menos'}
			</Box> que {comparado}
		</>
	)
}
Variacion.propTypes = { pct: PropTypes.number, normal: PropTypes.number, esDia: PropTypes.bool }

const plural = (n, uno, varios) => (n === 1 ? uno : varios)

const Indicadores = ({ indicadores: i, modo }) => {
	const alCierre = modo !== 'en_curso'
	const normal = alCierre ? i.promedio_dia : i.promedio_a_esta_hora
	const esperanFotos = i.por_sincronizar ? `; ${numero(i.por_sincronizar)} ${plural(i.por_sincronizar, 'espera', 'esperan')} sus fotos` : ''
	const otros = i.con_visitas_sin_asignar
	const dias = i.dias_promedio === 1 ? 'lo del último día en que salió el equipo' : `el promedio de los últimos ${i.dias_promedio} días en que salió el equipo`
	return (
		<Box component="section" aria-label="Cifras del día" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2, mb: 2 }}>
			<Cifra
				valor={<>{numero(i.con_visitas)}<Box component="span" sx={{ color: colores.texto3 }}> de {numero(i.asignados)}</Box></>}
				etiqueta={`gestores ${alCierre ? '' : 'ya '}${i.con_visitas === 1 ? 'hizo' : 'hicieron'} visitas`}
				detalle={otros > 0 ? `Además, ${numero(otros)} que no ${plural(otros, 'está asignado', 'están asignados')} a este proceso.` : null}
			/>
			<Cifra
				valor={numero(i.visitas)}
				etiqueta={`${plural(i.visitas, 'visita', 'visitas')}${modo === 'resumen_anterior' ? ' ese día' : ' hoy'}${comparacionEnFrase({ visitas: i.visitas, normal, alCierre })}`}
				detalle={normal === null || normal === undefined ? 'Todavía no hay días anteriores para comparar.' : `Lo normal ${alCierre ? 'en un día' : 'a esta hora'} son ${numero(Math.round(normal))}: ${dias}.`}
				extra={i.visitas > 0 ? `En ${numero(i.localizados)} encontró el predio y en ${numero(i.no_localizados)} no.${i.ubicaciones_corregidas ? ` ${numero(i.ubicaciones_corregidas)} con la ubicación corregida.` : ''}` : null}
			/>
			<Cifra
				valor={numero(i.incompletas)}
				etiqueta={`${plural(i.incompletas, 'visita incompleta', 'visitas incompletas')}${esperanFotos}`}
				detalle={`${numero(i.completas)} ${plural(i.completas, 'está completa', 'están completas')}: con foto de evidencia y ubicación y, si se encontró el predio, foto de fachada.`}
			/>
		</Box>
	)
}

Indicadores.propTypes = {
	indicadores: PropTypes.object.isRequired,
	modo: PropTypes.string.isRequired,
}

export default Indicadores

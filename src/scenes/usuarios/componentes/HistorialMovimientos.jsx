// S07-f: historial de altas, bajas y reingresos de una persona, lo más nuevo primero. Lo que se corrigió no se borra:
// queda debajo como "Antes decía". Lo anterior al historial sale de las fechas de la cuenta, sin autor.
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import { fechaCorta, focoVisible } from './utilidades'

const TEXTO = { alta: 'Alta', baja: 'Baja', reingreso: 'Reingreso' }
const dia = (m) => (m.fecha ? fechaCorta(m.fecha) : `Fecha desconocida${m.motivo_sin_fecha ? ` (${m.motivo_sin_fecha})` : ''}`) // S19
const ORIGEN = { grupo: 'en grupo', captura: 'capturada a mano', correccion: 'corrección' }
const cuando = (t) => `${fechaCorta(t)} a las ${t.slice(11, 16)}`
const autor = (m) => `${m.hecho_por || 'Sin nombre'}, el ${cuando(m.hecho_en)}${ORIGEN[m.origen] ? ` (${ORIGEN[m.origen]})` : ''}`

// Un renglón por movimiento vigente, con sus versiones anteriores; más lo que la cuenta ya traía.
const armar = ({ movimientos = [], activo, fecha_baja: fechaBaja, fecha_ingreso: fechaIngreso }) => {
	const porId = new Map(movimientos.map((m) => [m.id_movimiento, m]))
	const cadena = (m) => (m.id_corrige && porId.has(m.id_corrige) ? [porId.get(m.id_corrige), ...cadena(porId.get(m.id_corrige))] : [])
	const vigentes = movimientos
		.filter((m) => !m.reemplazado)
		.map((m) => ({ ...m, antes: cadena(m), lugar: cadena(m).at(-1)?.id_movimiento ?? m.id_movimiento }))
		.sort((a, b) => a.lugar - b.lugar)
	const lista = []
	if (fechaIngreso && !vigentes.some((m) => m.tipo === 'alta')) lista.push({ clave: 'ingreso', titulo: 'Ingreso', fecha: fechaIngreso, sinAutor: true })
	let abierta = false
	for (const m of vigentes) {
		if (m.tipo === 'reingreso' && !abierta && m.fecha_baja_anterior) lista.push({ clave: `previa-${m.id_movimiento}`, titulo: 'Baja', fecha: m.fecha_baja_anterior, sinAutor: true })
		abierta = m.tipo === 'baja'
		lista.push({ clave: m.id_movimiento, titulo: TEXTO[m.tipo], fecha: m.fecha, movimiento: m })
	}
	if (!activo && fechaBaja && !abierta) lista.push({ clave: 'vigente', titulo: 'Baja', fecha: fechaBaja, sinAutor: true })
	return lista.reverse()
}

const HistorialMovimientos = ({ persona, puedeCorregir, onCorregir }) => {
	const lista = armar(persona)
	return (
		<Box component="section" aria-labelledby="historial-titulo" sx={{ ...estiloTarjeta, p: RELLENO, mt: 2 }}>
			<Typography id="historial-titulo" component="h2" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>Altas y bajas</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>La baja es el último día en la empresa; el reingreso, el primer día de regreso.</Typography>
			{!lista.length && <Typography sx={{ fontSize: letra.cuerpo, color: colores.texto3 }}>Todavía no hay nada anotado.</Typography>}
			<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{lista.map((r) => (
					<Box component="li" key={r.clave} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontFeatureSettings: '"tnum"' }}>
								<Box component="span" sx={{ fontWeight: 500 }}>{r.titulo}:</Box> {dia(r.movimiento ?? r)}
							</Typography>
							<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{r.sinAutor ? 'Ya estaba en la cuenta: no se sabe quién la anotó.' : autor(r.movimiento)}</Typography>
							{r.movimiento?.comentario && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.25, overflowWrap: 'anywhere' }}>{r.movimiento.comentario}</Typography>}
							{r.movimiento?.antes.map((a) => (
								<Typography key={a.id_movimiento} sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.25 }}>Antes decía {dia(a)} ({autor(a)})</Typography>
							))}
						</Box>
						{puedeCorregir && r.movimiento?.corregible && (
							<Button size="small" onClick={() => onCorregir(r.movimiento)} sx={{ flexShrink: 0, ...focoVisible }} aria-label={`Corregir la fecha: ${r.titulo}, ${dia(r.movimiento)}`}>
								{r.movimiento.fecha ? 'Corregir fecha' : 'Capturar fecha'}
							</Button>
						)}
					</Box>
				))}
			</Box>
		</Box>
	)
}

HistorialMovimientos.propTypes = {
	persona: PropTypes.shape({ movimientos: PropTypes.array, activo: PropTypes.bool, fecha_baja: PropTypes.string, fecha_ingreso: PropTypes.string }).isRequired,
	puedeCorregir: PropTypes.bool,
	onCorregir: PropTypes.func.isRequired,
}

export default HistorialMovimientos

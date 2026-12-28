// S05-H5.13-c: historial de cambios de una visita (fotos de esa cuenta ese día y su ubicación), lo más reciente primero.
// Cada cambio dice qué cambió, motivo, quién y cuándo; los vigentes que se pueden deshacer tienen "Deshacer".
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { cuandoTexto } from './utilidades'

const ORIGEN = { carga: 'Carga masiva', deshacer: 'Deshacer', copia: 'Fachada de otra visita' } // copia: S06-e

const HistorialCambios = ({ cambios, onDeshacer, abiertoInicial = false }) => {
	const [abierto, setAbierto] = useState(abiertoInicial)
	if (!cambios?.length) return null
	const parar = (fn) => (e) => { e.stopPropagation(); fn() }
	return (
		<Box sx={{ mt: 0.75 }}>
			<Button size="small" sx={{ height: 26, fontSize: letra.nota, color: colores.marino, px: 1 }} onClick={parar(() => setAbierto((x) => !x))} aria-expanded={abierto}>
				{abierto ? 'Ocultar cambios' : `Cambios (${cambios.length})`}
			</Button>
			{abierto && (
				<Box component="ul" sx={{ listStyle: 'none', m: 0, mt: 0.5, p: 0, borderLeft: `2px solid ${colores.linea}`, pl: 1.5 }}>
					{cambios.map((c) => (
						<Box component="li" key={`${c.tipo}-${c.id}`} sx={{ py: 0.5, display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
							<Typography sx={{ fontSize: letra.apoyo, color: c.deshecho ? colores.texto3 : colores.tinta, textDecoration: c.deshecho ? 'line-through' : 'none' }}>{c.que}</Typography>
							{ORIGEN[c.origen] && <ChipEstado tipo="info">{ORIGEN[c.origen]}{c.id_lote ? ` en la carga ${c.id_lote}` : ''}</ChipEstado>}
							{c.deshecho && <ChipEstado tipo="neutro">Deshecho</ChipEstado>}
							{c.sin_efecto && !c.deshecho && <ChipEstado tipo="neutro">Ya no aplica: la foto se quitó</ChipEstado>}
							{c.estado === 'pendiente' && <ChipEstado tipo="advertencia">No se aplicó</ChipEstado>}
							<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>
								{c.motivo ?? 'Sin motivo'}{c.comentario ? `: “${c.comentario}”` : ''}. Lo hizo {c.hecho_por ?? 'alguien'} el {cuandoTexto(c.cuando)}.
								{c.deshecho && c.deshecho_por ? ` Lo deshizo ${c.deshecho_por} el ${cuandoTexto(c.deshecho_en)}.` : ''}
							</Typography>
							{c.puede_deshacer && !c.sin_efecto && (
								<Button size="small" sx={{ height: 32, fontSize: letra.apoyo }} onClick={parar(() => onDeshacer(c))}>Deshacer</Button>
							)}
						</Box>
					))}
				</Box>
			)}
		</Box>
	)
}

HistorialCambios.propTypes = { cambios: PropTypes.array, onDeshacer: PropTypes.func.isRequired, abiertoInicial: PropTypes.bool }

export default HistorialCambios

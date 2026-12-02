// S05-H5.2: línea de tiempo de las visitas del día: hora, cuenta, estatus, ¿completa? (y qué falta), distancia aproximada
// desde la visita anterior, huecos de más de 45 min, señales de calidad y fotos. Las señales son para revisar: no
// cambian si una visita cuenta para pagos válidos.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material'
import ScheduleIcon from '@mui/icons-material/Schedule'
import { colores } from '../../../tema/seroTheme'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { distanciaTexto, duracion, etiquetaFoto, hora, tiempoCorto } from './utilidades'

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 12 }

const ChipResultado = ({ visita }) => {
	if (visita.estado === 'completa') return <ChipEstado tipo="exito">Completa</ChipEstado>
	if (visita.estado === 'pendiente') return <ChipEstado tipo="neutro">Foto pendiente</ChipEstado>
	return <ChipEstado tipo="advertencia">Incompleta</ChipEstado>
}
ChipResultado.propTypes = { visita: PropTypes.object.isRequired }

const Hueco = ({ minutos }) => (
	<Box role="separator" sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1, px: 1.5, my: 0.5, bgcolor: '#FFF4DE', borderRadius: '4px' }}>
		<ScheduleIcon sx={{ fontSize: 16, color: '#9A5B00' }} aria-hidden />
		<Typography sx={{ fontSize: 13, color: '#9A5B00' }}>Hueco de {duracion(minutos)} sin visitas</Typography>
	</Box>
)
Hueco.propTypes = { minutos: PropTypes.number.isRequired }

const LineaTiempo = ({ visitas, reglas, seleccionada, onElegir, onVerFoto }) => {
	const filas = useRef(new Map())

	// Al elegir un punto en el mapa, la fila se muestra.
	useEffect(() => {
		filas.current.get(seleccionada)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
	}, [seleccionada])

	if (visitas.length === 0) {
		return <Typography sx={{ color: colores.texto2, py: 3 }}>No hay visitas en este filtro.</Typography>
	}

	return (
		<Box component="ol" aria-label="Visitas en orden" sx={{ listStyle: 'none', m: 0, p: 0 }}>
			{visitas.map((v) => {
				const activa = v.numero === seleccionada
				const revisar = []
				if (v.lejos_domicilio) revisar.push(`lejos del domicilio: a ${distanciaTexto(v.metros_domicilio).replace('≈ ', '')} de la dirección de la cuenta`)
				if (v.rapida) revisar.push(`muy seguida y lejos de la anterior: ${tiempoCorto(v.segundos_desde_anterior)} después y a ${distanciaTexto(v.metros_desde_anterior).replace('≈ ', '')}`)
				return (
					<Box key={v.id} component="li" sx={{ p: 0 }}>
						{v.hueco_previo_minutos !== null && <Hueco minutos={v.hueco_previo_minutos} />}
						<Box
							ref={(n) => (n ? filas.current.set(v.numero, n) : filas.current.delete(v.numero))}
							onClick={() => onElegir(v.numero)}
							sx={{
								display: 'grid',
								gridTemplateColumns: '32px 48px minmax(0, 1fr)',
								gap: 1.5,
								py: 1.25,
								px: 1,
								borderTop: `1px solid ${colores.linea}`,
								cursor: 'pointer',
								bgcolor: activa ? colores.seleccion : 'transparent',
								boxShadow: activa ? `inset 2px 0 0 ${colores.verde}` : 'none',
								'&:hover': { bgcolor: activa ? colores.seleccion : colores.banda },
							}}
						>
							<Box aria-hidden sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: v.estado === 'completa' ? '#1E7A47' : v.estado === 'incompleta' ? '#9A5B00' : '#58687F', color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', mt: '1px' }}>
								{v.numero}
							</Box>
							<Typography sx={{ ...mono, color: colores.texto2, pt: '3px' }}>{hora(v.hora)}</Typography>
							<Box sx={{ minWidth: 0 }}>
								<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
									<Typography sx={{ ...mono, color: colores.tinta }}>{v.cuenta}</Typography>
									<ChipResultado visita={v} />
									{v.metros_desde_anterior !== null && (
										<Typography sx={{ fontSize: 12, color: colores.texto3 }}>
											{distanciaTexto(v.metros_desde_anterior)} · {tiempoCorto(v.segundos_desde_anterior)} después
										</Typography>
									)}
								</Box>
								<Typography sx={{ fontSize: 13, color: colores.texto2, mt: 0.25 }}>
									{v.estatus_predio ?? 'Sin estatus'}{v.tarea ? ` · ${v.tarea}` : ''}
								</Typography>
								{v.faltan.length > 0 && (
									<Typography sx={{ fontSize: 13, color: '#9A5B00', mt: 0.25 }}>{v.faltan.join(' · ')}</Typography>
								)}
								{revisar.map((s) => (
									<Typography key={s} sx={{ fontSize: 13, color: '#B42318', mt: 0.25 }}>
										Para revisar: {s}
									</Typography>
								))}
								{v.fotos.length > 0 && (
									<Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
										{v.fotos.map((f, i) => (
											<Tooltip key={f.id} title={`${etiquetaFoto(f.tipo)} · ${hora(f.hora)}`}>
												<ButtonBase
													onClick={(e) => { e.stopPropagation(); onVerFoto(v, i) }}
													aria-label={`Ver ${etiquetaFoto(f.tipo).toLowerCase()} de la cuenta ${v.cuenta}`}
													sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', width: 72, borderRadius: '4px', overflow: 'hidden', border: `1px solid ${colores.linea}`, bgcolor: colores.blanco }}
												>
													<Box component="img" src={f.url} alt="" loading="lazy" sx={{ width: '100%', height: 54, objectFit: 'cover', bgcolor: colores.banda }} />
													<Box component="span" sx={{ fontSize: 11, lineHeight: 1.6, color: colores.tinta, textAlign: 'center', borderTop: `1px solid ${colores.linea}` }}>
														{etiquetaFoto(f.tipo)}
													</Box>
												</ButtonBase>
											</Tooltip>
										))}
									</Box>
								)}
								{v.domicilio && (
									<Typography sx={{ fontSize: 12, color: colores.texto3, mt: 0.5 }}>
										Domicilio: {v.domicilio}{v.metros_domicilio !== null && !v.lejos_domicilio ? ` (${distanciaTexto(v.metros_domicilio)})` : ''}
									</Typography>
								)}
							</Box>
						</Box>
					</Box>
				)
			})}
			<Typography component="li" sx={{ fontSize: 12, color: colores.texto3, pt: 1.5, borderTop: `1px solid ${colores.linea}` }}>
				Distancias en línea recta entre las ubicaciones guardadas. "Para revisar": más de {reglas.lejos_metros} m del domicilio, o menos de {reglas.rapida_segundos / 60} min y más de {reglas.rapida_metros} m desde la anterior, o más de {reglas.hueco_minutos} min sin visitas antes. No cambian los pagos válidos.
			</Typography>
		</Box>
	)
}

LineaTiempo.propTypes = {
	visitas: PropTypes.array.isRequired,
	reglas: PropTypes.object.isRequired,
	seleccionada: PropTypes.number,
	onElegir: PropTypes.func.isRequired,
	onVerFoto: PropTypes.func.isRequired,
}

export default LineaTiempo

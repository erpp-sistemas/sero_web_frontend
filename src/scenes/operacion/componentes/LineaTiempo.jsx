// S05-H5.2: línea de tiempo de las visitas del día: hora, cuenta, estatus, ¿completa? (y qué falta), distancia aproximada
// desde la visita anterior, huecos de más de 45 min, señales de calidad y fotos. Las señales son para revisar: no
// cambian si una visita cuenta para pagos válidos. S05-H5.3: fotos con su origen (FotosVisita). S05-H5.13: historial de cambios con "Deshacer".
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Typography } from '@mui/material'
import ScheduleIcon from '@mui/icons-material/Schedule'
import { colores, esquinas, fuentes, iconos, letra } from '../../../tema/nombres'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import FotosVisita from './FotosVisita'
import HistorialCambios from './HistorialCambios'
import { hora, textoCorreccion } from './utilidades'
import { cuanto } from './hoy'
import { distanciaEnPalabras, tiempoEnFrase } from './desempeno'
import EnlaceFicha from '../../../components/cuenta/EnlaceFicha'

const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

const ChipResultado = ({ visita }) => {
	if (visita.estado === 'completa') return <ChipEstado tipo="exito">{visita.completa_web ? 'Completa (con foto agregada en la web)' : 'Completa'}</ChipEstado>
	if (visita.estado === 'por_sincronizar') return <ChipEstado tipo="neutro">Espera sus fotos</ChipEstado>
	return <ChipEstado tipo="advertencia">Incompleta</ChipEstado>
}
ChipResultado.propTypes = { visita: PropTypes.object.isRequired }

// S05-H5.9: ubicación de la visita: corregida (vigente) con su original y acciones. S05-H5.13: sin aprobación; el
// historial y "Deshacer" están en HistorialCambios.
const UbicacionVisita = ({ visita: v, puede, onPedir }) => {
	const vigente = v.correccion_vigente
	const parar = (fn) => (e) => { e.stopPropagation(); fn() }
	const coord = (p) => (p ? `${p.latitud.toFixed(6)}, ${p.longitud.toFixed(6)}` : 'sin ubicación')
	if (!v.ubicacion_corregida && !puede?.corregir) return null
	return (
		<Box sx={{ mt: 0.75, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
			{v.ubicacion_corregida && (
				<Box>
					<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
						<ChipEstado tipo="info">Ubicación corregida</ChipEstado>
						{vigente && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{textoCorreccion(vigente, '. ')}{vigente.hecho_por ? `. Lo hizo ${vigente.hecho_por}` : ''}</Typography>}
					</Box>
					{/* D5: solo con Auditoría de evidencia */}
					{v.ubicacion_original && (
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.25 }}>
							Original del teléfono: <Box component="span" sx={mono}>{coord(v.ubicacion_original)}</Box>
							{v.metros_original_domicilio !== null && v.metros_original_domicilio !== undefined ? ` (a ${distanciaEnPalabras(v.metros_original_domicilio)} del domicilio)` : ''}. En el mapa: círculo gris unido a la visita.
						</Typography>
					)}
				</Box>
			)}
			{puede?.corregir && (
				<Box sx={{ display: 'flex', gap: 1 }}>
					<Button size="small" sx={{ height: 28, fontSize: letra.nota, color: colores.marino, px: 1, ml: -1 }} onClick={parar(() => onPedir(v, 'corregir'))}>
						{v.sin_ubicacion ? 'Agregar ubicación de la visita' : 'Corregir ubicación de la visita'}
					</Button>
					{v.ubicacion_corregida && (
						<Button size="small" sx={{ height: 28, fontSize: letra.nota, color: colores.marino, px: 1 }} onClick={parar(() => onPedir(v, 'restaurar'))}>Volver a la original</Button>
					)}
				</Box>
			)}
		</Box>
	)
}
UbicacionVisita.propTypes = { visita: PropTypes.object.isRequired, puede: PropTypes.object, onPedir: PropTypes.func }

const Hueco = ({ minutos }) => (
	<Box role="separator" sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1, px: 1.5, my: 0.5, bgcolor: colores.avisoFondo, borderRadius: esquinas.control }}>
		<ScheduleIcon sx={{ fontSize: iconos.chico, color: colores.aviso }} aria-hidden />
		<Typography sx={{ fontSize: letra.apoyo, color: colores.aviso }}>Sin visitas durante {cuanto(minutos)}</Typography>
	</Box>
)
Hueco.propTypes = { minutos: PropTypes.number.isRequired }

// Revisión UX 2026-12 (#5): señal neutral cuando la posición del predio no es confiable (en lugar de "lejos").
const TEXTO_POSICION = {
	aproximada: (n) => `Posición del predio aproximada: ${n} cuentas comparten el mismo punto`,
	sin_posicion: () => 'El predio no tiene posición en el padrón',
	fuera_del_area: () => 'Posición del predio fuera del área de la plaza',
}
const PosicionNoConfiable = ({ visita, puede, onCorregir }) => {
	const texto = TEXTO_POSICION[visita.posicion_predio]
	if (!texto) return null
	return (
		<Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.5 }}>
			{texto(visita.cuentas_en_el_punto)}
			{puede && visita.cuenta && (
				<>
					{'. '}
					<Button size="small" onClick={(e) => { e.stopPropagation(); onCorregir(visita.cuenta) }} sx={{ fontSize: letra.nota, height: 26, px: 0.75 }} aria-label={`Corregir la posición del predio de la cuenta ${visita.cuenta}`}>
						Corregir posición
					</Button>
				</>
			)}
		</Typography>
	)
}
PosicionNoConfiable.propTypes = { visita: PropTypes.object.isRequired, puede: PropTypes.bool, onCorregir: PropTypes.func.isRequired }

const LineaTiempo = ({ visitas, reglas, seleccionada, onElegir, onVerFoto, puedeFotos, onAjustar, puedeUbicacion, onUbicacion, onDeshacer, puedeCorregirPosicion = false, onCorregirPosicion, onMoverFoto, onVerCuenta }) => {
	const filas = useRef(new Map())

	// Al elegir un punto en el mapa, la fila se muestra.
	useEffect(() => {
		filas.current.get(seleccionada)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
	}, [seleccionada])

	if (visitas.length === 0) {
		return <Typography sx={{ color: colores.texto2, py: 3 }}>No hay visitas en este filtro.</Typography>
	}

	return (
		<Box component="ol" aria-label="Visitas en orden" sx={{ listStyle: 'none', mx: { xs: -1, md: -1.25 }, my: 0, p: 0 }}>
			{visitas.map((v) => {
				const activa = v.numero === seleccionada
				const revisar = []
				if (v.lejos_domicilio) revisar.push(`la visita quedó a ${distanciaEnPalabras(v.metros_domicilio)} de la posición del predio`)
				if (v.rapida) revisar.push(`muy rápido y lejos de la anterior: ${tiempoEnFrase(v.segundos_desde_anterior)} después y a ${distanciaEnPalabras(v.metros_desde_anterior)}`)
				return (
					<Box key={v.id} component="li" sx={{ p: 0 }}>
						{v.hueco_previo_minutos !== null && <Hueco minutos={v.hueco_previo_minutos} />}
						<Box
							ref={(n) => (n ? filas.current.set(v.numero, n) : filas.current.delete(v.numero))}
							onClick={() => onElegir(v.numero)}
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '24px 40px minmax(0, 1fr)', sm: '28px 44px minmax(0, 1fr)' },
								gap: { xs: 1, sm: 1.5 },
								py: 1.25,
								px: { xs: 1, md: 1.25 },
								borderTop: `1px solid ${colores.linea}`,
								cursor: 'pointer',
								bgcolor: activa ? colores.seleccion : 'transparent',
								boxShadow: activa ? `inset 2px 0 0 ${colores.accion}` : 'none',
								'&:hover': { bgcolor: activa ? colores.seleccion : colores.banda },
							}}
						>
							<Box aria-hidden sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: v.estado === 'completa' ? colores.exito : v.estado === 'incompleta' ? colores.aviso : colores.puntoEspera, color: colores.sobrePunto, fontSize: letra.chica, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', mt: '1px' }}>
								{v.numero}
							</Box>
							<Typography sx={{ ...mono, color: colores.texto2, pt: '3px' }}>{hora(v.hora)}</Typography>
							<Box sx={{ minWidth: 0 }}>
								<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
									<Typography sx={{ ...mono, color: colores.tinta }}>{v.cuenta}</Typography>
									<ChipResultado visita={v} />
									<EnlaceFicha cuenta={v.cuenta} />
									{onVerCuenta && (
										<Button size="small" onClick={(e) => { e.stopPropagation(); onVerCuenta(v.cuenta) }} sx={{ height: 26, fontSize: letra.nota, px: 0.75 }} aria-label={`Ver las fotos de la cuenta ${v.cuenta}`}>Fotos de la cuenta</Button>
									)}
									{v.metros_desde_anterior !== null && (
										<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>
											{tiempoEnFrase(v.segundos_desde_anterior)} después de la anterior, a {distanciaEnPalabras(v.metros_desde_anterior)}
										</Typography>
									)}
								</Box>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.25 }}>
									{v.estatus_predio ?? 'Sin estatus'}{v.tarea ? `. Tarea: ${v.tarea}` : ''}
								</Typography>
								{v.hora_guardada && (
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.25 }}>Se guardó a las {hora(v.hora_guardada)}, pero su foto es de las {hora(v.hora)}: se usa la de la foto.</Typography>
								)}
								{v.faltan.length > 0 && (
									<Typography sx={{ fontSize: letra.apoyo, color: colores.aviso, mt: 0.25 }}>{v.faltan.join('. ')}.</Typography>
								)}
								{revisar.map((s) => (
									<Typography key={s} sx={{ fontSize: letra.apoyo, color: colores.aviso, mt: 0.25 }}>
										Para revisar: {s}
									</Typography>
								))}
								{v.comparten_fotos > 0 && (
									<Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.5 }}>
										Esta cuenta tiene {v.comparten_fotos} visitas este día: comparten las mismas fotos.
									</Typography>
								)}
								<FotosVisita visita={v} puede={puedeFotos} onVerFoto={onVerFoto} onAjustar={onAjustar} onMover={onMoverFoto} onDeshacer={(c) => onDeshacer({ cambio: c, cuenta: v.cuenta })} />
								{v.domicilio && (
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>
										Domicilio: {v.domicilio}{v.metros_domicilio !== null && !v.lejos_domicilio && (v.posicion_predio ?? 'con_posicion') === 'con_posicion' ? ` (la visita quedó a ${distanciaEnPalabras(v.metros_domicilio)})` : ''}
									</Typography>
								)}
								<PosicionNoConfiable visita={v} puede={puedeCorregirPosicion} onCorregir={onCorregirPosicion} />
								<UbicacionVisita visita={v} puede={puedeUbicacion} onPedir={onUbicacion} />
								<HistorialCambios cambios={v.cambios} onDeshacer={(c) => onDeshacer({ cambio: c, cuenta: v.cuenta })} />
							</Box>
						</Box>
					</Box>
				)
			})}
			<Typography component="li" sx={{ fontSize: letra.nota, color: colores.texto3, px: { xs: 1, md: 1.25 }, pt: 1.5, borderTop: `1px solid ${colores.linea}` }}>
				Distancias en línea recta entre las ubicaciones guardadas (la corregida, si la hay). “Para revisar”: más de {reglas.lejos_metros} metros de la posición del predio (solo si es confiable), o menos de {reglas.rapida_segundos / 60} minutos y más de {reglas.rapida_metros} metros desde la anterior, o más de {reglas.hueco_minutos} minutos sin visitas antes. No cambian los pagos válidos.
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
	puedeFotos: PropTypes.object,
	onAjustar: PropTypes.func.isRequired,
	puedeUbicacion: PropTypes.object,
	puedeCorregirPosicion: PropTypes.bool,
	onCorregirPosicion: PropTypes.func,
	onVerCuenta: PropTypes.func,
	onMoverFoto: PropTypes.func,
	onUbicacion: PropTypes.func,
	onDeshacer: PropTypes.func.isRequired,
}

export default LineaTiempo

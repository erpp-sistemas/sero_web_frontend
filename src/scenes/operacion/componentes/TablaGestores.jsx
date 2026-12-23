// S05-H5.1: tabla compacta de gestores (DESIGN.md › densidad compacta: fila 32 px, 13 px). Viene ordenada del backend
// (lo que requiere atención primero). Filtros por estado con conteo; 10 filas y "Ver todos".
import PropTypes from 'prop-types'
import { Box, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material'
import BatteryAlertIcon from '@mui/icons-material/BatteryAlert'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { ESTADOS_GESTOR, FILTROS, ORDENES, duracion, haceMinutos, hora, numero, ordenarGestores, textoEstado, tiempoCorto } from './utilidades'

const FILAS_INICIALES = 10

const Pill = ({ activo, texto, conteo, onClick }) => (
	<ButtonBase
		onClick={onClick}
		aria-pressed={activo}
		sx={{
			height: 28,
			px: 1.25,
			gap: 0.75,
			borderRadius: esquinas.pildora,
			fontSize: letra.apoyo,
			border: `1px solid ${activo ? colores.marino : colores.borde}`,
			bgcolor: activo ? colores.seleccion : colores.tarjeta,
			color: activo ? colores.tinta : colores.texto2,
			'&:hover': { bgcolor: activo ? colores.seleccion : colores.banda },
		}}
	>
		{texto}
		<Box component="span" sx={{ color: colores.texto3, fontFeatureSettings: '"tnum"' }}>{conteo}</Box>
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, texto: PropTypes.string, conteo: PropTypes.number, onClick: PropTypes.func }

const celdaNumero = { textAlign: 'right', fontFeatureSettings: '"tnum"' }

const TablaGestores = ({ gestores, filtro, onFiltro, verTodos, onVerTodos, onAbrirGestor, seleccionado, alCierre = false, orden = 'atencion', onOrden, contextoExplica }) => {
	const definicion = FILTROS.find((f) => f.clave === filtro) ?? FILTROS[0]
	const filtrados = ordenarGestores(gestores, orden).filter(definicion.aplica)
	const definicionOrden = ORDENES.find((o) => o.clave === orden) ?? ORDENES[0]
	const visibles = verTodos ? filtrados : filtrados.slice(0, FILAS_INICIALES)
	// Solo se muestran las pills con algo (más "Todos" y la elegida).
	const pills = FILTROS.map((f) => ({ ...f, conteo: gestores.filter(f.aplica).length })).filter((f) => f.clave === 'todos' || f.conteo > 0 || f.clave === filtro)

	return (
		<Box component="section" aria-labelledby="titulo-gestores" sx={{ minWidth: 0 }}>
			<Typography id="titulo-gestores" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>
				Gestores
			</Typography>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, mb: 1.5 }}>
				<Box role="group" aria-label="Filtrar por estado" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
					{pills.map((f) => (
						<Pill key={f.clave} activo={f.clave === filtro} texto={f.texto} conteo={f.conteo} onClick={() => onFiltro(f.clave)} />
					))}
				</Box>
				{onOrden && (
					<Box role="group" aria-label="Ordenar" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
						<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Orden</Typography>
						{ORDENES.map((o) => (
							<Pill key={o.clave} activo={o.clave === orden} texto={o.texto} onClick={() => onOrden(o.clave)} />
						))}
					</Box>
				)}
			</Box>
			{/* Regla e de DESIGN.md: qué significa el chip elegido y el orden, siempre a la vista (no en un tooltip). */}
			<Box role="note" aria-live="polite" sx={{ mb: 1.5 }}>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
					<Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>{definicion.texto}:</Box> {definicion.explica(contextoExplica)}
				</Typography>
				{onOrden && (
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.25 }}>
						<Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>Orden “{definicionOrden.texto}”:</Box> {definicionOrden.explica(contextoExplica)}
					</Typography>
				)}
			</Box>
			<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
				<Table size="small" stickyHeader aria-label="Gestores de hoy" sx={{ minWidth: 720, '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }}>
					<TableHead>
						<TableRow>
							<TableCell>Gestor</TableCell>
							<TableCell>Estado</TableCell>
							<TableCell>Entrada</TableCell>
							{alCierre && <TableCell>Primera visita</TableCell>}
							<TableCell>Última visita</TableCell>
							{alCierre && <TableCell>Horas entre ellas</TableCell>}
							<TableCell sx={celdaNumero}>Visitas</TableCell>
							<TableCell sx={celdaNumero}>Incompletas</TableCell>
							<TableCell>Entre visitas</TableCell>
							<TableCell>Fotos</TableCell>
							{!alCierre && <TableCell sx={celdaNumero}>Batería</TableCell>}
						</TableRow>
					</TableHead>
					<TableBody>
						{visibles.length === 0 && (
							<TableRow>
								<TableCell colSpan={alCierre ? 10 : 9} sx={{ color: colores.texto2, textAlign: 'center', py: 3 }}>
									{alCierre ? 'Nadie en este filtro.' : 'Nadie en este filtro ahora.'}
								</TableCell>
							</TableRow>
						)}
						{visibles.map((g) => {
							const activo = seleccionado === g.id_usuario
							return (
								<TableRow
									key={g.id_usuario}
									hover
									selected={activo}
									sx={{
										'&.Mui-selected, &.Mui-selected:hover': { bgcolor: colores.seleccion, boxShadow: `inset 2px 0 0 ${colores.accion}` },
									}}
								>
									<TableCell sx={{ maxWidth: 240 }}>
										<ButtonBase
											onClick={() => onAbrirGestor(g)}
											sx={{ fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, textAlign: 'left', borderRadius: esquinas.control, '&:hover': { color: colores.marino, textDecoration: 'underline' } }}
										>
											<Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 220, display: 'block' }}>
												{g.nombre}
											</Box>
										</ButtonBase>
										{!g.asignado && (
											<Typography component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>
												No asignado a este proceso
											</Typography>
										)}
									</TableCell>
									<TableCell>
										<ChipEstado tipo={ESTADOS_GESTOR[g.estado]?.tipo ?? 'neutro'}>{textoEstado(g)}</ChipEstado>
									</TableCell>
									<TableCell sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>
										{g.entrada ? hora(g.entrada) : g.sin_registro_entrada ? (
											<Box component="span" sx={{ color: colores.error }}>Sin registro</Box>
										) : (
											<Box component="span" sx={{ color: colores.texto3 }}>—</Box>
										)}
										{g.salida && <Box component="span" sx={{ color: colores.texto3 }}> – {hora(g.salida)}</Box>}
									</TableCell>
									{alCierre && (
										<TableCell sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>
											{g.primera_visita ? hora(g.primera_visita) : <Box component="span" sx={{ color: colores.texto3 }}>—</Box>}
										</TableCell>
									)}
									<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
										{!g.ultima_visita ? (
											<Box component="span" sx={{ color: colores.texto3 }}>Sin visitas</Box>
										) : alCierre ? (
											hora(g.ultima_visita)
										) : (
											<Tooltip title={`Última visita: ${hora(g.ultima_visita)}`}>
												<span>{haceMinutos(g.minutos_desde_ultima_visita)}</span>
											</Tooltip>
										)}
									</TableCell>
									{alCierre && (
										<TableCell sx={{ fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }}>
											{g.minutos_entre_visitas === null ? <Box component="span" sx={{ color: colores.texto3 }}>—</Box> : duracion(g.minutos_entre_visitas)}
										</TableCell>
									)}
									<TableCell sx={celdaNumero}>{numero(g.visitas)}</TableCell>
									<TableCell sx={{ ...celdaNumero, color: g.incompletas > 0 ? colores.aviso : colores.tinta }}>
										{g.incompletas > 0 ? (
											<ButtonBase
												onClick={() => onAbrirGestor(g, 'incompletas')}
												aria-label={`Ver las ${g.incompletas} visitas incompletas de ${g.nombre}`}
												sx={{ font: 'inherit', color: 'inherit', textDecoration: 'underline', borderRadius: esquinas.control }}
											>
												{numero(g.incompletas)}
											</ButtonBase>
										) : (
											numero(g.incompletas)
										)}
										{g.incompletas_altas && (
											<Tooltip title={`${g.pct_incompletas}% de sus visitas están incompletas`}>
												<Box component="span" sx={{ color: colores.aviso }}> ({Math.round(g.pct_incompletas)}%)</Box>
											</Tooltip>
										)}
									</TableCell>
									{/* S05-H5.6: tiempo entre gestiones (promedio · máximo); más de 45 min se marca */}
									<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
										{g.prom_entre_seg === null || g.prom_entre_seg === undefined ? (
											<Box component="span" sx={{ color: colores.texto3 }}>—</Box>
										) : (
											<>
												{tiempoCorto(g.prom_entre_seg)}
												<Box component="span" sx={{ color: g.hueco_largo ? colores.aviso : colores.texto3 }}>
													{' · '}máx. {tiempoCorto(g.max_entre_seg)}{g.hueco_largo ? ' (más de 45 min)' : ''}
												</Box>
											</>
										)}
									</TableCell>
									{/* S05-H5.4: si ya subió las fotos del día (las suben en lote al terminar) */}
									<TableCell sx={{ whiteSpace: 'nowrap', fontSize: letra.apoyo }}>
										{g.por_sincronizar > 0 ? (
											<Tooltip title={g.ultima_llegada_fotos ? `Subió fotos a las ${hora(g.ultima_llegada_fotos)}; faltan las de visitas posteriores` : 'Todavía no sube fotos de este día'}>
												<Box component="span" sx={{ color: colores.texto3 }}>Faltan de {numero(g.por_sincronizar)} {g.por_sincronizar === 1 ? 'visita' : 'visitas'}</Box>
											</Tooltip>
										) : g.ultima_llegada_fotos ? (
											<Box component="span" sx={{ color: colores.exito }}>Las subió {hora(g.ultima_llegada_fotos)}</Box>
										) : (
											<Box component="span" sx={{ color: colores.texto3 }}>—</Box>
										)}
										{g.sin_sincronizar_anterior > 0 && (
											<Box component="span" sx={{ display: 'block', color: colores.aviso, fontSize: letra.nota }}>
												Día anterior: faltan de {numero(g.sin_sincronizar_anterior)}
											</Box>
										)}
									</TableCell>
									{!alCierre && (
										<TableCell sx={{ ...celdaNumero, whiteSpace: 'nowrap', color: g.bateria !== null && g.bateria < 20 ? colores.error : colores.tinta }}>
											{g.bateria === null ? (
												<Box component="span" sx={{ color: colores.texto3 }}>—</Box>
											) : (
												<Tooltip title={`Lectura de las ${hora(g.bateria_hora)}`}>
													<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
														{g.bateria < 20 && <BatteryAlertIcon sx={{ fontSize: iconos.chico }} aria-label="Batería baja" />}
														{g.bateria}%
													</Box>
												</Tooltip>
											)}
										</TableCell>
									)}
								</TableRow>
							)
						})}
					</TableBody>
				</Table>
			</TableContainer>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
				Incompletas: les falta una foto o la ubicación. Entre visitas: tiempo promedio y el más largo entre una visita y la siguiente. Fotos: si ya subió las del día.{alCierre ? '' : ' Batería: última lectura de hoy.'}
			</Typography>
			{filtrados.length > FILAS_INICIALES && (
				<ButtonBase onClick={() => onVerTodos(!verTodos)} sx={{ mt: 1.5, color: colores.marino, fontSize: letra.cuerpo, px: 1, py: 0.5, borderRadius: esquinas.control, '&:hover': { bgcolor: colores.banda } }}>
					{verTodos ? 'Ver solo los primeros 10 ›' : `Ver todos (${filtrados.length}) ›`}
				</ButtonBase>
			)}
		</Box>
	)
}

TablaGestores.propTypes = {
	gestores: PropTypes.array.isRequired,
	filtro: PropTypes.string.isRequired,
	onFiltro: PropTypes.func.isRequired,
	verTodos: PropTypes.bool,
	onVerTodos: PropTypes.func.isRequired,
	onAbrirGestor: PropTypes.func.isRequired,
	seleccionado: PropTypes.number,
	alCierre: PropTypes.bool,
	orden: PropTypes.string,
	onOrden: PropTypes.func,
	contextoExplica: PropTypes.object.isRequired,
}

export default TablaGestores

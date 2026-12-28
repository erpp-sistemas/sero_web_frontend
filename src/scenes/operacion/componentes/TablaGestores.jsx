// S22-d: "¿Quién necesita apoyo?": una fila por gestor con cinco columnas. Al tocar el nombre se abre su detalle. Llega ordenada del servidor
// (quien necesita atención, primero) y se ordena tocando el encabezado. En pantallas angostas las columnas se pliegan bajo el nombre.
import { Fragment } from 'react'
import PropTypes from 'prop-types'
import { Box, ButtonBase, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Typography, useMediaQuery } from '@mui/material'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { Tarjeta } from '../../../components/piezas'
import { compacta, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { Accion } from '../../tableros/gerente/piezas'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { estadoEnPalabras, notasHoraFoto, ordenar, pintarAlertas, queLeFalta, ritmoEnFrase, siguienteOrden, tipoDeEstado, ultimaVisita } from './hoy'
import { hora, numero } from './utilidades'

const FILAS_INICIALES = 10
const tnum = { fontFeatureSettings: '"tnum"' }
const apoyo = { fontSize: letra.apoyo, color: colores.texto2 }

const COLUMNAS = [
	{ clave: 'nombre', texto: 'Gestor' },
	{ clave: 'estado', texto: 'Qué pasa ahora' },
	{ clave: 'ultima', texto: 'Última visita' },
	{ clave: 'visitas', texto: 'Visitas de hoy', alCierre: 'Visitas' },
	{ clave: 'falta', texto: 'Qué le falta' },
]

const QuePasa = ({ g, alCierre, pintar }) => (
	<>
		<ChipEstado tipo={pintar ? tipoDeEstado(g) : 'neutro'}>{estadoEnPalabras(g, alCierre)}</ChipEstado>
		{g.tarde && g.suele_empezar && <Typography component="span" sx={{ display: 'block', ...apoyo }}>Suele empezar a las {g.suele_empezar}</Typography>}
		{g.bateria_baja && <Typography component="span" sx={{ display: 'block', fontSize: letra.apoyo, color: colores.aviso }}>Batería {g.bateria}%</Typography>}
	</>
)
QuePasa.propTypes = { g: PropTypes.object.isRequired, alCierre: PropTypes.bool, pintar: PropTypes.bool }

const QueLeFalta = ({ g, anterior, onCompletar, nada = 'Nada' }) => {
	const lineas = queLeFalta(g, anterior)
	if (!lineas.length) return <Typography component="span" sx={{ ...apoyo, color: colores.texto3 }}>{nada}</Typography>
	return lineas.map((l) => (
		<Box key={l.clave}>
			{l.clave === 'completar' && onCompletar ? (
				<Accion onClick={() => onCompletar(g)} aria-label={`${l.texto} de ${g.nombre}`} sx={{ minHeight: 24 }}>{l.texto} ›</Accion>
			) : (
				<Typography component="span" sx={{ fontSize: letra.apoyo, color: l.clave === 'completar' ? colores.aviso : colores.texto2 }}>{l.texto}</Typography>
			)}
		</Box>
	))
}
QueLeFalta.propTypes = { g: PropTypes.object.isRequired, anterior: PropTypes.string, onCompletar: PropTypes.func, nada: PropTypes.string }

const Detalle = ({ g, alCierre, posibleFalla, onAbrirGestor }) => {
	const sinEntrada = !g.entrada
	const entrada = g.entrada ? `Entró a las ${hora(g.entrada)}.` : g.sin_registro_entrada ? 'No hay registro de su entrada.' : alCierre ? 'No registró entrada.' : 'Todavía no registra entrada.'
	const visitas = !g.visitas ? '' : g.visitas === 1 ? `Su visita fue a las ${hora(g.ultima_visita)}.` : `Primera visita a las ${hora(g.primera_visita)} y última a las ${hora(g.ultima_visita)}.`
	const fotos = !g.ultima_llegada_fotos ? '' : g.por_sincronizar > 0 ? `Subió fotos por última vez a las ${hora(g.ultima_llegada_fotos)}.` : `Subió sus fotos a las ${hora(g.ultima_llegada_fotos)}.`
	return (
		<Box sx={{ pl: 3, py: 0.5, display: 'grid', gap: 0.25 }}>
			<Typography sx={{ ...apoyo, color: sinEntrada && g.sin_registro_entrada && g.debe_checar && !posibleFalla ? colores.error : colores.texto2 }}>
				{entrada}{g.salida ? ` Salió a las ${hora(g.salida)}.` : ''}
			</Typography>
			{visitas && <Typography sx={{ ...apoyo, ...tnum }}>{visitas}</Typography>}
			<Typography sx={apoyo}>{ritmoEnFrase(g, alCierre)}</Typography>
			{notasHoraFoto(g.horas_movidas).map((n) => <Typography key={n} sx={apoyo}>{n}</Typography>)}
			{g.visitas > 0 && <Typography sx={apoyo}>En {numero(g.localizados)} encontró el predio y en {numero(g.visitas - g.localizados)} no.</Typography>}
			{fotos && <Typography sx={apoyo}>{fotos}</Typography>}
			{!alCierre && g.bateria !== null && g.bateria !== undefined && <Typography sx={apoyo}>Batería del teléfono: {g.bateria}% a las {hora(g.bateria_hora)}.</Typography>}
			{!g.asignado && <Typography sx={apoyo}>No está asignado a este proceso.</Typography>}
			<Box><Accion onClick={() => onAbrirGestor(g)} aria-label={`Ver el día de ${g.nombre}`}>Ver su día ›</Accion></Box>
		</Box>
	)
}
Detalle.propTypes = { g: PropTypes.object.isRequired, alCierre: PropTypes.bool, posibleFalla: PropTypes.bool, onAbrirGestor: PropTypes.func.isRequired }

const TablaGestores = ({ gestores, alCierre = false, posibleFalla = false, anterior, orden, onOrden, verTodos, onVerTodos, abiertos, onAlternar, onAbrirGestor, onCompletar }) => {
	const angosta = useMediaQuery((t) => t.breakpoints.down('md'))
	const ordenados = ordenar(gestores, orden)
	const visibles = verTodos ? ordenados : ordenados.slice(0, FILAS_INICIALES)
	const pintar = pintarAlertas(gestores)
	const columnas = angosta ? COLUMNAS.slice(0, 1) : COLUMNAS

	return (
		<Tarjeta
			id="titulo-gestores"
			titulo={alCierre ? '¿Cómo le fue a cada quien?' : '¿Quién necesita apoyo?'}
			descripcion={orden ? undefined : 'Primero, quien necesita atención. Toca un nombre para ver su detalle.'}
			acciones={orden ? <Accion onClick={() => onOrden(null)}>Volver a: primero quien necesita atención</Accion> : null}
		>
			<TableContainer sx={tablaEnTarjeta}>
				<Table size="small" aria-label="Gestores del día" sx={{ ...compacta, '& tbody td': { verticalAlign: 'top' } }}>
					<TableHead>
						<TableRow>
							{columnas.map((c) => (
								<TableCell key={c.clave} align={c.clave === 'visitas' ? 'right' : 'left'} sortDirection={orden?.campo === c.clave ? orden.sentido : false}>
									<TableSortLabel active={orden?.campo === c.clave} direction={orden?.campo === c.clave ? orden.sentido : 'asc'} onClick={() => onOrden(siguienteOrden(orden, c.clave))}>
										{alCierre ? c.alCierre ?? c.texto : c.texto}
									</TableSortLabel>
								</TableCell>
							))}
						</TableRow>
					</TableHead>
					<TableBody>
						{visibles.map((g) => {
							const abierto = abiertos.includes(g.id_usuario)
							const Flecha = abierto ? KeyboardArrowDownIcon : KeyboardArrowRightIcon
							const sinLinea = abierto ? { '& > td': { borderBottom: 'none' } } : undefined
							return (
								<Fragment key={g.id_usuario}>
									<TableRow hover sx={sinLinea}>
										<TableCell>
											<ButtonBase
												onClick={() => onAlternar(g.id_usuario)}
												aria-expanded={abierto}
												sx={{ gap: 0.5, alignItems: 'flex-start', fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, textAlign: 'left', borderRadius: esquinas.control, minHeight: angosta ? 32 : 0, '&:hover': { color: colores.marino } }}
											>
												<Flecha sx={{ fontSize: iconos.chico, color: colores.texto3, mt: '2px' }} aria-hidden />
												{g.nombre}
											</ButtonBase>
											{angosta && (
												<Box sx={{ pl: 3, mt: 0.5, display: 'grid', gap: 0.25, justifyItems: 'start' }}>
													<Box><QuePasa g={g} alCierre={alCierre} pintar={pintar} /></Box>
													<Typography sx={{ ...apoyo, ...tnum }}>
														{g.visitas ? `${numero(g.visitas)} ${g.visitas === 1 ? 'visita' : 'visitas'}. Última: ${ultimaVisita(g, alCierre).toLowerCase()}.` : alCierre ? 'Sin visitas.' : 'Sin visitas hoy.'}
													</Typography>
													<QueLeFalta g={g} anterior={anterior} onCompletar={onCompletar} nada="No le falta nada." />
												</Box>
											)}
										</TableCell>
										{!angosta && (
											<>
												<TableCell><QuePasa g={g} alCierre={alCierre} pintar={pintar} /></TableCell>
												<TableCell sx={tnum}>{ultimaVisita(g, alCierre)}</TableCell>
												<TableCell align="right" sx={tnum}>{numero(g.visitas)}</TableCell>
												<TableCell><QueLeFalta g={g} anterior={anterior} onCompletar={onCompletar} /></TableCell>
											</>
										)}
									</TableRow>
									{abierto && (
										<TableRow>
											<TableCell colSpan={columnas.length}>
												<Detalle g={g} alCierre={alCierre} posibleFalla={posibleFalla} onAbrirGestor={onAbrirGestor} />
											</TableCell>
										</TableRow>
									)}
								</Fragment>
							)
						})}
					</TableBody>
				</Table>
			</TableContainer>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>
				{alCierre ? '' : 'Trabajando: registró una visita o su entrada en la última hora. No se descuenta la comida. '}
				Completar: a la visita le falta una foto o la ubicación.
			</Typography>
			{ordenados.length > FILAS_INICIALES && (
				<Accion onClick={() => onVerTodos(!verTodos)} sx={{ mt: 1 }}>
					{verTodos ? 'Ver solo los primeros 10 ›' : `Ver todos (${ordenados.length}) ›`}
				</Accion>
			)}
		</Tarjeta>
	)
}

TablaGestores.propTypes = {
	gestores: PropTypes.array.isRequired,
	alCierre: PropTypes.bool,
	posibleFalla: PropTypes.bool, // S22-b: a más de la mitad le falta la entrada: no se marca en rojo a nadie
	anterior: PropTypes.string, // cómo se llama el día de las fotos atrasadas ('de ayer')
	orden: PropTypes.shape({ campo: PropTypes.string, sentido: PropTypes.string }),
	onOrden: PropTypes.func.isRequired,
	verTodos: PropTypes.bool,
	onVerTodos: PropTypes.func.isRequired,
	abiertos: PropTypes.arrayOf(PropTypes.number).isRequired,
	onAlternar: PropTypes.func.isRequired,
	onAbrirGestor: PropTypes.func.isRequired,
	onCompletar: PropTypes.func,
}

export default TablaGestores

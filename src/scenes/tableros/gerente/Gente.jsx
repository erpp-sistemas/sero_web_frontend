// S08-b Gente: quién necesita atención (no trabaja o no cumple), quién apoyo (trabaja pero no le rinde) y quién va bien, con el motivo escrito.
// Los umbrales los manda el servidor (config/senalesGente.js) y se explican en la línea de cada grupo.
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material'
import { colores } from '../../../tema/seroTheme'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { celda, fecha, numero, pct, pesos, plural } from './comun'
import { Accion, Pill, Seccion } from './piezas'

const GRUPOS = [
	{ clave: 'atencion', texto: 'Necesitan atención', chip: ['error', 'Atención'], explica: (u) => `Llevan ${u.jornadas_sin_visitas} días de trabajo o más sin visitas, no registraron su entrada en ${u.sin_entrada_veces} días o más, pasan seguido más de 45 min sin registrar, o no han llegado las fotos del ${u.sin_evidencia_pct}% o más de su último día.` },
	{ clave: 'apoyo', texto: 'Necesitan apoyo', chip: ['advertencia', 'Apoyo'], explica: (u) => `Trabajan, pero hacen menos del ${u.ritmo_pct_equipo}% de las visitas del equipo, tienen menos del ${u.completas_pct}% completas, localizan ${u.localizados_puntos} puntos menos que el equipo o bajaron más de ${u.baja_propia_pct}% contra ellos mismos.` },
	{ clave: 'bien', texto: 'Van bien', chip: ['exito', 'Bien'], explica: () => 'Sin ninguna de las señales anteriores en el periodo.' },
	{ clave: 'pocos_datos', texto: 'Pocos datos', chip: ['neutro', 'Pocos datos'], explica: (u) => `Trabajaron menos de ${u.min_jornadas} días en el periodo: no alcanza para comparar.` },
]
const FILAS = 10

const Gente = ({ d, filtro, onFiltro, todos, onTodos, verGestor }) => {
	const cuantos = (g) => d.gestores.filter((x) => x.grupo === g).length
	const lista = filtro ? d.gestores.filter((g) => g.grupo === filtro) : d.gestores
	const visibles = todos ? lista : lista.slice(0, FILAS)
	const grupo = GRUPOS.find((g) => g.clave === filtro)
	const conPagos = d.gestores.some((g) => g.pagos_validos > 0)
	return (
		<Seccion id="gente" titulo="Gente" descripcion="Con quién hablar, a quién apoyar y por qué. Clic en un nombre para ver sus días sin salir de aquí.">
			{d.gestores.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Nadie está asignado ni registró visitas en el periodo.</Typography> : (
				<>
					<Box role="group" aria-label="Grupo de gestores" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
						<Pill activo={!filtro} onClick={() => onFiltro('')}>Todos · {numero(d.gestores.length)}</Pill>
						{GRUPOS.filter((g) => cuantos(g.clave) || g.clave === filtro).map((g) => <Pill key={g.clave} activo={filtro === g.clave} onClick={() => onFiltro(filtro === g.clave ? '' : g.clave)}>{g.texto} · {numero(cuantos(g.clave))}</Pill>)}
					</Box>
					<Typography role="status" sx={{ fontSize: 13, color: colores.texto2, my: 1.5, maxWidth: 900 }}>{grupo ? grupo.explica(d.umbrales) : 'Primero quienes necesitan atención; después, apoyo.'}</Typography>
					{lista.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Nadie en este grupo.</Typography> : (
						<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px', overflowX: 'auto' }}>
							<Table size="small" aria-label="Gestores" sx={{ minWidth: 680, '& td, & th': { fontSize: 13, px: '8px', py: '8px', verticalAlign: 'top' }, '& th': { whiteSpace: 'normal' } }}>
								<TableHead>
									<TableRow>
										<TableCell>Gestor</TableCell><TableCell>Qué pasa</TableCell>
										<TableCell sx={celda}><Tooltip title={`Visitas por día trabajado. La mitad del equipo hace ${numero(d.equipo.por_jornada)} o más.`}><span>Visitas por día</span></Tooltip></TableCell>
										<TableCell sx={celda}>Completas</TableCell><TableCell sx={celda}>Localizados</TableCell>
										{conPagos && <TableCell sx={celda}>Pagos válidos</TableCell>}
									</TableRow>
								</TableHead>
								<TableBody>
									{visibles.map((g) => {
										const def = GRUPOS.find((x) => x.clave === g.grupo)
										const motivos = [...g.atencion, ...g.apoyo]
										return (
											<TableRow key={g.id_usuario} hover>
												<TableCell sx={{ minWidth: 130, maxWidth: 200 }}>
													{g.visitas > 0 ? <Accion onClick={() => verGestor(g.id_usuario)} sx={{ minHeight: 24 }}>{g.nombre}</Accion> : <Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>{g.nombre}</Box>}
													{(g.coordinador || !g.asignado) && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>{g.coordinador ? `Coordinación: ${g.coordinador}` : 'Ya no está asignado'}</Typography>}
												</TableCell>
												<TableCell sx={{ minWidth: 190 }}>
													<ChipEstado tipo={def.chip[0]}>{def.chip[1]}</ChipEstado>
													{motivos.length > 0 && <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0, listStyle: 'none', color: colores.texto2 }}>{motivos.map((m) => <li key={m}>{m}</li>)}</Box>}
												</TableCell>
												<TableCell sx={celda}>{g.jornadas ? numero(g.por_jornada) : '—'}<Typography sx={{ fontSize: 12, color: colores.texto3 }}>{plural(g.jornadas, 'día', 'días')}</Typography>{g.por_jornada_antes ? <Typography sx={{ fontSize: 12, color: colores.texto3 }}>antes {numero(g.por_jornada_antes)}</Typography> : null}</TableCell>
												<TableCell sx={celda}>{pct(g.pct_completas)}</TableCell>
												<TableCell sx={celda}>{pct(g.pct_localizados)}</TableCell>
												{conPagos && <TableCell sx={celda}>{numero(g.pagos_validos)}{d.ve_dinero && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>{pesos(g.monto_valido)}</Typography>}</TableCell>}
											</TableRow>
										)
									})}
								</TableBody>
							</Table>
						</TableContainer>
					)}
					{lista.length > FILAS && <Accion onClick={() => onTodos(!todos)} sx={{ mt: 1, mx: 0 }}>{todos ? `Ver solo los primeros ${FILAS}` : `Ver los ${numero(lista.length)}`} ›</Accion>}
					{d.dia_cierre && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>Los motivos cuentan solo días terminados, hasta el {fecha(d.dia_cierre)}.</Typography>}
					{!conPagos && !d.otros_pagos.n && <Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>La columna de pagos válidos aparece cuando haya pagos cargados del periodo.</Typography>}
					{d.otros_pagos.n > 0 && (
						<Typography sx={{ fontSize: 13, color: colores.texto3, mt: 1 }}>
							Además, {plural(d.otros_pagos.n, 'pago válido', 'pagos válidos')}{d.ve_dinero ? ` (${pesos(d.otros_pagos.monto)})` : ''} de {plural(d.otros_pagos.gestores, 'gestor que no está', 'gestores que no están')} en esta lista: no visitaron en el periodo.
						</Typography>
					)}
				</>
			)}
		</Seccion>
	)
}
Gente.propTypes = { d: PropTypes.object.isRequired, filtro: PropTypes.string, onFiltro: PropTypes.func.isRequired, todos: PropTypes.bool, onTodos: PropTypes.func.isRequired, verGestor: PropTypes.func.isRequired }

export default Gente

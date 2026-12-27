// S08-b Gente: quién necesita atención (no trabaja o no cumple), quién apoyo (trabaja pero no le rinde) y quién va bien, con el motivo escrito.
// Los umbrales los manda el servidor (config/senalesGente.js) y se explican en la línea de cada grupo.
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { colores, iconos, letra } from '../../../tema/nombres'
import { ChipEstado } from '../../usuarios/componentes/comunes'
import { celda, fecha, numero, pct, pesos, plural, rangoTexto } from './comun'
import { Accion, Pill, Seccion } from './piezas'

const GRUPOS = [
	{ clave: 'atencion', texto: 'Necesitan atención', chip: ['error', 'Atención'], explica: (u, checar) => `Faltan ${u.jornadas_sin_visitas} días seguidos o más, ${checar.obligatorio === 'nada' ? '' : `no checaron entrada ${u.sin_entrada_veces} días o más de los que les tocaba, `}hacen pausas largas seguido o no llegaron las fotos de su último día (${u.sin_evidencia_pct}% o más).${checar.texto ? ` ${checar.texto}` : ''}` },
	{ clave: 'apoyo', texto: 'Necesitan apoyo', chip: ['advertencia', 'Apoyo'], explica: (u) => `Trabajan pero rinden menos: bajo ${u.ritmo_pct_equipo}% del equipo, ${u.localizados_puntos} puntos menos localizados, ${u.baja_propia_pct}% menos que antes o menos de ${u.completas_pct}% completas.` },
	{ clave: 'bien', texto: 'Van bien', chip: ['exito', 'Bien'], explica: () => 'Sin ninguna de las señales de atención o apoyo.' },
	{ clave: 'pocos_datos', texto: 'Pocos datos', chip: ['neutro', 'Pocos datos'], explica: (u) => `Trabajaron menos de ${u.min_jornadas} días: no alcanza para comparar.` },
]
const FILAS = 10
const chico = { display: 'block', fontSize: letra.nota, color: colores.texto3, whiteSpace: 'normal' }
// Encabezado que dice qué es el dato y con qué se compara; la celda repite sus propias cifras.
const Titulo = ({ children, que, equipo, antes }) => (
	<TableCell sx={{ ...celda, whiteSpace: 'normal', minWidth: 104, verticalAlign: 'top' }}>
		{children}
		<Box component="span" sx={{ ...chico, mt: 0.25, fontWeight: 400, letterSpacing: 0, textTransform: 'none', lineHeight: 1.35 }}>{que}{equipo && <Box component="span" sx={{ display: 'block', color: colores.texto2 }}>{equipo}</Box>}{antes && <Box component="span" sx={{ display: 'block', color: colores.texto2 }}>{antes}</Box>}</Box>
	</TableCell>
)
Titulo.propTypes = { children: PropTypes.node.isRequired, que: PropTypes.string.isRequired, equipo: PropTypes.string, antes: PropTypes.string }

const Gente = ({ d, filtro, onFiltro, todos, onTodos, inactivos, onInactivos, verGestor, verUsuarios, verPersona }) => {
	const cuantos = (g) => d.gestores.filter((x) => x.grupo === g).length
	const lista = filtro ? d.gestores.filter((g) => g.grupo === filtro) : d.gestores
	// Quien no visitó en el periodo no tiene nada que comparar: va plegado al final.
	const conVisitas = lista.filter((g) => g.visitas > 0)
	const sinVisitas = lista.filter((g) => g.visitas === 0)
	const visibles = todos ? conVisitas : conVisitas.slice(0, FILAS)
	const grupo = GRUPOS.find((g) => g.clave === filtro)
	const antes = d.periodo.anterior
	const huboAntes = d.gestores.some((g) => g.por_jornada_antes) // si nadie visitó, se dice una vez abajo y no en cada renglón
	const equipo = (v, texto) => (v === null || v === undefined ? '' : `La mitad del equipo: ${texto} o más`)
	const hayDebajo = conVisitas.length > FILAS || sinVisitas.length > 0 || d.otros_pagos.n > 0
	const conPagos = d.gestores.some((g) => g.pagos_validos > 0)
	return (
		<Seccion id="gente" data-ayuda="gerente-gente" titulo="Gente" descripcion={`Con quién hablar y a quién apoyar${d.dia_cierre ? `, según sus días terminados (hasta el ${fecha(d.dia_cierre)})` : ''}. Toca un nombre para ver sus días.`}>
			{d.gestores.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Nadie está asignado ni registró visitas en el periodo.</Typography> : (
				<>
					<Box role="group" aria-label="Grupo de gestores" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
						<Pill activo={!filtro} onClick={() => onFiltro('')}>Todos · {numero(d.gestores.length)}</Pill>
						{GRUPOS.filter((g) => cuantos(g.clave) || g.clave === filtro).map((g) => <Pill key={g.clave} activo={filtro === g.clave} onClick={() => onFiltro(filtro === g.clave ? '' : g.clave)}>{g.texto} · {numero(cuantos(g.clave))}</Pill>)}
					</Box>
					<Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1.5, mb: grupo ? 1.5 : 0, maxWidth: 900 }}>{grupo?.explica(d.umbrales, d.checar)}</Typography>
					{lista.length === 0 && <Typography sx={{ color: colores.texto2 }}>Nadie en este grupo.</Typography>}
					{conVisitas.length > 0 && (
						<TableContainer sx={hayDebajo ? tablaEnTarjeta : tablaAlFinal}>
							<Table size="small" aria-label="Gestores" sx={{ minWidth: 680, '& td, & th': { fontSize: letra.apoyo, px: '8px', py: '8px', verticalAlign: 'top' }, '& th': { whiteSpace: 'normal' } }}>
								<TableHead>
									<TableRow>
										<TableCell sx={fijaIzquierdaEncabezado}>Gestor</TableCell><TableCell>Qué pasa</TableCell>
										<Titulo que="Promedio por día trabajado" equipo={equipo(d.equipo.por_jornada, numero(d.equipo.por_jornada))} antes={`${huboAntes ? 'Antes' : 'Sin visitas antes'}: ${rangoTexto(antes.desde, antes.hasta)}`}>Visitas por día</Titulo>
										<Titulo que="Con las fotos y la ubicación" equipo={equipo(d.equipo.pct_completas, pct(d.equipo.pct_completas))}>Visitas completas</Titulo>
										<Titulo que="Encontró el predio" equipo={equipo(d.equipo.pct_localizados, pct(d.equipo.pct_localizados))}>Localizados</Titulo>
										{conPagos && <TableCell sx={{ ...celda, whiteSpace: 'normal', verticalAlign: 'top' }}>Pagos válidos</TableCell>}
									</TableRow>
								</TableHead>
								<TableBody>
									{visibles.map((g) => {
										const def = GRUPOS.find((x) => x.clave === g.grupo)
										const motivos = [...g.atencion, ...g.apoyo]
										return (
											<TableRow key={g.id_usuario} hover sx={filaSolida}>
												<TableCell sx={{ ...fijaIzquierda, minWidth: 116, maxWidth: { xs: 140, sm: 200 } }}>
													<Accion onClick={() => verGestor(g.id_usuario)} sx={{ minHeight: 24 }}>{g.nombre}</Accion>
													{(g.coordinador || !g.asignado) && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{g.coordinador ? `Coordinación: ${g.coordinador}` : 'Ya no está asignado'}</Typography>}
												</TableCell>
												<TableCell sx={{ minWidth: { xs: 190, md: 170 } }}>
													<ChipEstado tipo={def.chip[0]}>{def.chip[1]}</ChipEstado>
													{motivos.length > 0 && <Box component="ul" sx={{ m: 0, mt: 0.5, p: 0, listStyle: 'none', color: colores.texto2 }}>{motivos.map((m) => <li key={m}>{m}</li>)}</Box>}
												</TableCell>
												<TableCell sx={celda}>
													{numero(g.por_jornada)} al día<Box component="span" sx={chico}>en {plural(g.jornadas_ritmo, 'día trabajado', 'días trabajados')}</Box>
													{huboAntes && <Box component="span" sx={chico}>antes: {g.por_jornada_antes ? numero(g.por_jornada_antes) : 'sin visitas'}</Box>}
												</TableCell>
												<TableCell sx={celda}>
													{g.evaluadas ? <>{pct(g.pct_completas)}<Box component="span" sx={chico}>{numero(g.completas)} de {plural(g.evaluadas, 'visita', 'visitas')}</Box></> : '—'}
													{g.visitas > g.evaluadas && <Box component="span" sx={chico}>{plural(g.visitas - g.evaluadas, 'más espera', 'más esperan')} fotos</Box>}
												</TableCell>
												<TableCell sx={celda}>{pct(g.pct_localizados)}<Box component="span" sx={chico}>{numero(g.localizados)} de {plural(g.visitas, 'visita', 'visitas')}</Box></TableCell>
												{conPagos && <TableCell sx={celda}>{numero(g.pagos_validos)}{d.ve_dinero && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{pesos(g.monto_valido)}</Typography>}</TableCell>}
											</TableRow>
										)
									})}
								</TableBody>
							</Table>
						</TableContainer>
					)}
					{conVisitas.length > FILAS && <Accion onClick={() => onTodos(!todos)} sx={{ mt: 1 }}>{todos ? `Ver solo los primeros ${FILAS}` : `Ver los ${numero(conVisitas.length)}`} ›</Accion>}
					{sinVisitas.length > 0 && (
						<Box sx={{ mt: 1.5 }}>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1 }}>
								<Accion onClick={() => onInactivos(!inactivos)} aria-expanded={inactivos} sx={{ mx: 0, px: 0, display: 'inline-flex', gap: 0.5 }}>
									{inactivos ? <ExpandMoreIcon sx={{ fontSize: iconos.medio }} /> : <ChevronRightIcon sx={{ fontSize: iconos.medio }} />}
									{plural(sinVisitas.length, 'asignado sin visitas en el periodo', 'asignados sin visitas en el periodo')}
								</Accion>
								{verUsuarios && <><Box component="span" aria-hidden sx={{ color: colores.texto3, display: { xs: 'none', sm: 'inline' } }}>·</Box><Accion onClick={() => verUsuarios()} sx={{ mx: 0 }}>Revisar su asignación ›</Accion></>}
							</Box>
							{inactivos && (
								<Box component="ul" sx={{ m: 0, pl: 2.75, listStyle: 'none', fontSize: letra.apoyo, color: colores.tinta }}>
									{sinVisitas.map((g) => (
										<Box component="li" key={g.id_usuario} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, alignItems: 'center', minHeight: 32 }}>
											{verPersona ? <Accion onClick={() => verPersona(g.id_usuario)} aria-label={`Revisar la asignación de ${g.nombre}`} sx={{ mx: 0, px: 0 }}>{g.nombre}</Accion> : <span>{g.nombre}</span>}
											{g.coordinador && <Box component="span" sx={{ color: colores.texto2 }}>Coordinación: {g.coordinador}</Box>}
										</Box>
									))}
								</Box>
							)}
						</Box>
					)}
					{d.otros_pagos.n > 0 && (
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>
							Fuera de esta lista hay {plural(d.otros_pagos.n, 'pago válido', 'pagos válidos')}{d.ve_dinero ? ` (${pesos(d.otros_pagos.monto)})` : ''} de {plural(d.otros_pagos.gestores, 'gestor', 'gestores')} sin visitas en el periodo.
						</Typography>
					)}
				</>
			)}
		</Seccion>
	)
}
Gente.propTypes = { d: PropTypes.object.isRequired, filtro: PropTypes.string, onFiltro: PropTypes.func.isRequired, todos: PropTypes.bool, onTodos: PropTypes.func.isRequired, inactivos: PropTypes.bool, onInactivos: PropTypes.func.isRequired, verGestor: PropTypes.func.isRequired, verUsuarios: PropTypes.func, verPersona: PropTypes.func }

export default Gente

// S22-e: lo que se ve de Desempeño cuando ya llegaron los datos: pagos en una línea, cuatro cifras, "¿Con quién hay que hablar?" (máximo 5),
// una fila por gestor con seis columnas y, cerrado abajo, "Ver más detalle". Todo número que señala un problema se abre.
import { Fragment, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, ButtonBase, Link, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight'
import { colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { Cifra, Pill, Tarjeta } from '../../../components/piezas'
import { compacta, tablaEnTarjeta } from '../../../components/piezas/estilos'
import SelectorDias from '../../../components/pagos/SelectorDias'
import { enDias } from '../../../hooks/useDiasPagos'
import { pesos } from '../../../utils/dinero'
import { Accion } from '../../tableros/gerente/piezas'
import GraficaBarras from './GraficaBarras'
import PanelCasos from './PanelCasos'
import PanelEsperas from './PanelEsperas'
import PanelIncidencias from './PanelIncidencias'
import {
	checadaEnFrase, TIPOS_CASO, comparacionAnterior, conQuienHablar, conclusionDistribucion, conclusionPorDia, diaTexto, esperasTexto, jornadaEnFrase, periodoTexto, diasConVisitasEnFrase,
	plural, porcentaje, ritmoCorto, visitasAlDia,
} from './desempeno'
import { motivoSinPagos, numero } from './utilidades'

const PERSONAS_A_LA_VISTA = 5
const FILAS_INICIALES = 15
const tnum = { fontFeatureSettings: '"tnum"' }
const apoyo = { fontSize: letra.apoyo, color: colores.texto2 }
const porRevisar = (lista = []) => lista.filter((x) => x.estado === 'por_revisar').length
// S22-a: solo se marca a quien le tocaba checar 3 días o más y no llega al mínimo.
const bajaChecada = (a, u) => a.le_tocaba >= u.asistencia_minimo && a.pct < u.asistencia_pct
// Si más de la mitad está en alerta, no se pinta a todos.
const seDistingue = (lista, marcada) => lista.filter(marcada).length * 2 <= lista.length

const Linea = ({ children, sx }) => <Typography component="span" sx={{ display: 'block', ...apoyo, ...sx }}>{children}</Typography>
Linea.propTypes = { children: PropTypes.node, sx: PropTypes.object }
const Abre = ({ children, onClick, etiqueta, sx }) => <Accion onClick={onClick} aria-label={etiqueta} sx={{ display: 'flex', minHeight: 24, ...sx }}>{children}</Accion>
Abre.propTypes = { children: PropTypes.node, onClick: PropTypes.func, etiqueta: PropTypes.string, sx: PropTypes.object }

// En una línea, sin columna: cuántos pagos válidos hay o por qué no hay.
const LineaPagos = ({ pagos, dias }) => {
	const data = pagos?.data
	let texto
	if (!data) texto = pagos?.error || dias.error ? 'No se pudieron calcular los pagos válidos.' : 'Calculando los pagos válidos…'
	else if (data.monto > 0) texto = `Pagos válidos del periodo: ${pesos(data.monto)}, de ${plural(data.cuentas, 'cuenta', 'cuentas')}, con ${enDias(data.ventana_dias)}.`
	else texto = `${motivoSinPagos(data) ?? `No hay pagos válidos en este periodo con ${enDias(data.ventana_dias)}`}.`
	return (
		<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 1, mb: 2 }}>
			<Typography sx={{ color: colores.tinta, ...tnum }}>{!data && !pagos?.error && !dias.error && <Skeleton variant="circular" width={10} height={10} sx={{ display: 'inline-block', mr: 1 }} />}{texto}</Typography>
			<SelectorDias key={dias.clave} preferencia={dias} valor={dias.dias} onCambio={dias.elegir} conBoton etiquetaVisible={false} />
		</Box>
	)
}
LineaPagos.propTypes = { pagos: PropTypes.object, dias: PropTypes.object.isRequired }

const Cifras = ({ d, hasta, onCompletar }) => {
	const i = d.indicadores
	const cerradas = i.completas + i.incompletas
	return (
		<Box component="section" aria-label="Indicadores del periodo" data-ayuda="desempeno-cifras" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, minmax(0, 1fr))' }, gap: 2, mb: 2 }}>
			<Cifra valor={numero(i.gestiones)} etiqueta={i.gestiones === 1 ? 'Visita' : 'Visitas'} detalle={comparacionAnterior(i.gestiones, i.gestiones_anterior)} />
			<Cifra valor={numero(i.gestores_activos)} etiqueta={i.gestores_activos === 1 ? 'Gestor trabajó' : 'Gestores trabajaron'} detalle={diasConVisitasEnFrase(i)} />
			<Cifra
				valor={cerradas ? porcentaje(i.pct_completas) : 'Sin datos'}
				etiqueta="Visitas completas"
				detalle={(
					<>
						{i.incompletas ? `${plural(i.incompletas, 'visita', 'visitas')} sin una foto o sin ubicación.` : i.gestiones > 0 && 'A ninguna le falta nada.'}
						{i.por_sincronizar ? ` ${plural(i.por_sincronizar, 'espera', 'esperan')} sus fotos.` : ''}
						{i.incompletas > 0 && onCompletar && (
							<Link component={RouterLink} to={`/operacion/completar?hasta=${hasta}`} underline="hover" sx={{ display: 'block', mt: 0.5, fontWeight: 500 }}>Completar visitas ›</Link>
						)}
					</>
				)}
			/>
			<Cifra
				valor={numero(i.localizados)}
				etiqueta="Predios encontrados"
				detalle={i.gestiones ? `${i.no_localizados ? `En ${plural(i.no_localizados, 'visita no se encontró', 'visitas no se encontró')}.` : 'Se encontraron todos.'} ${plural(i.domicilios_verificados, 'domicilio verificado', 'domicilios verificados')}.` : ''}
			/>
		</Box>
	)
}
Cifras.propTypes = { d: PropTypes.object.isRequired, hasta: PropTypes.string.isRequired, onCompletar: PropTypes.func }

const ConQuienHablar = ({ gestores, onPersona, onCasos }) => {
	const [todas, setTodas] = useState(false)
	const lista = conQuienHablar(gestores)
	const visibles = todas ? lista : lista.slice(0, PERSONAS_A_LA_VISTA)
	const resto = lista.length - PERSONAS_A_LA_VISTA
	return (
		<Tarjeta
			id="titulo-hablar"
			data-ayuda="desempeno-hablar"
			titulo="¿Con quién hay que hablar?"
			descripcion={lista.length ? 'Quien tiene muchas visitas a las que les falta una foto o la ubicación, o no checó varios días que le tocaba.' : undefined}
			sx={{ mb: 2 }}
		>
			{lista.length === 0 && (
				<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
					<CheckCircleOutlineIcon aria-hidden sx={{ fontSize: iconos.normal, color: colores.exito }} />
					<Typography sx={{ color: colores.tinta }}>Nadie pasa de los límites este periodo.</Typography>
				</Box>
			)}
			<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
				{visibles.map((g, k) => (
					<Box component="li" key={g.id_usuario} sx={{ py: 1.25, borderTop: k ? `1px solid ${colores.linea}` : 'none' }}>
						<ButtonBase onClick={() => onPersona(g.id_usuario)} sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, borderRadius: esquinas.control, minHeight: 24, '&:hover': { textDecoration: 'underline' } }}>
							{g.nombre}
						</ButtonBase>
						{g.motivos.map((m) => (
							<Box key={m.clave} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2 }}>
								<Typography sx={{ color: colores.tinta, ...tnum }}>{m.texto}</Typography>
								<Abre onClick={() => onCasos(g, m.clave)} etiqueta={`Ver los casos de ${g.nombre}: ${TIPOS_CASO[m.clave].titulo.toLowerCase()}`}>Ver casos</Abre>
							</Box>
						))}
					</Box>
				))}
			</Box>
			{resto > 0 && (
				<Accion onClick={() => setTodas(!todas)} aria-expanded={todas} sx={{ mt: 1 }}>
					{todas ? `Ver solo las primeras ${PERSONAS_A_LA_VISTA}` : resto === 1 ? 'Ver a una persona más' : `Ver a las otras ${numero(resto)} personas`}
				</Accion>
			)}
		</Tarjeta>
	)
}
ConQuienHablar.propTypes = { gestores: PropTypes.array.isRequired, onPersona: PropTypes.func.isRequired, onCasos: PropTypes.func.isRequired }

const Visitas = ({ g }) => (
	<>
		<Box component="span" sx={tnum}>{numero(g.gestiones)}</Box>
		{g.dias_trabajados > 1 && <Linea>{visitasAlDia(g.gestiones, g.dias_trabajados)}</Linea>}
	</>
)
Visitas.propTypes = { g: PropTypes.object.isRequired }

const Completas = ({ g, pintar, onCasos }) => {
	if (g.completas + g.incompletas === 0) return <Linea>{g.por_sincronizar ? 'Esperan sus fotos' : 'Sin visitas'}</Linea>
	return (
		<>
			<Box component="span" sx={{ ...tnum, color: pintar ? colores.aviso : colores.tinta }}>{porcentaje(g.pct_completas)}</Box>
			{g.incompletas > 0 && <Abre onClick={() => onCasos(g, 'incompletas')} etiqueta={`Ver las visitas incompletas de ${g.nombre}`}>{plural(g.incompletas, 'incompleta', 'incompletas')}</Abre>}
		</>
	)
}
Completas.propTypes = { g: PropTypes.object.isRequired, pintar: PropTypes.bool, onCasos: PropTypes.func.isRequired }

const Ritmo = ({ g, onEsperas }) => (
	<>
		<Linea sx={{ color: colores.tinta }}>{ritmoCorto(g)}</Linea>
		{g.huecos_45 > 0 && <Abre onClick={() => onEsperas(g)} etiqueta={`Ver las esperas de ${g.nombre}`} sx={{ fontWeight: 600 }}>{esperasTexto(g.huecos_45)}</Abre>}
	</>
)
Ritmo.propTypes = { g: PropTypes.object.isRequired, onEsperas: PropTypes.func.isRequired }

// Con permiso de incidencias: "Todo bien" o "3 incidencias". Sin fecha de checada obligatoria: solo se informa, en gris.
const Checadas = ({ g, incidenciasDe, pintar, onIncidencias, onCasos }) => {
	const a = g.asistencia
	if (a.le_tocaba > 0 && incidenciasDe) {
		const lista = incidenciasDe.get(g.id_usuario) ?? []
		if (!lista.length) return <Linea>Todo bien</Linea>
		const n = porRevisar(lista)
		return <Abre onClick={() => onIncidencias(g)} etiqueta={`Ver las incidencias de ${g.nombre}`}>{n ? plural(n, 'incidencia', 'incidencias') : 'Nada por revisar'}</Abre>
	}
	if (a.le_tocaba > 0) {
		return (
			<>
				<Linea sx={{ color: pintar ? colores.aviso : colores.tinta }}>{checadaEnFrase(a.cumplio, a.le_tocaba, 'le tocaba')}</Linea>
				{a.sin_asistencia > 0 && <Abre onClick={() => onCasos(g, 'checada')} etiqueta={`Ver los días que ${g.nombre} no checó`}>{plural(a.sin_asistencia, 'día sin checar', 'días sin checar')}</Abre>}
			</>
		)
	}
	if (!g.dias_trabajados) return <Linea>No le tocaba checar</Linea>
	return <Linea>{checadaEnFrase(a.entro_trabajados, g.dias_trabajados, 'trabajó')}</Linea>
}
Checadas.propTypes = { g: PropTypes.object.isRequired, incidenciasDe: PropTypes.instanceOf(Map), pintar: PropTypes.bool, onIncidencias: PropTypes.func.isRequired, onCasos: PropTypes.func.isRequired }

const Detalle = ({ g, pago, conPagos, onPersona, onCompletar }) => {
	const ultimoIncompleto = g.casos.incompletas.at(-1)?.fecha
	return (
		<Box sx={{ pl: 3, py: 0.5, display: 'grid', gap: 0.25, ...tnum }}>
			{conPagos && <Typography sx={apoyo}>Trabajó {plural(g.dias_trabajados, 'día', 'días')}. {pago ? `Tiene ${plural(pago.pagos, 'pago válido', 'pagos válidos')} de ${plural(pago.cuentas, 'cuenta', 'cuentas')}.` : 'No tiene pagos válidos.'}</Typography>}
			{g.horas_promedio !== null && <Typography sx={apoyo}>{jornadaEnFrase(g.horas_promedio)}</Typography>}
			{g.gestiones > 0 && <Typography sx={apoyo}>En {numero(g.localizados)} visitas encontró el predio y en {numero(g.gestiones - g.localizados)} no.</Typography>}
			{g.por_sincronizar > 0 && <Typography sx={apoyo}>{plural(g.por_sincronizar, 'visita todavía espera', 'visitas todavía esperan')} sus fotos.</Typography>}
			{g.horas_movidas > 0 && <Typography sx={apoyo}>{plural(g.horas_movidas, 'visita se guardó', 'visitas se guardaron')} horas después de su foto: se cuenta con la hora de la foto.</Typography>}
			{!g.asignado && <Typography sx={apoyo}>No está asignado a este proceso.</Typography>}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
				<Accion onClick={() => onPersona(g.id_usuario)} aria-label={`Ver el periodo de ${g.nombre}`}>Ver su periodo ›</Accion>
				{onCompletar && ultimoIncompleto && <Accion onClick={() => onCompletar({ dia: ultimoIncompleto, gestor: g.id_usuario })} aria-label={`Completar las visitas de ${g.nombre}`}>Completar sus visitas ›</Accion>}
			</Box>
		</Box>
	)
}
Detalle.propTypes = { g: PropTypes.object.isRequired, pago: PropTypes.object, conPagos: PropTypes.bool, onPersona: PropTypes.func.isRequired, onCompletar: PropTypes.func }

const TablaDesempeno = ({ d, pagos, pagosDe, incidenciasDe, soloIncompletas, onIncompletas, normalizar, onPersona, onCompletar, onCasos, onEsperas, onIncidencias }) => {
	const angosta = useMediaQuery((t) => t.breakpoints.down('md'))
	const [abiertos, setAbiertos] = useState([])
	const [verTodos, setVerTodos] = useState(false)
	const conPagos = Boolean(pagos?.data && pagos.data.monto > 0)
	const conIncompletas = d.gestores.filter((g) => g.incompletas > 0)
	const lista = soloIncompletas ? [...conIncompletas].sort((a, b) => b.incompletas - a.incompletas || a.nombre.localeCompare(b.nombre, 'es')) : d.gestores
	const visibles = verTodos ? lista : lista.slice(0, FILAS_INICIALES)
	const bajas = (g) => g.pct_completas !== null && g.pct_completas < d.umbrales.completas_pct
	const sinChecar = (g) => g.asignado && bajaChecada(g.asistencia, d.umbrales)
	const pintarCompletas = seDistingue(d.gestores, bajas)
	const pintarChecadas = seDistingue(d.gestores, sinChecar)
	// Pagos de gestores que no están en la tabla (así la suma por gestor siempre cuadra con el total).
	const enTabla = new Set(d.gestores.map((g) => normalizar(g.nombre)))
	const otros = (pagos?.data?.por_gestor ?? []).filter((g) => !enTabla.has(g.clave))
	// Al llegar con el filtro puesto (desde el tablero de Gerente) se muestra la tabla, no el inicio de la pantalla.
	const tablaRef = useRef(null)
	useEffect(() => { if (soloIncompletas) tablaRef.current?.scrollIntoView({ block: 'start' }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

	const celdas = (g) => {
		const pago = pagosDe.get(normalizar(g.nombre))
		return [
			conPagos
				? { clave: 'pagos', texto: 'Pagos válidos', contenido: <Box component="span" sx={tnum}>{pesos(pago?.monto ?? 0)}</Box> }
				: { clave: 'dias', texto: 'Días que trabajó', contenido: <Box component="span" sx={tnum}>{g.dias_trabajados ? plural(g.dias_trabajados, 'día', 'días') : 'Ninguno'}</Box> },
			{ clave: 'visitas', texto: 'Visitas', contenido: <Visitas g={g} /> },
			{ clave: 'completas', texto: 'Completas', contenido: <Completas g={g} pintar={pintarCompletas && bajas(g)} onCasos={onCasos} /> },
			{ clave: 'ritmo', texto: 'Ritmo', contenido: <Ritmo g={g} onEsperas={onEsperas} /> },
			{ clave: 'checadas', texto: 'Checadas', contenido: <Checadas g={g} incidenciasDe={incidenciasDe} pintar={pintarChecadas && sinChecar(g)} onIncidencias={onIncidencias} onCasos={onCasos} /> },
		]
	}
	const titulos = d.gestores.length ? celdas(d.gestores[0]).map((c) => c.texto) : []

	return (
		<Box ref={tablaRef} data-ayuda="desempeno-gestores" sx={{ scrollMarginTop: 8 }}>
			<Tarjeta id="titulo-gestores" titulo="¿Cómo le fue a cada gestor?" descripcion="Toca un nombre para ver su detalle." sx={{ mb: 2 }}>
				<Box role="group" aria-label="Qué gestores ver" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
					<Pill activo={!soloIncompletas} texto={`Todos (${numero(d.gestores.length)})`} onClick={() => onIncompletas(false)} />
					<Pill activo={soloIncompletas} texto={`Con visitas incompletas (${numero(conIncompletas.length)})`} onClick={() => onIncompletas(true)} />
				</Box>
				{lista.length === 0 && <Typography sx={{ color: colores.texto2, mb: 1.5 }}>Nadie tiene visitas incompletas en este periodo.</Typography>}
				<TableContainer sx={tablaEnTarjeta}>
					<Table size="small" aria-label="Desempeño por gestor" sx={{ ...compacta, '& tbody td': { verticalAlign: 'top' } }}>
						<TableHead>
							<TableRow>
								<TableCell>Gestor</TableCell>
								{!angosta && titulos.map((t) => <TableCell key={t}>{t}</TableCell>)}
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
													onClick={() => setAbiertos((a) => (abierto ? a.filter((x) => x !== g.id_usuario) : [...a, g.id_usuario]))}
													aria-expanded={abierto}
													sx={{ gap: 0.5, alignItems: 'flex-start', fontSize: letra.apoyo, fontWeight: 500, color: colores.tinta, textAlign: 'left', borderRadius: esquinas.control, minHeight: angosta ? 32 : 0 }}
												>
													<Flecha sx={{ fontSize: iconos.chico, color: colores.texto3, mt: '2px' }} aria-hidden />
													{g.nombre}
												</ButtonBase>
												{angosta && (
													<Box sx={{ pl: 3, mt: 0.5, display: 'grid', gap: 0.75, justifyItems: 'start' }}>
														{celdas(g).map((c) => (
															<Box key={c.clave}>
																<Linea sx={{ color: colores.texto3 }}>{c.texto}</Linea>
																{c.contenido}
															</Box>
														))}
													</Box>
												)}
											</TableCell>
											{!angosta && celdas(g).map((c) => <TableCell key={c.clave}>{c.contenido}</TableCell>)}
										</TableRow>
										{abierto && (
											<TableRow>
												<TableCell colSpan={angosta ? 1 : titulos.length + 1}>
													<Detalle g={g} pago={pagosDe.get(normalizar(g.nombre))} conPagos={conPagos} onPersona={onPersona} onCompletar={onCompletar} />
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
					Incompleta: a la visita le falta una foto o la ubicación.{d.checar.texto ? ` ${d.checar.texto}` : ''}
				</Typography>
				{conPagos && otros.length > 0 && (
					<Typography sx={{ ...apoyo, mt: 1 }}>
						Además hay {pesos(otros.reduce((s, g) => s + g.monto, 0))} de pagos válidos de {plural(otros.length, 'gestor que no aparece', 'gestores que no aparecen')} en la tabla
						(visitaron antes del periodo o ya no están en este proceso): {otros.map((g) => g.gestor).join(', ')}.
					</Typography>
				)}
				{lista.length > FILAS_INICIALES && (
					<Accion onClick={() => setVerTodos(!verTodos)} sx={{ mt: 1 }}>
						{verTodos ? `Ver solo los primeros ${FILAS_INICIALES}` : `Ver todos (${lista.length})`}
					</Accion>
				)}
			</Tarjeta>
		</Box>
	)
}
TablaDesempeno.propTypes = {
	d: PropTypes.object.isRequired, pagos: PropTypes.object, pagosDe: PropTypes.instanceOf(Map).isRequired, incidenciasDe: PropTypes.instanceOf(Map),
	soloIncompletas: PropTypes.bool, onIncompletas: PropTypes.func.isRequired, normalizar: PropTypes.func.isRequired, onPersona: PropTypes.func.isRequired,
	onCompletar: PropTypes.func, onCasos: PropTypes.func.isRequired, onEsperas: PropTypes.func.isRequired, onIncidencias: PropTypes.func.isRequired,
}

// Cerrado: sirve para ver caídas y qué se anota en las visitas, no a diario. Cada título es la conclusión.
const MasDetalle = ({ d }) => {
	const [abierto, setAbierto] = useState(false)
	const distribuciones = [['estatus_predio', 'estatus del predio'], ['motivo_no_pago', 'motivo de no pago']]
	return (
		<Box>
			<Accion onClick={() => setAbierto(!abierto)} aria-expanded={abierto} sx={{ mb: 1.5 }}>
				{abierto ? 'Ocultar el detalle' : 'Ver más detalle'}
			</Accion>
			{abierto && (
				<>
					<Tarjeta id="titulo-por-dia" titulo={conclusionPorDia(d.por_dia)} descripcion={`Visitas de cada día. En gris, el periodo anterior: ${periodoTexto(d.anterior.desde, d.anterior.hasta).toLowerCase()}.`} sx={{ mb: 2 }}>
						<GraficaBarras
							etiqueta="Visitas por día contra el periodo anterior"
							categorias={d.por_dia.map((x) => `${x.fecha.slice(8, 10)}/${x.fecha.slice(5, 7)}`)}
							serie={d.por_dia.map((x) => x.gestiones)}
							nombreSerie="Este periodo"
							serieComparar={d.por_dia.map((x) => x.gestiones_anterior)}
							nombreComparar="Periodo anterior"
						/>
					</Tarjeta>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
						{distribuciones.map(([clave, que]) => {
							const lista = (d.distribuciones[clave] ?? []).slice(0, 10)
							return (
								<Tarjeta key={clave} id={`titulo-${clave}`} titulo={conclusionDistribucion(lista, que)}>
									{lista.length > 0 && <GraficaBarras horizontal etiqueta={que} alto={Math.max(80, lista.length * 28 + 16)} categorias={lista.map((x) => x.valor)} serie={lista.map((x) => x.n)} nombreSerie="Visitas" />}
								</Tarjeta>
							)
						})}
					</Box>
				</>
			)}
		</Box>
	)
}
MasDetalle.propTypes = { d: PropTypes.object.isRequired }

// panel y persona: el panel abierto va en la dirección (?panel=&persona=), así Atrás lo cierra y al volver de donde lleve sigue ahí.
const ContenidoDesempeno = ({ d, pagos, dias, pagosDe, incidenciasDe, contexto, desde, hasta, panel, persona, onPanel, soloIncompletas, onIncompletas, onPersona, onDia, onCompletar, normalizar }) => {
	const faltan = d.resumen?.dias_sin_calcular ?? []
	const abierta = panel ? d.gestores.find((g) => g.id_usuario === persona) : null
	const cerrar = () => onPanel(null, null)
	const onCasos = (g, tipo) => onPanel(tipo === 'checada' && incidenciasDe ? 'incidencias' : tipo, g.id_usuario)

	return (
		<>
			{faltan.length > 0 && (
				<Alert severity="info" sx={{ mb: 2 }}>
					{faltan.length === 1 ? `El ${diaTexto(faltan[0]).toLowerCase()} todavía se está calculando` : `${faltan.length} días del periodo todavía se están calculando`}; vuelve en unos minutos para verlos completos.
				</Alert>
			)}
			<LineaPagos pagos={pagos} dias={dias} />
			<Cifras d={d} hasta={hasta} onCompletar={onCompletar} />
			<ConQuienHablar gestores={d.gestores} onPersona={onPersona} onCasos={onCasos} />
			<TablaDesempeno
				d={d} pagos={pagos} pagosDe={pagosDe} incidenciasDe={incidenciasDe} soloIncompletas={soloIncompletas} onIncompletas={onIncompletas}
				normalizar={normalizar} onPersona={onPersona} onCompletar={onCompletar} onCasos={onCasos}
				onEsperas={(g) => onPanel('esperas', g.id_usuario)} onIncidencias={(g) => onPanel('incidencias', g.id_usuario)}
			/>
			<MasDetalle d={d} />
			{abierta && panel === 'esperas' && (
				<PanelEsperas key={persona} nombre={abierta.nombre} idUsuario={persona} contexto={contexto} desde={desde} hasta={hasta} onCerrar={cerrar} onVerDia={(fecha) => onDia(persona, fecha)} />
			)}
			{abierta && panel === 'incidencias' && incidenciasDe && (
				<PanelIncidencias gestor={abierta} lista={incidenciasDe.get(persona) ?? []} desde={desde} hasta={hasta} onCerrar={cerrar} />
			)}
			{abierta && abierta.casos[panel] && (
				<PanelCasos
					nombre={abierta.nombre} tipo={panel} casos={abierta.casos[panel]} onCerrar={cerrar}
					onVerDia={(fecha, filtro) => onDia(persona, fecha, filtro)}
					onCompletar={onCompletar ? (fecha) => onCompletar({ dia: fecha, gestor: persona }) : null}
				/>
			)}
		</>
	)
}
ContenidoDesempeno.propTypes = {
	d: PropTypes.object.isRequired, pagos: PropTypes.object, dias: PropTypes.object.isRequired, pagosDe: PropTypes.instanceOf(Map).isRequired,
	incidenciasDe: PropTypes.instanceOf(Map), contexto: PropTypes.object.isRequired, desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired,
	panel: PropTypes.string, persona: PropTypes.number, onPanel: PropTypes.func.isRequired, soloIncompletas: PropTypes.bool,
	onIncompletas: PropTypes.func.isRequired, onPersona: PropTypes.func.isRequired, onDia: PropTypes.func.isRequired, onCompletar: PropTypes.func,
	normalizar: PropTypes.func.isRequired,
}

export default ContenidoDesempeno

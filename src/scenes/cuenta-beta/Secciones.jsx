// S16: las secciones de la ficha (Resumen, Visitas y fotos, Adeudo, Pagos, Historial). Lo que se corrige se abre en un panel.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, ButtonBase, Link, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import * as echarts from 'echarts'
import { Tarjeta } from '../../components/piezas'
import { tablaAlFinal } from '../../components/piezas/estilos'
import { ayudaDeGrafica } from '../../components/piezas/graficas'
import { colores, esquinas, fuentes, letra } from '../../tema/nombres'
import useColores from '../../tema/useColores'
import { pesos } from '../../utils/dinero'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { fecha, hora, mesCorto, nombreMes } from './comun'
import { enFrases, frasePagos } from './frases'

const tnum = { fontFeatureSettings: '"tnum"' }
// En el teléfono estas columnas no caben.
const soloAncha = { display: { xs: 'none', sm: 'table-cell' } }
const derecha = { textAlign: 'right', whiteSpace: 'nowrap', ...tnum }

// Mientras carga, esqueleto; si falla, solo esta sección dice "Reintentar".
export const Estado = ({ seccion, filas = 3, children }) => {
	if (seccion.error) {
		return <EstadoPantalla dentro icono={ErrorOutlineIcon} titulo="No se pudo cargar esta sección" descripcion={seccion.error} accion={<Button variant="outlined" onClick={seccion.reintentar}>Reintentar</Button>} />
	}
	if (!seccion.datos) return <EsqueletoTabla columnas={3} filas={filas} />
	return children(seccion.datos)
}
Estado.propTypes = { seccion: PropTypes.object.isRequired, filas: PropTypes.number, children: PropTypes.func.isRequired }

const SinPermisoDinero = () => <EstadoPantalla dentro icono={LockOutlinedIcon} titulo="Sin permiso para ver el adeudo y los montos" descripcion="Pide a tu gerente el permiso para ver el adeudo." />

const Enlace = ({ to, children }) => <Link component={RouterLink} to={to} underline="hover" sx={{ fontSize: letra.apoyo, fontWeight: 500, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', minHeight: 32 }}>{children} ›</Link>
Enlace.propTypes = { to: PropTypes.string.isRequired, children: PropTypes.node }

const chipVisita = (v) => (v.completa ? <ChipEstado tipo="exito">Completa</ChipEstado> : <ChipEstado tipo="advertencia">Incompleta</ChipEstado>)
const chipPago = (p) => (p.valido ? <ChipEstado tipo="exito">Válido</ChipEstado> : <ChipEstado tipo="neutro">No cuenta</ChipEstado>)

// Lo que escribió el gestor (solo llega con su permiso): tal cual, con su nombre y fecha.
const Notas = ({ notas }) => notas.map((n) => (
	<Box key={n.id} sx={{ mt: 0.75, pl: 1.25, borderLeft: `2px solid ${colores.borde}`, fontSize: letra.apoyo, color: colores.tinta, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
		{(n.motivo_no_pago || n.otro_motivo) && <div><Box component="span" sx={{ color: colores.texto2 }}>Motivo de no pago: </Box>{[n.motivo_no_pago, n.otro_motivo].filter(Boolean).join(': ')}</div>}
		{n.observaciones && <div><Box component="span" sx={{ color: colores.texto2 }}>Observaciones: </Box>{n.observaciones}</div>}
		<Box sx={{ fontSize: letra.nota, color: colores.texto3 }}>{n.gestor}, el {fecha(n.hora)} a las {hora(n.hora)}</Box>
	</Box>
))
const notasDe = (observaciones, idVisita) => observaciones?.observaciones.filter((n) => n.id_visita === idVisita) ?? []

// ---------------------------------------------------------------------------------------------------------------
// Resumen: una sola línea de tiempo con visitas, pagos, asignaciones y correcciones.
const eventos = ({ visitas, pagos, historial, observaciones }) => [
	...(visitas?.visitas ?? []).map((v) => ({ notas: notasDe(observaciones, v.id), clave: `v-${v.id}`, cuando: v.hora, titulo: `Visita de ${v.gestor}`, detalle: enFrases([v.estatus_predio, v.tarea, v.falta ? `Falta: ${v.falta}` : null]), chip: chipVisita(v) })),
	...(pagos?.pagos ?? []).map((p) => ({ clave: `p-${p.id}`, cuando: p.fecha, titulo: p.monto === null ? 'Pago' : `Pago de ${pesos(p.monto)}`, detalle: p.motivo, chip: chipPago(p) })),
	...(historial?.cambios ?? []).map((c) => ({ clave: c.clave, cuando: c.cuando, titulo: c.que, detalle: enFrases([c.quien, c.detalle]), chip: null })),
].sort((a, b) => String(b.cuando).localeCompare(String(a.cuando)))

const PASO = 15
const LineaDeTiempo = ({ visitas, pagos, historial, observaciones }) => {
	const [cuantas, setCuantas] = useState(PASO)
	const fallas = [['las visitas', visitas], ['los pagos', pagos], ['el historial', historial], ['las observaciones', observaciones]].filter(([, s]) => s.error)
	if ([visitas, pagos, historial, observaciones].some((s) => s.cargando)) return <EsqueletoTabla columnas={3} filas={5} />
	const lista = eventos({ visitas: visitas.datos, pagos: pagos.datos, historial: historial.datos, observaciones: observaciones.datos })
	return (
		<>
			{fallas.map(([que, s]) => (
				<Typography key={que} role="alert" sx={{ fontSize: letra.apoyo, color: colores.error, mb: 1 }}>
					No se pudieron cargar {que}. <ButtonBase onClick={s.reintentar} sx={{ font: 'inherit', fontWeight: 500, textDecoration: 'underline' }}>Reintentar</ButtonBase>
				</Typography>
			))}
			{!lista.length && !fallas.length && <Typography sx={{ color: colores.texto2 }}>Todavía no hay visitas, pagos, asignaciones ni cambios de esta cuenta.</Typography>}
			<Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
				{lista.slice(0, cuantas).map((e) => (
					<Box component="li" key={e.clave} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', sm: '96px minmax(0, 1fr) auto' }, columnGap: 2, py: 1.25, borderTop: `1px solid ${colores.linea}`, alignItems: 'start' }}>
						<Typography sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{fecha(e.cuando)}</Typography>
						<Box sx={{ minWidth: 0 }}>
							<Typography sx={{ color: colores.tinta, overflowWrap: 'anywhere' }}>{e.titulo}</Typography>
							{e.detalle && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{e.detalle}</Typography>}
							{e.notas && <Notas notas={e.notas} />}
						</Box>
						<Box>{e.chip}</Box>
					</Box>
				))}
			</Box>
			{lista.length > cuantas && <Button onClick={() => setCuantas((n) => n + PASO)}>Ver más ({lista.length - cuantas})</Button>}
		</>
	)
}
LineaDeTiempo.propTypes = { visitas: PropTypes.object.isRequired, pagos: PropTypes.object.isRequired, historial: PropTypes.object.isRequired, observaciones: PropTypes.object.isRequired }

const Datos = ({ ficha }) => {
	const d = ficha.domicilio ?? {}
	const p = ficha.padron ?? {}
	const filas = [
		['Calle', d.calle], ['Número exterior', d.num_ext], ['Número interior', d.num_int], ['Colonia', d.colonia], ['Manzana', d.manzana], ['Lote', d.lote],
		['Entre calles', d.entre_calles], ['Referencia', d.referencia], ['Población', d.poblacion], ['Código postal', d.codigo_postal],
		['Clave catastral', p.clave_catastral], ['Tipo de servicio', p.tipo_servicio], ['Tarifa', p.tipo_tarifa], ['Giro', p.giro], ['Medidor', p.serie_medidor],
	].filter(([, v]) => String(v ?? '').trim())
	if (!filas.length) return <Typography sx={{ color: colores.texto2 }}>El padrón no trae datos de esta cuenta.</Typography>
	return (
		<Box component="dl" sx={{ m: 0 }}>
			{filas.map(([k, v]) => (
				<Box key={k} sx={{ display: 'grid', gridTemplateColumns: '120px minmax(0, 1fr)', columnGap: 1.5, py: 0.75, borderTop: `1px solid ${colores.linea}`, fontSize: letra.apoyo }}>
					<Box component="dt" sx={{ color: colores.texto2 }}>{k}</Box>
					<Box component="dd" sx={{ m: 0, color: colores.tinta, overflowWrap: 'anywhere' }}>{v}</Box>
				</Box>
			))}
		</Box>
	)
}
Datos.propTypes = { ficha: PropTypes.object.isRequired }

export const Resumen = ({ ficha, visitas, pagos, historial, observaciones }) => (
	<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
		<Tarjeta id="linea" titulo="Qué ha pasado" descripcion="Visitas, pagos, asignaciones y correcciones, lo más reciente primero.">
			<LineaDeTiempo visitas={visitas} pagos={pagos} historial={historial} observaciones={observaciones} />
		</Tarjeta>
		<Tarjeta id="datos" titulo="Datos de la cuenta">
			<Datos ficha={ficha} />
		</Tarjeta>
	</Box>
)
Resumen.propTypes = { ficha: PropTypes.object.isRequired, visitas: PropTypes.object.isRequired, pagos: PropTypes.object.isRequired, historial: PropTypes.object.isRequired, observaciones: PropTypes.object.isRequired }

// ---------------------------------------------------------------------------------------------------------------
// Lo que falta para que la visita esté completa (localizado: fachada, evidencia y ubicación; otro estatus: evidencia y ubicación).
const FALTA = { 'foto de fachada': 'Le falta la fachada', 'foto de evidencia': 'Le falta la evidencia', 'ubicación': 'Le falta la ubicación' }
const avisoFalta = (falta) => `${falta.split(', ').map((f) => FALTA[f] ?? `Le falta: ${f}`).join('. ')}.`

export const Visitas = ({ seccion, observaciones, onVerFoto, onFotos }) => {
	return (
		<Estado seccion={seccion}>
			{(d) => {
				if (!d.total) return <Tarjeta><Typography sx={{ color: colores.texto2 }}>Nadie ha visitado esta cuenta.</Typography></Tarjeta>
				return (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
						{d.visitas.map((v) => (
							<Tarjeta key={v.id} id={`visita-${v.id}`} titulo={`${fecha(v.hora)} a las ${hora(v.hora)}`} descripcion={enFrases([v.gestor && `La hizo ${v.gestor}`, v.proceso, v.tarea])} acciones={chipVisita(v)}>
								<Typography sx={{ color: colores.tinta }}>{v.estatus_predio ?? 'Sin resultado capturado'}</Typography>
								{v.falta && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso }}>{avisoFalta(v.falta)}</Typography>}
									<Notas notas={notasDe(observaciones.datos, v.id)} />
								{v.fotos.length ? (
									<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1.5 }}>
										{v.fotos.map((f, i) => (
											<ButtonBase key={f.id} onClick={() => onVerFoto(v, i)} aria-label={`Ver la foto ${f.nombre} del ${fecha(v.hora)}`} sx={{ flexDirection: 'column', alignItems: 'flex-start', borderRadius: esquinas.control }}>
												<Box component="img" src={f.url} alt="" loading="lazy" sx={{ width: 132, height: 132, objectFit: 'cover', borderRadius: esquinas.control, border: `1px solid ${colores.linea}`, bgcolor: colores.banda }} />
												<Box component="span" sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.5 }}>{f.tipo === 'fachada' ? 'Fachada' : f.tipo === 'evidencia' ? 'Evidencia' : f.nombre}{f.principal ? ', principal' : ''}</Box>
											</ButtonBase>
										))}
									</Box>
								) : <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>Sin fotos.</Typography>}
								{onFotos && <Button size="small" variant="outlined" onClick={() => onFotos(v)} aria-label={`Agregar o corregir las fotos del ${fecha(v.hora)}`} sx={{ mt: 1.5, minHeight: 32 }}>Agregar o corregir fotos</Button>}
							</Tarjeta>
						))}
						{observaciones.error && <Typography role="alert" sx={{ fontSize: letra.apoyo, color: colores.error }}>No se pudieron cargar las observaciones. <ButtonBase onClick={observaciones.reintentar} sx={{ font: 'inherit', fontWeight: 500, textDecoration: 'underline' }}>Reintentar</ButtonBase></Typography>}
						{d.mas > 0 && <Typography sx={{ color: colores.texto2, fontSize: letra.apoyo }}>Se muestran las {d.visitas.length} más recientes de {d.total} visitas.</Typography>}
					</Box>
				)
			}}
		</Estado>
	)
}
Visitas.propTypes = { seccion: PropTypes.object.isRequired, observaciones: PropTypes.object.isRequired, onVerFoto: PropTypes.func.isRequired, onFotos: PropTypes.func }

// ---------------------------------------------------------------------------------------------------------------
const GraficaAdeudo = ({ meses }) => {
	const c = useColores()
	const nodo = useRef(null)
	const grafica = useRef(null)
	useEffect(() => {
		const g = echarts.init(nodo.current, null, { renderer: 'svg' })
		grafica.current = g
		const observador = new ResizeObserver(() => g.resize())
		observador.observe(nodo.current)
		return () => { observador.disconnect(); g.dispose() }
	}, [])
	useEffect(() => {
		const orden = [...meses].reverse()
		grafica.current?.setOption({
			animation: false,
			textStyle: { fontFamily: c.fuente, color: c.texto3 },
			grid: { left: 8, right: 8, top: 12, bottom: 4, containLabel: true },
			tooltip: { ...ayudaDeGrafica(c), trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: pesos },
			xAxis: { type: 'category', data: orden.map((m) => mesCorto(m.mes)), axisLabel: { color: c.texto3, fontSize: c.letra.nota }, axisLine: { lineStyle: { color: c.linea } }, axisTick: { show: false } },
			yAxis: { type: 'value', splitNumber: 4, axisLabel: { color: c.texto3, fontSize: c.letra.nota, formatter: pesos }, splitLine: { lineStyle: { color: c.linea } } },
			series: [{ name: 'Adeudo', type: 'bar', barMaxWidth: 32, itemStyle: { color: c.datoPrincipal, borderRadius: [c.esquinas.minima, c.esquinas.minima, 0, 0] }, data: orden.map((m) => m.total) }],
		}, true)
	}, [meses, c])
	return <Box ref={nodo} role="img" aria-label="Adeudo por mes. Las cifras están en la tabla." sx={{ width: '100%', height: 240 }} />
}
GraficaAdeudo.propTypes = { meses: PropTypes.array.isRequired }

export const Adeudo = ({ seccion, verDinero }) => {
	if (!verDinero) return <Tarjeta><SinPermisoDinero /></Tarjeta>
	return (
		<Estado seccion={seccion}>
			{(d) => (
				<Tarjeta id="adeudo" titulo="Adeudo por mes" descripcion="Cada mes muestra el adeudo del corte más reciente que llegó para ese mes. No descuenta los pagos.">
					{!d.meses.length ? <Typography sx={{ color: colores.texto2 }}>El municipio no ha mandado adeudo de esta cuenta.</Typography> : (
						<>
							{d.vigente?.conceptos.length > 0 && (
								<Box component="ul" aria-label={`Conceptos de ${nombreMes(d.vigente.mes)}`} sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, m: 0, mb: 2, p: 0, listStyle: 'none', fontSize: letra.apoyo }}>
									{d.vigente.conceptos.map((x) => <Box component="li" key={x.nombre} sx={{ color: colores.texto2 }}>{x.nombre}: <Box component="span" sx={{ color: colores.tinta, ...tnum }}>{pesos(x.monto)}</Box></Box>)}
								</Box>
							)}
							<GraficaAdeudo meses={d.meses} />
							<TableContainer sx={{ ...tablaAlFinal, mt: 2 }}>
								<Table size="small" aria-label="Adeudo por mes">
									<TableHead><TableRow><TableCell>Mes</TableCell><TableCell sx={derecha}>Adeudo</TableCell><TableCell sx={derecha}>Corte</TableCell></TableRow></TableHead>
									<TableBody>
										{d.meses.map((m) => <TableRow key={m.mes}><TableCell>{nombreMes(m.mes)}</TableCell><TableCell sx={derecha}>{pesos(m.total)}</TableCell><TableCell sx={derecha}>{fecha(m.corte)}</TableCell></TableRow>)}
									</TableBody>
								</Table>
							</TableContainer>
						</>
					)}
				</Tarjeta>
			)}
		</Estado>
	)
}
Adeudo.propTypes = { seccion: PropTypes.object.isRequired, verDinero: PropTypes.bool }

// ---------------------------------------------------------------------------------------------------------------
export const Pagos = ({ seccion, verDinero, selector, enlacePagos, onPago }) => (
	<Tarjeta id="pagos" titulo="Pagos de los últimos 12 meses" descripcion="Válido: se pagó dentro de los días elegidos después de una visita. Es el mismo cálculo de Pagos válidos (beta)." acciones={selector}>
		<Estado seccion={seccion}>
			{(d) => {
				if (!d.total) return <Typography sx={{ color: colores.texto2 }}>No hay pagos cargados de esta cuenta desde el {fecha(d.desde)}.</Typography>
				return (
					<>
						<Typography sx={{ color: colores.tinta, mb: 1, ...tnum }}>
							{frasePagos(d)}.{verDinero ? (d.total === 1 ? ` Es de ${pesos(d.monto)}.` : ` Suman ${pesos(d.monto)}; los que cuentan, ${pesos(d.monto_valido)}.`) : ''}
						</Typography>
						<TableContainer sx={tablaAlFinal}>
							<Table size="small" aria-label="Pagos" sx={{ '& td, & th': { px: { xs: 1, sm: 2 } } }}>
								<TableHead><TableRow><TableCell>Fecha</TableCell>{verDinero && <TableCell sx={derecha}>Monto</TableCell>}<TableCell>¿Cuenta?</TableCell><TableCell sx={soloAncha}>Por qué</TableCell><TableCell sx={soloAncha}>Periodo pagado</TableCell><TableCell /></TableRow></TableHead>
								<TableBody>
									{d.pagos.map((p) => (
										<TableRow key={p.id}>
											<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{fecha(p.fecha)}{p.recibo && <Box sx={{ fontFamily: fuentes.mono, fontSize: letra.nota, color: colores.texto3 }}>Recibo {p.recibo}</Box>}</TableCell>
											{verDinero && <TableCell sx={derecha}>{pesos(p.monto)}</TableCell>}
											<TableCell>
												{chipPago(p)}
												{/* En el teléfono no cabe la columna: el motivo va aquí. */}
												<Box sx={{ display: { xs: 'block', sm: 'none' }, fontSize: letra.nota, color: colores.texto2, mt: 0.5 }}>{p.motivo}</Box>
											</TableCell>
											<TableCell sx={{ ...soloAncha, minWidth: 220 }}>{p.motivo}{p.gestor && <Box sx={{ fontSize: letra.nota, color: colores.texto3 }}>Gestor: {p.gestor}</Box>}</TableCell>
											<TableCell sx={{ ...soloAncha, color: colores.texto2 }}>{p.periodo ?? '—'}</TableCell>
											<TableCell align="right"><Button size="small" onClick={() => onPago(p)} aria-label={`Ver por qué del pago del ${fecha(p.fecha)}`} sx={{ whiteSpace: 'nowrap', minHeight: 32 }}>Ver por qué</Button></TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
					</>
				)
			}}
		</Estado>
		{enlacePagos && <Box sx={{ mt: 1.5 }}><Enlace to={enlacePagos}>Revisar en Pagos válidos (beta)</Enlace></Box>}
	</Tarjeta>
)
Pagos.propTypes = { seccion: PropTypes.object.isRequired, verDinero: PropTypes.bool, selector: PropTypes.node, enlacePagos: PropTypes.string, onPago: PropTypes.func.isRequired }

export const Historial = ({ seccion }) => (
	<Tarjeta id="historial" titulo="Historial" descripcion="Quién la ha tenido asignada y los cambios de fotos, ubicación de las visitas y posición del predio.">
		<Estado seccion={seccion}>
			{(d) => {
				if (!d.total) return <Typography sx={{ color: colores.texto2 }}>No hay asignaciones ni cambios registrados de esta cuenta.</Typography>
				return (
					<>
						<TableContainer sx={tablaAlFinal}>
							<Table size="small" aria-label="Historial" sx={{ minWidth: 520 }}>
								<TableHead><TableRow><TableCell>Fecha</TableCell><TableCell>Qué pasó</TableCell><TableCell>Quién</TableCell></TableRow></TableHead>
								<TableBody>
									{d.cambios.map((c) => (
										<TableRow key={c.clave}>
											<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{fecha(c.cuando)} {hora(c.cuando)}</TableCell>
											<TableCell>{c.que}{c.detalle && <Box sx={{ fontSize: letra.nota, color: colores.texto3 }}>{c.detalle}</Box>}</TableCell>
											<TableCell sx={{ color: colores.texto2 }}>{c.quien ?? '—'}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
						{d.total > d.cambios.length && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>Se muestran los {d.cambios.length} más recientes de {d.total}.</Typography>}
					</>
				)
			}}
		</Estado>
	</Tarjeta>
)
Historial.propTypes = { seccion: PropTypes.object.isRequired }

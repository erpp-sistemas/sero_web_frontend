// S08-b Pagos válidos por mes: 6 meses que terminan en el del periodo. Listos para ficha, incompletos y no válidos, como en Pagos válidos (beta).
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import * as echarts from 'echarts'
import { ayudaDeGrafica } from '../../../components/piezas/graficas'
import { tablaAlLado } from '../../../components/piezas/estilos'
import { colores, letra } from '../../../tema/nombres'
import useColores from '../../../tema/useColores'
import { enDias } from '../../../hooks/useDiasPagos'
import { celda, mesCorto, nombreMes, nombrePeriodo, numero, pesos, plural, tnum } from './comun'
import { Accion, Seccion } from './piezas'

const NO_VALIDOS = ['fuera_de_rango', 'posterior', 'sin_gestion', 'no_cartera', 'periodo_no_valido']
const MOTIVOS = {
	fuera_de_rango: { texto: 'Fuera de rango', explica: (d) => `pagaron más de ${enDias(d)} después de su última visita` },
	posterior: { texto: 'Gestión posterior', explica: () => 'la primera visita fue después del pago' },
	sin_gestion: { texto: 'Nunca gestionado', explica: () => 'la cuenta no tiene ninguna visita' },
	no_cartera: { texto: 'No existe en cartera', explica: () => 'la cuenta no está en el padrón' },
	periodo_no_valido: { texto: 'Periodo no válido', explica: () => 'el pago es de un periodo que no se cobra' },
}
const SERIES = [
	{ clave: 'listos', texto: 'Listos para ficha', color: 'datoPrincipal' },
	{ clave: 'incompletos', texto: 'Válidos incompletos', color: 'datoDorado' },
	{ clave: 'no_validos', texto: 'No válidos', color: 'datoGris' },
]
const valorDe = (m, serie, dinero) => {
	const campo = dinero ? 'monto' : 'n'
	return serie === 'no_validos' ? NO_VALIDOS.reduce((s, f) => s + (m.focos[f]?.[campo] ?? 0), 0) : m.focos[serie]?.[campo] ?? 0
}

const Grafica = ({ meses, dinero, onMes }) => {
	const c = useColores()
	const nodo = useRef(null)
	const grafica = useRef(null)
	const clic = useRef(onMes)
	clic.current = onMes
	useEffect(() => {
		const g = echarts.init(nodo.current, null, { renderer: 'svg' })
		grafica.current = g
		g.on('click', (e) => clic.current?.(e.dataIndex))
		const observador = new ResizeObserver(() => g.resize())
		observador.observe(nodo.current)
		return () => { observador.disconnect(); g.dispose() }
	}, [])
	useEffect(() => {
		const formato = dinero ? pesos : numero
		const g = grafica.current
		g?.setOption({
			animation: false,
			textStyle: { fontFamily: c.fuente, color: c.texto3 },
			grid: { left: 8, right: 8, top: g.getWidth() < 380 ? 56 : 36, bottom: 4, containLabel: true },
			legend: { top: 0, left: 0, itemWidth: 12, itemHeight: 12, textStyle: { color: c.texto2, fontSize: c.letra.nota } },
			tooltip: { ...ayudaDeGrafica(c), trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: formato },
			xAxis: { type: 'category', data: meses.map((m) => mesCorto(m.mes)), axisLabel: { color: c.texto3, fontSize: c.letra.nota }, axisLine: { lineStyle: { color: c.linea } }, axisTick: { show: false } },
			yAxis: { type: 'value', minInterval: 1, splitNumber: 4, axisLabel: { color: c.texto3, fontSize: c.letra.nota, formatter: formato }, splitLine: { lineStyle: { color: c.linea } } },
			// La línea del color de la tarjeta entre segmentos los separa sin depender del color.
			series: SERIES.map((s) => ({ name: s.texto, type: 'bar', stack: 'pagos', barMaxWidth: 24, itemStyle: { color: c[s.color], borderColor: c.tarjeta, borderWidth: 1, borderRadius: c.esquinas.minima }, data: meses.map((m) => valorDe(m, s.clave, dinero) || null) })),
		}, true)
	}, [meses, dinero, c])
	return <Box ref={nodo} role="img" aria-label="Pagos por mes: listos para ficha, válidos incompletos y no válidos. Las cifras están en la tabla de al lado." sx={{ width: '100%', height: 280, cursor: onMes ? 'pointer' : 'default' }} />
}
Grafica.propTypes = { meses: PropTypes.array.isRequired, dinero: PropTypes.bool, onMes: PropTypes.func }

const PagosPorMes = ({ d, enlaces }) => {
	const dinero = d.ve_dinero
	const unMes = d.periodo.meses === 1
	const motivos = NO_VALIDOS.filter((f) => d.pagos.focos[f]?.n > 0)
	return (
		<Seccion id="pagos" titulo="Pagos válidos por mes"
			descripcion={`Válido: se pagó dentro de los ${enDias(d.dias)} siguientes a una visita. Cuentan todos los procesos del servicio.`}>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 4, alignItems: 'start' }}>
				<Grafica meses={d.por_mes} dinero={dinero} onMes={enlaces.beta ? (i) => enlaces.beta(d.por_mes[i].mes) : undefined} />
				<TableContainer sx={tablaAlLado}>
					<Table size="small" aria-label="Pagos por mes" sx={{ '& td, & th': { fontSize: letra.apoyo, px: '10px', py: '6px' }, minWidth: 420 }}>
						<TableHead><TableRow><TableCell>Mes</TableCell><TableCell sx={celda}>Válidos</TableCell>{dinero && <TableCell sx={celda}>Monto válido</TableCell>}<TableCell sx={celda}>Incompletos</TableCell><TableCell sx={celda}>No válidos</TableCell></TableRow></TableHead>
						<TableBody>
							{[...d.por_mes].reverse().map((m) => (
								<TableRow key={m.mes} hover>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{enlaces.beta && m.pagos ? <Accion onClick={() => enlaces.beta(m.mes)} aria-label={`Ver los pagos de ${nombreMes(m.mes, true)}`}>{nombreMes(m.mes)} ›</Accion> : nombreMes(m.mes)}</TableCell>
									{m.pagos ? (
										<>
											<TableCell sx={celda}>{numero(m.validos)}</TableCell>
											{dinero && <TableCell sx={celda}>{pesos(m.monto_valido)}</TableCell>}
											<TableCell sx={celda}>
												{m.focos.incompletos.n && enlaces.beta ? <Accion onClick={() => enlaces.beta(m.mes, 'incompletos')} aria-label={`Ver los ${m.focos.incompletos.n} incompletos de ${nombreMes(m.mes, true)}`}>{numero(m.focos.incompletos.n)} ›</Accion> : numero(m.focos.incompletos.n)}
											</TableCell>
											<TableCell sx={celda}>{numero(m.pagos - m.validos)}</TableCell>
										</>
									) : <TableCell colSpan={dinero ? 4 : 3} sx={{ color: colores.texto3 }}>Aún no hay pagos cargados</TableCell>}
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
			</Box>
			{motivos.length > 0 && (
				<Box sx={{ mt: 3 }}>
					<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>
						Por qué no fueron válidos {plural(d.pagos.pagos - d.pagos.validos, 'pago', 'pagos')} de {nombrePeriodo(d.periodo)}
					</Typography>
					<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
						{motivos.map((f) => (
							<Box component="li" key={f} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1, alignItems: 'center', minHeight: 32, fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>
								<Box component="span" sx={{ color: colores.tinta, fontWeight: 500 }}>{numero(d.pagos.focos[f].n)}</Box>
								<span>{MOTIVOS[f].texto}: {MOTIVOS[f].explica(d.dias)}.</span>
								{dinero && <span>{pesos(d.pagos.focos[f].monto)}</span>}
								{enlaces.beta && unMes && <Accion onClick={() => enlaces.beta(d.periodo.mes_hasta, f)} sx={{ mx: 0 }} aria-label={`Ver los pagos ${MOTIVOS[f].texto.toLowerCase()}`}>Ver ›</Accion>}
							</Box>
						))}
					</Box>
				</Box>
			)}
		</Seccion>
	)
}
PagosPorMes.propTypes = { d: PropTypes.object.isRequired, enlaces: PropTypes.object.isRequired }

export default PagosPorMes

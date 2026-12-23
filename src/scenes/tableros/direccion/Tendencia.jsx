// S08-e Tendencia: 12 meses que terminan en el del periodo, sumando las plazas con datos. Todo en pesos y en un solo eje. Un mes sin pagos
// cargados queda vacío, nunca en cero.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material'
import * as echarts from 'echarts'
import { colores } from '../../../tema/seroTheme'
import { enDias } from '../../../hooks/useDiasPagos'
import { celda, mesCorto, nombreMes, pct, pctDe, pesos } from '../gerente/comun'
import { Seccion } from '../gerente/piezas'

const series = (conComision) => [
	{ name: 'Recaudación reportada', campo: 'reportado', type: 'line', color: '#4A90C2', symbol: 'circle' },
	{ name: 'Pagos válidos', campo: 'monto_valido', type: 'line', color: colores.marino, symbol: 'rect' },
	...(conComision ? [{ name: 'Comisión estimada', campo: 'comision', type: 'bar', color: '#C9A227' }] : []),
]

// Un mes sin pagos y un mes sin porcentaje capturado no son lo mismo: el globo lo dice.
const globo = (m, conComision) => `<b style="font-weight:500">${nombreMes(m.mes, true)}</b>${!m.pagos ? '<br>Sin pagos cargados'
	: series(conComision).map((s) => `<br>${s.name}: ${m[s.campo] === null ? 'sin porcentaje capturado' : pesos(m[s.campo])}`).join('')}`

const Grafica = ({ meses, conComision }) => {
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
		grafica.current?.setOption({
			animation: false,
			textStyle: { fontFamily: "'Inter Tight', sans-serif", color: colores.texto3 },
			grid: { left: 8, right: 12, top: 56, bottom: 4, containLabel: true },
			legend: { top: 0, left: 0, itemWidth: 16, itemHeight: 10, textStyle: { color: colores.texto2, fontSize: 12 } },
			tooltip: { trigger: 'axis', axisPointer: { type: 'line' }, formatter: (l) => globo(meses[l[0].dataIndex], conComision) },
			xAxis: { type: 'category', data: meses.map((m) => mesCorto(m.mes)), axisLabel: { color: colores.texto3, fontSize: 12, hideOverlap: true }, axisLine: { lineStyle: { color: colores.linea } }, axisTick: { show: false } },
			yAxis: { type: 'value', splitNumber: 4, axisLabel: { color: colores.texto3, fontSize: 12, formatter: pesos }, splitLine: { lineStyle: { color: colores.linea } } },
			series: series(conComision).map((s) => ({
				name: s.name, type: s.type, data: meses.map((m) => m[s.campo]), itemStyle: { color: s.color, ...(s.type === 'bar' ? { borderRadius: [4, 4, 0, 0] } : { borderColor: colores.blanco, borderWidth: 2 }) },
				...(s.type === 'line' ? { lineStyle: { width: 2, color: s.color }, symbol: s.symbol, symbolSize: 10, connectNulls: false, z: 3 } : { barMaxWidth: 20 }),
			})),
		}, true)
	}, [meses, conComision])
	return <Box ref={nodo} role="img" aria-label={`Recaudación reportada${conComision ? ', pagos válidos y comisión estimada' : ' y pagos válidos'} por mes. Las cifras están en la tabla que sigue.`} sx={{ width: '100%', height: 320 }} />
}
Grafica.propTypes = { meses: PropTypes.array.isRequired, conComision: PropTypes.bool }

const Tendencia = ({ d }) => {
	const conPagos = d.por_mes.filter((m) => m.pagos)
	// Sin ningún mes con porcentaje capturado, la comisión no se dibuja: solo se dice.
	const c = d.ve_comision && conPagos.some((m) => m.comision !== null)
	const sinMes = c && conPagos.some((m) => m.comision === null)
	const nota = !d.ve_comision ? '' : !c ? ` La comisión no sale: ${d.comision_falla ? 'no se pudo leer el porcentaje' : 'no hay porcentaje capturado para estos meses'}.`
		: `${d.total.sin_porcentaje.length ? ` La comisión no incluye ${d.total.sin_porcentaje.join(', ')}: sin porcentaje capturado.` : ''}${sinMes ? ' Con —, el mes no tiene porcentaje capturado.' : ''}`
	const suma = (k) => conPagos.reduce((s, m) => s + (m[k] ?? 0), 0)
	return (
		<Seccion id="tendencia" titulo="Tendencia de 12 meses" descripcion={`Lo que reportaron las plazas y lo que fue válido, con ${enDias(d.dias)} después de la visita.${nota}`}>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 512px' }, gap: 3, alignItems: 'start' }}>
				<Grafica meses={d.por_mes} conComision={c} />
				<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: '4px' }}>
					<Table size="small" aria-label="Tendencia por mes" sx={{ '& td, & th': { fontSize: 13, px: '10px', py: '6px' }, minWidth: 440 }}>
						<TableHead><TableRow><TableCell>Mes</TableCell><TableCell sx={celda}>Reportada</TableCell><TableCell sx={celda}>Válidos</TableCell><TableCell sx={celda}>% válido</TableCell>{c && <TableCell sx={celda}>Comisión</TableCell>}</TableRow></TableHead>
						<TableBody>
							{[...d.por_mes].reverse().map((m) => (
								<TableRow key={m.mes} hover>
									<TableCell sx={{ whiteSpace: 'nowrap' }}>{mesCorto(m.mes)}</TableCell>
									{m.pagos ? (
										<><TableCell sx={celda}>{pesos(m.reportado)}</TableCell><TableCell sx={celda}>{pesos(m.monto_valido)}</TableCell><TableCell sx={celda}>{pct(pctDe(m.monto_valido, m.reportado))}</TableCell>{c && <TableCell sx={celda}>{m.comision === null ? '—' : pesos(m.comision)}</TableCell>}</>
									) : <TableCell colSpan={c ? 4 : 3} sx={{ color: colores.texto3 }}>Sin pagos cargados</TableCell>}
								</TableRow>
							))}
							{conPagos.length > 1 && (
								<TableRow sx={{ '& td': { fontWeight: 500, color: colores.tinta, borderBottom: 0 } }}>
									<TableCell>Total</TableCell><TableCell sx={celda}>{pesos(suma('reportado'))}</TableCell><TableCell sx={celda}>{pesos(suma('monto_valido'))}</TableCell><TableCell sx={celda}>{pct(pctDe(suma('monto_valido'), suma('reportado')))}</TableCell>{c && <TableCell sx={celda}>{pesos(suma('comision'))}</TableCell>}
								</TableRow>
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Box>
		</Seccion>
	)
}
Tendencia.propTypes = { d: PropTypes.object.isRequired }

export default Tendencia

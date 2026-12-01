// S05-H5.1: "Visitas por hora" (ECharts): barras de hoy contra el promedio de los últimos días hábiles, de 8 a 18 h.
// Colores de DESIGN.md: hoy marino, promedio #C9D6E8 ("nosotros vs. resto"). Se actualiza sin recrear la gráfica.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import * as echarts from 'echarts'
import { colores } from '../../../tema/seroTheme'

const VisitasPorHora = ({ datos, diasPromedio }) => {
	const nodo = useRef(null)
	const grafica = useRef(null)

	useEffect(() => {
		if (!nodo.current) return undefined
		const g = echarts.init(nodo.current, null, { renderer: 'svg' })
		grafica.current = g
		const observador = new ResizeObserver(() => g.resize())
		observador.observe(nodo.current)
		return () => {
			observador.disconnect()
			g.dispose()
			grafica.current = null
		}
	}, [])

	useEffect(() => {
		const g = grafica.current
		if (!g) return
		g.setOption({
			animation: false,
			textStyle: { fontFamily: "'Inter Tight', sans-serif", color: colores.texto3 },
			grid: { left: 40, right: 8, top: 32, bottom: 28 },
			legend: { top: 0, left: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: colores.texto2, fontSize: 12 } },
			tooltip: {
				trigger: 'axis',
				axisPointer: { type: 'shadow' },
				valueFormatter: (v) => (v === null || v === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v)),
			},
			xAxis: {
				type: 'category',
				data: datos.map((d) => `${d.hora}`),
				axisLabel: { color: colores.texto3, fontSize: 12, formatter: (v) => `${v} h` },
				axisLine: { lineStyle: { color: colores.linea } },
				axisTick: { show: false },
			},
			yAxis: { type: 'value', minInterval: 1, axisLabel: { color: colores.texto3, fontSize: 12 }, splitLine: { lineStyle: { color: colores.linea } } },
			series: [
				{
					name: 'Hoy',
					type: 'bar',
					barMaxWidth: 18,
					itemStyle: { color: colores.marino, borderRadius: [2, 2, 0, 0] },
					data: datos.map((d) => (d.futura ? null : d.hoy)),
				},
				{
					name: `Promedio de ${diasPromedio} días hábiles`,
					type: 'bar',
					barMaxWidth: 18,
					itemStyle: { color: colores.borde, borderRadius: [2, 2, 0, 0] },
					data: datos.map((d) => d.promedio),
				},
			],
		})
	}, [datos, diasPromedio])

	const total = datos.reduce((s, d) => s + (d.futura ? 0 : d.hoy), 0)
	return (
		<Box component="section" aria-labelledby="titulo-por-hora" sx={{ minWidth: 0 }}>
			<Typography id="titulo-por-hora" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 0.5 }}>
				Visitas por hora
			</Typography>
			<Typography sx={{ fontSize: 13, color: colores.texto3, mb: 1.5 }}>
				De 8 a 18 h. La hora en curso todavía no está completa.
			</Typography>
			<Box ref={nodo} role="img" aria-label={`Visitas por hora: ${total} hoy entre las 8 y las 18 h, contra el promedio de ${diasPromedio} días hábiles`} sx={{ height: 280, width: '100%' }} />
		</Box>
	)
}

VisitasPorHora.propTypes = {
	datos: PropTypes.arrayOf(PropTypes.shape({ hora: PropTypes.number, hoy: PropTypes.number, promedio: PropTypes.number, futura: PropTypes.bool })).isRequired,
	diasPromedio: PropTypes.number,
}

export default VisitasPorHora

// S05-H5.1 (ajustes 2026-12-01): visitas ACUMULADAS de hoy contra el acumulado de un día promedio (20 días hábiles),
// en bloques de 10 min de 7 a 19 h, con una frase arriba. Reemplaza "Visitas por hora".
// Colores de DESIGN.md: hoy datoPrincipal, promedio datoComparar ("nosotros vs. resto"). Se actualiza sin recrear la gráfica.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box, Typography } from '@mui/material'
import * as echarts from 'echarts'
import { colores, letra } from '../../../tema/nombres'
import useColores from '../../../tema/useColores'

const VisitasAcumuladas = ({ datos, diasPromedio, frase }) => {
	const c = useColores()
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
		const formato = (v) => (v === null || v === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(v))
		g.setOption({
			animation: false,
			textStyle: { fontFamily: c.fuente, color: c.texto3 },
			grid: { left: 44, right: 12, top: 32, bottom: 28 },
			legend: { top: 0, left: 0, itemWidth: 16, itemHeight: 2, textStyle: { color: c.texto2, fontSize: c.letra.nota } },
			tooltip: { trigger: 'axis', valueFormatter: formato },
			xAxis: {
				type: 'category',
				boundaryGap: false,
				data: datos.map((d) => d.hora),
				axisLabel: { color: c.texto3, fontSize: c.letra.nota, interval: 11 },
				axisLine: { lineStyle: { color: c.linea } },
				axisTick: { show: false },
			},
			yAxis: { type: 'value', minInterval: 1, axisLabel: { color: c.texto3, fontSize: c.letra.nota }, splitLine: { lineStyle: { color: c.linea } } },
			series: [
				{
					name: 'Hoy',
					type: 'line',
					showSymbol: false,
					lineStyle: { color: c.datoPrincipal, width: 2.5 },
					itemStyle: { color: c.datoPrincipal },
					data: datos.map((d) => d.hoy),
				},
				{
					name: `Día promedio (${diasPromedio} días hábiles)`,
					type: 'line',
					showSymbol: false,
					lineStyle: { color: c.datoComparar, width: 2 },
					itemStyle: { color: c.datoComparar },
					data: datos.map((d) => d.promedio),
				},
			],
		})
	}, [datos, diasPromedio, c])

	return (
		<Box component="section" aria-labelledby="titulo-acumulado" sx={{ minWidth: 0 }}>
			<Typography id="titulo-acumulado" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 0.5 }}>
				Visitas acumuladas
			</Typography>
			<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, mb: 1.5 }}>{frase}</Typography>
			<Box ref={nodo} role="img" aria-label={`Visitas acumuladas de hoy contra un día promedio. ${frase}`} sx={{ height: 280, width: '100%' }} />
		</Box>
	)
}

VisitasAcumuladas.propTypes = {
	datos: PropTypes.arrayOf(PropTypes.shape({ hora: PropTypes.string, hoy: PropTypes.number, promedio: PropTypes.number })).isRequired,
	diasPromedio: PropTypes.number,
	frase: PropTypes.string.isRequired,
}

export default VisitasAcumuladas

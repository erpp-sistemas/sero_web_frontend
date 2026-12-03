// S05-H5.6: gráfica de barras de ECharts para Desempeño (DESIGN.md › Gráficas: serie 1 marino; "nosotros vs. resto"
// marino vs #C9D6E8). horizontal = categorías en el eje vertical (distribuciones); si no, columnas (por día, por hora).
// serieComparar: segunda serie opcional (p. ej. el periodo anterior), en gris claro.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import * as echarts from 'echarts'
import { colores } from '../../../tema/seroTheme'

const formato = (v) => (v === null || v === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(v))

const GraficaBarras = ({ categorias, serie, nombreSerie, serieComparar, nombreComparar, horizontal = false, alto = 260, etiqueta, onClic }) => {
	const nodo = useRef(null)
	const grafica = useRef(null)
	const clic = useRef(onClic)
	clic.current = onClic

	useEffect(() => {
		if (!nodo.current) return undefined
		const g = echarts.init(nodo.current, null, { renderer: 'svg' })
		grafica.current = g
		g.on('click', (e) => clic.current?.(e.dataIndex))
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
		const ejeCategorias = {
			type: 'category',
			data: categorias,
			inverse: horizontal,
			axisLabel: {
				color: colores.texto3,
				fontSize: 12,
				width: horizontal ? 150 : undefined,
				overflow: horizontal ? 'truncate' : undefined,
				hideOverlap: !horizontal,
			},
			axisLine: { lineStyle: { color: colores.linea } },
			axisTick: { show: false },
		}
		const ejeValores = { type: 'value', minInterval: 1, axisLabel: { color: colores.texto3, fontSize: 12 }, splitLine: { lineStyle: { color: colores.linea } } }
		const series = [
			{
				name: nombreSerie,
				type: 'bar',
				barMaxWidth: horizontal ? 16 : 28,
				itemStyle: { color: colores.marino, borderRadius: 2 },
				label: horizontal ? { show: true, position: 'right', color: colores.texto2, fontSize: 12, formatter: (p) => formato(p.value) } : undefined,
				data: serie,
			},
		]
		if (serieComparar) {
			series.push({ name: nombreComparar, type: 'bar', barMaxWidth: 28, itemStyle: { color: colores.borde, borderRadius: 2 }, data: serieComparar })
		}
		g.setOption({
			animation: false,
			textStyle: { fontFamily: "'Inter Tight', sans-serif", color: colores.texto3 },
			grid: horizontal ? { left: 160, right: 48, top: 8, bottom: 8 } : { left: 44, right: 12, top: serieComparar ? 32 : 12, bottom: 28 },
			legend: serieComparar ? { top: 0, left: 0, itemWidth: 12, itemHeight: 12, textStyle: { color: colores.texto2, fontSize: 12 } } : undefined,
			tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: formato },
			xAxis: horizontal ? { ...ejeValores, show: false } : ejeCategorias,
			yAxis: horizontal ? ejeCategorias : ejeValores,
			series,
		}, true)
	}, [categorias, serie, nombreSerie, serieComparar, nombreComparar, horizontal])

	return <Box ref={nodo} role="img" aria-label={etiqueta} sx={{ width: '100%', height: alto, cursor: onClic ? 'pointer' : 'default' }} />
}

GraficaBarras.propTypes = {
	categorias: PropTypes.array.isRequired,
	serie: PropTypes.array.isRequired,
	nombreSerie: PropTypes.string,
	serieComparar: PropTypes.array,
	nombreComparar: PropTypes.string,
	horizontal: PropTypes.bool,
	alto: PropTypes.number,
	etiqueta: PropTypes.string.isRequired,
	onClic: PropTypes.func,
}

export default GraficaBarras

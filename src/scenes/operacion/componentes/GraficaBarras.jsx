// S05-H5.6: gráfica de barras de ECharts para Desempeño (DESIGN.md › Gráficas: serie 1 marino; "nosotros vs. resto"
// datoPrincipal vs datoGris, 3:1). horizontal = categorías en el eje vertical (distribuciones); si no, columnas (por día, por hora).
// serieComparar: segunda serie opcional (p. ej. el periodo anterior), en gris.
import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import * as echarts from 'echarts'
import useColores from '../../../tema/useColores'
import { ayudaDeGrafica } from '../../../components/piezas/graficas'

const formato = (v) => (v === null || v === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(v))

const GraficaBarras = ({ categorias, serie, nombreSerie, serieComparar, nombreComparar, horizontal = false, alto = 260, etiqueta, onClic }) => {
	const c = useColores()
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
				color: c.texto3,
				fontSize: c.letra.nota,
				width: horizontal ? 150 : undefined,
				overflow: horizontal ? 'truncate' : undefined,
				hideOverlap: !horizontal,
			},
			axisLine: { lineStyle: { color: c.linea } },
			axisTick: { show: false },
		}
		const ejeValores = { type: 'value', minInterval: 1, axisLabel: { color: c.texto3, fontSize: c.letra.nota }, splitLine: { lineStyle: { color: c.linea } } }
		const series = [
			{
				name: nombreSerie,
				type: 'bar',
				barMaxWidth: horizontal ? 16 : 28,
				itemStyle: { color: c.datoPrincipal, borderRadius: c.esquinas.minima },
				label: horizontal ? { show: true, position: 'right', color: c.texto2, fontSize: c.letra.nota, formatter: (p) => formato(p.value) } : undefined,
				data: serie,
			},
		]
		if (serieComparar) {
			series.push({ name: nombreComparar, type: 'bar', barMaxWidth: 28, itemStyle: { color: c.datoGris, borderRadius: c.esquinas.minima }, data: serieComparar })
		}
		g.setOption({
			animation: false,
			textStyle: { fontFamily: c.fuente, color: c.texto3 },
			// en teléfono la leyenda ocupa dos renglones
			grid: horizontal ? { left: 160, right: 48, top: 8, bottom: 8 } : { left: 44, right: 12, top: serieComparar ? (g.getWidth() < 380 ? 54 : 32) : 12, bottom: 28 },
			legend: serieComparar ? { top: 0, left: 0, itemWidth: 12, itemHeight: 12, textStyle: { color: c.texto2, fontSize: c.letra.nota } } : undefined,
			tooltip: { ...ayudaDeGrafica(c), trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: formato },
			xAxis: horizontal ? { ...ejeValores, show: false } : ejeCategorias,
			yAxis: horizontal ? ejeCategorias : ejeValores,
			series,
		}, true)
	}, [categorias, serie, nombreSerie, serieComparar, nombreComparar, horizontal, c])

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

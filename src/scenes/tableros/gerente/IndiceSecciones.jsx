// S08 Índice fijo del tablero: queda pegado debajo de la barra superior, lleva a cada sección y marca en cuál se está.
// Lo que se desplaza es main.content (regla de la barra superior en DESIGN.md), por eso basta position: sticky.
import { useEffect, useState } from 'react'
import { Box, ButtonBase } from '@mui/material'
import { areaDePagina } from '../../../hooks/volverTablero'
import { colores } from '../../../tema/seroTheme'

import { ALTO_INDICE, irASeccion } from './comun'

const SECCIONES = [['que-hacer', 'Qué hacer'], ['pagos', 'Pagos'], ['gente', 'Gente'], ['territorio', 'Territorio'], ['evidencia', 'Evidencia']]
const IndiceSecciones = () => {
	const [actual, setActual] = useState(SECCIONES[0][0])
	useEffect(() => {
		const area = areaDePagina()
		if (!area) return undefined
		let cuadro = 0
		const revisar = () => {
			cuadro = 0
			// La sección actual es la última cuyo inicio ya pasó por debajo del índice; al llegar al fondo, la última.
			const linea = area.getBoundingClientRect().top + ALTO_INDICE + 24
			let id = SECCIONES[0][0]
			for (const [s] of SECCIONES) { const n = document.getElementById(s); if (n && n.getBoundingClientRect().top <= linea) id = s }
			if (area.scrollTop > 0 && area.scrollTop + area.clientHeight >= area.scrollHeight - 2) id = SECCIONES[SECCIONES.length - 1][0]
			setActual(id)
		}
		const pedir = () => { if (!cuadro) cuadro = requestAnimationFrame(revisar) }
		area.addEventListener('scroll', pedir, { passive: true })
		// Las secciones cargan por separado y cambian de alto.
		const observador = new ResizeObserver(pedir)
		if (area.firstElementChild) observador.observe(area.firstElementChild)
		pedir()
		return () => { area.removeEventListener('scroll', pedir); observador.disconnect(); cancelAnimationFrame(cuadro) }
	}, [])
	return (
		<Box component="nav" aria-label="Secciones del tablero"
			sx={{ position: 'sticky', top: 0, zIndex: 20, bgcolor: colores.blanco, borderBottom: `1px solid ${colores.linea}`, mx: { xs: -2, md: -4 }, px: { xs: 1, md: 4 }, mb: 3, display: 'flex', justifyContent: { xs: 'space-between', sm: 'flex-start' }, gap: { sm: 1 }, overflowX: 'auto' }}>
			{SECCIONES.map(([id, texto]) => (
				<ButtonBase key={id} onClick={() => irASeccion(id)} aria-current={actual === id ? 'true' : undefined}
					sx={{ height: ALTO_INDICE - 1, px: { xs: 0.75, sm: 1.5 }, fontSize: { xs: 13, sm: 14 }, whiteSpace: 'nowrap', fontWeight: actual === id ? 500 : 400, color: actual === id ? colores.tinta : colores.texto2, borderBottom: `2px solid ${actual === id ? colores.marino : 'transparent'}`, '&:hover': { bgcolor: colores.banda }, '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${colores.marino}` } }}>
					{texto}
				</ButtonBase>
			))}
		</Box>
	)
}

export default IndiceSecciones

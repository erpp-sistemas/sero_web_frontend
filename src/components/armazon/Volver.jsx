// Regla general (DESIGN.md › Camino de vuelta, hooks/camino.js): arriba de la pantalla, "‹ Volver a <de dónde vienes>". Lo pone el
// armazón para todas las pantallas con nombre; regresa en el historial del navegador y repone la altura de la página.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, ButtonBase } from '@mui/material'
import { colores, esquinas, letra } from '../../tema/nombres'
import { areaDePagina, guardarCamino, leerCamino, nombreDePantalla, pasoActual, registrar } from '../../hooks/camino'
import useAnterior from '../../hooks/useAnterior'

// Lleva la página a la altura guardada cuando ya hay contenido suficiente (las pantallas cargan después). Si la persona se mueve
// sola, se deja en paz. Devuelve cómo detenerlo.
const reponer = (area, y, alTerminar) => {
	const eventos = ['wheel', 'touchstart', 'keydown', 'mousedown']
	let puesto = 0
	const parar = () => {
		clearInterval(reloj)
		eventos.forEach((e) => window.removeEventListener(e, parar))
		alTerminar()
	}
	const inicio = Date.now()
	const reloj = setInterval(() => {
		const llega = area.scrollHeight - area.clientHeight >= y
		if (llega || Date.now() - inicio > 15000) area.scrollTop = y
		if (llega && !puesto) puesto = Date.now()
		// Lo que termine de cargar arriba todavía puede moverla: se insiste un momento.
		if ((puesto && Date.now() - puesto > 800) || Date.now() - inicio > 15000) parar()
	}, 100)
	eventos.forEach((e) => window.addEventListener(e, parar, { passive: true }))
	return parar
}

const Volver = () => {
	const location = useLocation()
	const navigate = useNavigate()
	const { anterior, tipo } = useAnterior()
	const paso = useRef(0)
	const detener = useRef(null)
	const reponiendo = useRef(false)

	useLayoutEffect(() => {
		const idx = pasoActual()
		const antes = leerCamino()
		const vuelve = tipo === 'POP' && antes[idx]?.pathname === location.pathname
		const otraPantalla = antes[paso.current]?.pathname !== location.pathname
		if (tipo !== 'REPLACE') detener.current?.()
		guardarCamino(registrar(antes, idx, { pathname: location.pathname, tipo, desdeMenu: location.state?.desdeMenu, capa: location.state?.capa }))
		paso.current = idx
		const area = areaDePagina()
		if (!area) return
		if (vuelve && antes[idx].y > 0) {
			reponiendo.current = true
			detener.current = reponer(area, antes[idx].y, () => { reponiendo.current = false; detener.current = null })
		} else if (tipo === 'PUSH' && otraPantalla) area.scrollTop = 0
	}, [location.key]) // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		const area = areaDePagina()
		if (!area) return undefined
		const anotar = () => {
			if (reponiendo.current) return
			const camino = leerCamino()
			if (!camino[paso.current]) return
			camino[paso.current].y = Math.round(area.scrollTop)
			guardarCamino(camino)
		}
		area.addEventListener('scroll', anotar, { passive: true })
		return () => { area.removeEventListener('scroll', anotar); detener.current?.() }
	}, [])

	if (!nombreDePantalla(location.pathname)) return null
	// En la ficha de una cuenta siempre hay regreso: si se entró directo, a la búsqueda de cuentas.
	const enFicha = location.pathname.startsWith('/cuenta/')
	let destino = null
	if (anterior && (anterior.nombre || enFicha)) destino = { texto: `Volver ${anterior.nombre ?? ''}`.trim(), ir: () => navigate(anterior.delta) }
	else if (enFicha) destino = { texto: 'Volver a la búsqueda de cuentas', ir: () => navigate('/cuenta') }
	if (!destino) return null
	return (
		<Box component="nav" aria-label="Regresar" sx={{ maxWidth: 1320, mx: 'auto', px: { xs: 2, md: 4 }, pt: 1, bgcolor: colores.lienzo }}>
			<ButtonBase onClick={destino.ir} sx={{ color: colores.accion, fontSize: letra.cuerpo, fontWeight: 500, minHeight: 32, px: 1, mx: -1, borderRadius: esquinas.control, textAlign: 'left', '&:hover': { textDecoration: 'underline', bgcolor: colores.banda } }}>
				‹ {destino.texto}
			</ButtonBase>
		</Box>
	)
}

export default Volver

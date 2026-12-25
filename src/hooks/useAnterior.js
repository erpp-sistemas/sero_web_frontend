// De qué pantalla se vino (hooks/camino.js). Sirve al botón "‹ Volver a…" y a una pantalla que no quiera repetirlo con un botón suyo.
import { useLocation, useNavigationType } from 'react-router-dom'
import { anteriorDe, leerCamino, pasoActual, registrar } from './camino'

const useAnterior = () => {
	const { pathname, state } = useLocation()
	const tipo = useNavigationType()
	const idx = pasoActual()
	return { tipo, anterior: anteriorDe(registrar(leerCamino(), idx, { pathname, tipo, desdeMenu: state?.desdeMenu }), idx) }
}

export default useAnterior

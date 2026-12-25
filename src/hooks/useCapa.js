// Regla general (DESIGN.md › Camino de vuelta): con un panel o el visor de fotos abiertos, Atrás (botón del navegador o gesto del
// teléfono) lo cierra y deja en la misma pantalla; un segundo Atrás ya regresa. Al abrirse se agrega un paso al historial con la
// misma dirección; volver de ese paso es cerrar. Cerrar con la X o Escape regresa por el mismo camino, así no queda un paso de más.
import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { leerCamino, pasoActual } from './camino'

const tomados = new Set() // pasos que ya tienen su panel montado (un visor abierto sobre un panel usa otro)

// El paso actual es de un panel: recién agregado (estado) o anotado antes (la pantalla pudo ajustar la dirección después).
const esCapa = (idx) => Boolean((window.history.state?.idx === idx && window.history.state.usr?.capa) || leerCamino()[idx]?.capa)

// activa: el panel está abierto. onCerrar: lo cierra (quita su estado). antesDeCerrar: false = todavía no (algo sin enviar).
const useCapa = (activa, onCerrar, antesDeCerrar) => {
	const location = useLocation()
	const tipo = useNavigationType()
	const navigate = useNavigate()
	const ahora = useRef({})
	ahora.current = { location, navigate, onCerrar, antesDeCerrar }
	const mio = useRef(null) // { paso, pathname }
	const aprobado = useRef(false) // ya se preguntó: al volver no se pregunta otra vez

	useEffect(() => {
		if (!activa) return undefined
		let paso = pasoActual()
		const { location: l, navigate: ir } = ahora.current
		if (!esCapa(paso) || tomados.has(paso)) {
			ir({ pathname: l.pathname, search: l.search, hash: l.hash }, { state: { ...l.state, capa: true } })
			paso += 1
		}
		tomados.add(paso)
		mio.current = { paso, pathname: l.pathname }
		return () => {
			tomados.delete(paso)
			mio.current = null
			// Si lo cerró el código (no Atrás ni otro enlace), se quita su paso y la dirección queda como se dejó.
			setTimeout(() => {
				if (tomados.has(paso) || pasoActual() !== paso || !esCapa(paso) || window.location.pathname !== l.pathname) return
				const aqui = `${window.location.pathname}${window.location.search}`
				window.addEventListener('popstate', () => ahora.current.navigate(aqui, { replace: true }), { once: true })
				window.history.back()
			}, 0)
		}
	}, [activa])

	useEffect(() => {
		const capa = mio.current
		if (!capa || tipo !== 'POP' || location.pathname !== capa.pathname || pasoActual() >= capa.paso) return
		const { antesDeCerrar: preguntar, onCerrar: cerrar, navigate: ir } = ahora.current
		if (!aprobado.current && preguntar && !preguntar()) {
			ir(1) // se queda abierto: se repone su paso
			return
		}
		aprobado.current = false
		cerrar()
	}, [location.key]) // eslint-disable-line react-hooks/exhaustive-deps

	return useCallback((opciones) => {
		const { antesDeCerrar: preguntar, onCerrar: cerrar } = ahora.current
		if (!opciones?.sinPreguntar && preguntar && !preguntar()) return
		if (mio.current && pasoActual() === mio.current.paso) {
			aprobado.current = true
			window.history.back()
		} else cerrar()
	}, [])
}

export default useCapa

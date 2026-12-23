// S08: lleva la página a donde debe abrir. y = la posición guardada al salir por un enlace (?y=); seccion = la sección a la que apunta un enlace
// de otro tablero (?seccion=). Espera a que haya alto suficiente y sigue acomodando mientras carga lo de arriba; si la persona ya se mueve
// sola, se deja en paz. quitar() borra el parámetro de la dirección: solo se usa una vez.
import { useEffect, useRef } from 'react'
import { areaDePagina } from '../../hooks/volverTablero'

const useRegresarA = ({ y = 0, seccion = '', margen = 0 }, quitar) => {
	const caja = useRef(null)
	useEffect(() => {
		const area = areaDePagina()
		if ((!y && !seccion) || !area || !caja.current) return undefined
		const eventos = ['wheel', 'touchstart', 'keydown', 'mousedown']
		let fin = null
		const destino = () => {
			const maximo = area.scrollHeight - area.clientHeight
			if (y) return maximo < y ? null : y
			const n = document.getElementById(seccion)
			return n ? Math.min(maximo, Math.max(0, area.scrollTop + n.getBoundingClientRect().top - area.getBoundingClientRect().top - margen)) : null
		}
		const soltar = () => { observador.disconnect(); clearTimeout(limite); clearTimeout(fin); eventos.forEach((e) => window.removeEventListener(e, terminar)) }
		const terminar = () => { soltar(); quitar() }
		const intentar = () => {
			const d = destino()
			if (d === null) return
			area.scrollTop = d
			clearTimeout(fin)
			fin = setTimeout(terminar, y ? 700 : 2500) // lo que termine de cargar arriba todavía puede moverla
		}
		const observador = new ResizeObserver(intentar)
		const limite = setTimeout(terminar, 20000)
		observador.observe(caja.current)
		eventos.forEach((e) => window.addEventListener(e, terminar, { passive: true }))
		intentar()
		return soltar
	}, [y, seccion]) // eslint-disable-line react-hooks/exhaustive-deps
	return caja
}

export default useRegresarA

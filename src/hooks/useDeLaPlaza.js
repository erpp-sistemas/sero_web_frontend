// Lo abierto en una pantalla (una cuenta, una prueba, un movimiento) es de una plaza y un servicio. La dirección lo anota en
// ?de=plaza-servicio; si el selector dice otra cosa (se cambió, se volvió con Atrás o es un enlace viejo), lo abierto no se carga:
// la pantalla regresa a su inicio. Nunca se busca lo mismo en la plaza nueva.
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

export const deLaPlaza = (ctx) => `${ctx.idPlaza}-${ctx.idServicio}`
export const esDeOtra = (de, ctx) => Boolean(ctx && de && de !== deLaPlaza(ctx))
// La dirección con su plaza anotada, o null si no hay que tocarla. siempre = la pantalla ya muestra algo aunque no traiga datos.
export const conSuPlaza = (search, ctx, siempre = false) => {
	const p = new URLSearchParams(search)
	if (!ctx || p.has('de') || (!siempre && !p.toString())) return null
	p.set('de', deLaPlaza(ctx))
	return `?${p}`
}

// ctx = { idPlaza, idServicio }, o null mientras no se sabe. Devuelve true si la dirección es de otra plaza o servicio.
const useDeLaPlaza = (ctx, { siempre = false } = {}) => {
	const [busqueda] = useSearchParams()
	const navigate = useNavigate()
	const clave = ctx ? deLaPlaza(ctx) : null
	const deOtra = esDeOtra(busqueda.get('de'), ctx)
	useEffect(() => {
		// De otra plaza: la pantalla ya está redirigiendo, aquí no se escribe nada (volvería a abrir lo que se cerró).
		if (deOtra) return
		// Se lee la dirección de este momento (un panel pudo agregar su paso antes) y se conserva su estado.
		const search = conSuPlaza(window.location.search, ctx, siempre)
		if (search) navigate({ pathname: window.location.pathname, search }, { replace: true, state: window.history.state?.usr })
	}, [busqueda, clave]) // eslint-disable-line react-hooks/exhaustive-deps
	return deOtra
}

export default useDeLaPlaza

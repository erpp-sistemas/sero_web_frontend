// S21: lo que la ayuda busca en la pantalla. Solo mira y acomoda la vista: nunca hace clic, escribe ni guarda.
import { marcoDe } from './reglas'

const elementoDe = (marca) => document.querySelector(`main [data-ayuda="${marca}"]`)
export const enPantalla = (marca) => {
	const r = elementoDe(marca)?.getBoundingClientRect()
	return Boolean(r && r.width && r.height)
}
export const cargando = () => Boolean(document.querySelector('main .MuiSkeleton-root'))
export const algoAbierto = () => Boolean(document.querySelector('.MuiModal-root:not(.MuiModal-hidden)'))

// El índice fijo de secciones de los tableros se queda pegado arriba y tapa lo que pasa por debajo.
const indiceFijo = (zona) => {
	const nav = zona.querySelector('nav')
	return nav && getComputedStyle(nav).position === 'sticky' ? nav : null
}

// Lleva el control a la vista: en teléfono arriba (la tarjeta va abajo); en pantalla ancha, a un tercio.
export const acomodar = (marca, movil) => {
	const el = elementoDe(marca)
	const zona = el?.closest('main')
	if (!zona) return
	const z = zona.getBoundingClientRect()
	const r = el.getBoundingClientRect()
	const tapa = indiceFijo(zona)?.offsetHeight ?? 0
	const aire = Math.max(movil || r.height > z.height / 2 ? 20 : (z.height - r.height) / 3, tapa ? tapa + 12 : 0)
	zona.scrollTop += r.top - z.top - aire
}
export const marcoEnPantalla = (marca, movil) => {
	const el = elementoDe(marca)
	if (!el) return null
	const main = el.closest('main')
	const z = main.getBoundingClientRect()
	// Si el índice ya está pegado arriba, el marco empieza debajo de él.
	const nav = indiceFijo(main)?.getBoundingClientRect()
	const tapa = nav && nav.top - z.top < 2 ? nav.height : 0
	return marcoDe(el.getBoundingClientRect(), { top: z.top + tapa, left: z.left, width: z.width, height: z.height - tapa }, z.height * (movil ? 0.4 : 0.5))
}

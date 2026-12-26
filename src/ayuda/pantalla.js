// S21: lo que la ayuda busca en la pantalla. Solo mira y acomoda la vista: nunca hace clic, escribe ni guarda.
import { marcoDe } from './reglas'

const elementoDe = (marca) => document.querySelector(`main [data-ayuda="${marca}"]`)
export const enPantalla = (marca) => {
	const r = elementoDe(marca)?.getBoundingClientRect()
	return Boolean(r && r.width && r.height)
}
export const cargando = () => Boolean(document.querySelector('main .MuiSkeleton-root'))
export const algoAbierto = () => Boolean(document.querySelector('.MuiModal-root:not(.MuiModal-hidden)'))

// Lleva el control a la vista: en teléfono arriba (la tarjeta va abajo); en pantalla ancha, a un tercio.
export const acomodar = (marca, movil) => {
	const el = elementoDe(marca)
	const zona = el?.closest('main')
	if (!zona) return
	const z = zona.getBoundingClientRect()
	const r = el.getBoundingClientRect()
	const aire = movil || r.height > z.height / 2 ? 20 : (z.height - r.height) / 3
	zona.scrollTop += r.top - z.top - aire
}
export const marcoEnPantalla = (marca, movil) => {
	const el = elementoDe(marca)
	if (!el) return null
	const zona = el.closest('main').getBoundingClientRect()
	return marcoDe(el.getBoundingClientRect(), zona, zona.height * (movil ? 0.4 : 0.5))
}

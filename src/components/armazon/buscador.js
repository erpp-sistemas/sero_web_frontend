// S13-2b: reglas de Ctrl+K que no dibujan nada (las revisa tests/buscador.test.mjs).
import { esPregunta } from '../../ayuda/buscar.js'

export const MINIMO_CUENTA = 4
export const ESPERA_MS = 300

const normalizar = (texto) => String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const rutaLimpia = (ruta) => (ruta.startsWith('/') ? ruta : `/${ruta}`)

// --- Pantallas: las del menú de la persona, agrupadas por su sección y en el orden del menú. Con texto, primero lo que empieza así.
const rango = (pantalla, buscado, palabras) => {
	const nombre = normalizar(pantalla.nombre)
	if (nombre.startsWith(buscado)) return 0
	if (palabras.every((p) => nombre.split(/\s+/).some((n) => n.startsWith(p)))) return 1
	if (palabras.every((p) => nombre.includes(p))) return 2
	return palabras.every((p) => `${nombre} ${normalizar(pantalla.grupo)}`.includes(p)) ? 3 : null
}
export const agruparPantallas = (pantallas, texto = '') => {
	const buscado = normalizar(texto)
	const palabras = buscado.split(/\s+/)
	const grupos = new Map()
	for (const p of pantallas) {
		if (!p.ruta || p.ruta === '#') continue
		const r = buscado ? rango(p, buscado, palabras) : 0
		if (r === null) continue
		const g = grupos.get(p.grupo) ?? { nombre: p.grupo, mejor: r, items: [] }
		g.mejor = Math.min(g.mejor, r)
		g.items.push({ ...p, r })
		grupos.set(p.grupo, g)
	}
	const lista = [...grupos.values()]
	if (buscado) {
		lista.sort((a, b) => a.mejor - b.mejor)
		for (const g of lista) g.items.sort((a, b) => a.r - b.r)
	}
	return lista.map(({ nombre, items }) => ({ nombre, items: items.map(({ r, ...p }) => p) })) // eslint-disable-line no-unused-vars
}

// S19: abrir Ctrl+K desde un botón (en teléfono no hay teclado).
export const EVENTO_ABRIR = 'sero:abrir-buscador'
export const abrirBuscador = () => window.dispatchEvent(new Event(EVENTO_ABRIR))

// --- Pantallas recientes, por persona y en este navegador. Solo la ruta de la pantalla: nunca una cuenta.
const GUARDADAS = 6
export const MAX_RECIENTES = 5
const claveDe = (idUsuario) => `sero.buscador.recientes.${idUsuario}`
export const leerRecientes = (idUsuario) => {
	try {
		const lista = JSON.parse(localStorage.getItem(claveDe(idUsuario)) ?? '[]')
		return Array.isArray(lista) ? lista.filter((r) => typeof r === 'string') : []
	} catch {
		return []
	}
}
const pantallaDe = (pantallas, ruta) => pantallas.find((p) => p.ruta && p.ruta !== '#' && rutaLimpia(p.ruta).split('?')[0] === ruta)
export const recordarPantalla = (idUsuario, pantallas, ruta) => {
	if (!idUsuario || !pantallaDe(pantallas, ruta)) return
	const lista = [ruta, ...leerRecientes(idUsuario).filter((r) => r !== ruta)].slice(0, GUARDADAS)
	try {
		localStorage.setItem(claveDe(idUsuario), JSON.stringify(lista))
	} catch {
		/* sin almacenamiento local: solo no se recuerda */
	}
}
// Solo las que la persona sigue viendo en su menú, sin la pantalla en la que está.
export const pantallasRecientes = (idUsuario, pantallas, actual) =>
	leerRecientes(idUsuario).filter((r) => r !== actual).map((r) => pantallaDe(pantallas, r)).filter(Boolean).slice(0, MAX_RECIENTES)

// --- Cuentas
// Los destinos, en orden, con el permiso que pide cada uno (el servidor lo vuelve a revisar). S16: a quien ve la ficha, el servidor
// le manda solo ese destino; los demás quedan como accesos dentro de ella.
export const DESTINOS = [
	{ clave: 'ficha', texto: 'Ficha', permiso: ['cuenta_beta', 'read'] },
	{ clave: 'fotos', texto: 'Fotos', permiso: ['operacion_fotos', 'read'] },
	{ clave: 'posicion', texto: 'Posición', permiso: ['predio_posicion', 'read'] },
	{ clave: 'pagos', texto: 'Pagos válidos (beta)', permiso: ['pagos_validos_beta', 'read'] },
]
// Una cuenta siempre lleva algún número: "usuarios" no se busca como cuenta. null = no se busca; 'corto' = faltan caracteres.
// S21-c: tampoco una pregunta ("cómo asigno 20 cuentas") ni una frase: varias palabras con alguna de cuatro letras o más.
const esFrase = (t) => esPregunta(t) || (/\s/.test(t) && t.split(/\s+/).some((p) => /^\p{L}{4,}[.,;:!]*$/u.test(p)))
export const textoDeCuenta = (texto) => {
	const t = String(texto || '').trim()
	if (!/\d/.test(t) || t.length > 50 || esFrase(t)) return null
	return t.length < MINIMO_CUENTA ? 'corto' : t
}
// Mientras llega la respuesta se dejan las cuentas de la anterior que siguen empezando así.
export const siguenIgual = (cuentas, texto) => cuentas.filter((c) => c.cuenta.toUpperCase().startsWith(texto.toUpperCase()))

export const rutaDeCuenta = (destino, { cuenta, idPlaza, idServicio, procesos, periodo, abierta }) => {
	if (destino === 'ficha') return `/cuenta/${encodeURIComponent(cuenta)}`
	if (destino === 'fotos') return `/operacion/fotos?${new URLSearchParams({ cuenta })}`
	if (destino === 'posicion') return `/operacion/posiciones?${new URLSearchParams({ vista: 'buscar', cuenta })}`
	// Pagos válidos (beta): si ya hay un cálculo de la misma plaza en pantalla, se busca ahí; si no, el último mes con pagos cargados.
	const suyo = new URLSearchParams(abierta ?? '')
	const mismo = suyo.get('desde') && suyo.get('procesos') && suyo.get('plaza') === String(idPlaza) && suyo.get('servicio') === String(idServicio)
	const p = new URLSearchParams({ plaza: String(idPlaza), servicio: String(idServicio) })
	if (mismo) for (const k of ['desde', 'hasta', 'dias', 'procesos']) { if (suyo.get(k)) p.set(k, suyo.get(k)) }
	else if (periodo && procesos.length) {
		p.set('desde', periodo.desde)
		p.set('hasta', periodo.hasta)
		p.set('procesos', [...procesos].sort((a, b) => a - b).join(','))
	}
	p.set('foco', 'todos')
	p.set('q', cuenta)
	return `/pagos-validos-beta?${p}`
}

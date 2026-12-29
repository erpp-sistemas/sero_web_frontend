// S21-c: reglas de la ayuda en Ctrl+K. No dibujan nada y todo pasa en el navegador (las revisa tests/ayuda-buscar.test.mjs).

import { leToca } from './reglas.js'

export const MAXIMO = 3
const normalizar = (texto) => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const sueltas = (texto) => normalizar(texto).split(/[^a-z0-9]+/).filter(Boolean)

// ¿Parece pregunta? Entonces la ayuda va arriba y no se busca como cuenta.
const PREGUNTA = /(^| )(como|donde|quien|quienes|cuando|cuanto|cuantos|cuantas|por que|para que|que hago|puedo|hago|se puede|quiero|necesito|me equivoque)( |$)/
export const esPregunta = (texto) => /[¿?]/.test(String(texto ?? '')) || PREGUNTA.test(sueltas(texto).join(' '))

// Palabras que no distinguen una tarea de otra.
const VACIAS = new Set(('como donde quien quienes cuando cuanto cuantos cuantas que puedo puede se hago hacer debo quiero necesito un una unos unas uno el la los las '
	+ 'a al de del mi mis me tu tus su sus para en con por lo le les y o es esta estan hay ya no si otro otra otros otras funciona funcionan sirve usa usar uso ayuda').split(' '))

// La raíz de una palabra: "asigno", "asignar", "asigné" y "asignación" son la misma.
const APARTE = { dar: 'dar', doy: 'dar', da: 'dar', das: 'dar', darle: 'dar', darles: 'dar', ver: 'ver', veo: 'ver', verlo: 'ver', verlas: 'ver', verlos: 'ver', leer: 'leer', leo: 'leer', lee: 'leer', leerlo: 'leer' }
const CAMBIAN = { muev: 'mov', tien: 'ten', teng: 'ten', deshag: 'deshac', deshic: 'deshac', equivoqu: 'equivoc', pong: 'pon', regres: 'volv', vuelv: 'volv', cierr: 'cerr' }
const TERMINACIONES = ['amiento', 'imiento', 'acion', 'icion', 'iendo', 'ando', 'ado', 'ada', 'ido', 'ida', 'ar', 'er', 'ir', 'an', 'en', 'a', 'e', 'o', 'i']
export const raiz = (palabra) => {
	if (APARTE[palabra]) return APARTE[palabra]
	let p = palabra.replace(/(ar|er|ir)(me|te|se|lo|la|le|nos|los|las|les|selas|selos)$/, '$1')
	if (p.length > 4 && /[^aeiou]es$/.test(p)) p = p.slice(0, -2)
	else if (p.length > 3 && p.endsWith('s')) p = p.slice(0, -1)
	const fin = TERMINACIONES.find((t) => p.length - t.length >= 3 && p.endsWith(t))
	const r = fin ? p.slice(0, -fin.length) : p
	return CAMBIAN[r] ?? r
}
const conPeso = (texto) => sueltas(texto).filter((p) => !VACIAS.has(p) && !/^\d+$/.test(p))

// Las tareas que esta persona puede hacer, de los módulos que puede ver. contenidos: { asignacion: {...} }
export const indiceDe = (modulos, contenidos, tiene) => modulos.filter((m) => tiene(m.permiso) && contenidos[m.modulo]).flatMap((m) =>
	contenidos[m.modulo].tareas.filter((t) => leToca(t, tiene)).map((t) => {
		const frases = [t.titulo, ...t.preguntas].map((f) => conPeso(f).map((p) => ({ palabra: p, raiz: raiz(p) })))
		return { modulo: m.modulo, nombre: m.nombre, tarea: t.clave, titulo: t.titulo, frases }
	}))

// Lo que se escribe: la última palabra puede estar a medias ("asig").
const esLaMisma = (buscada, p) => p.raiz === buscada.raiz || (buscada.aMedias && (p.palabra.startsWith(buscada.palabra) || p.raiz.startsWith(buscada.raiz)))

// ¿Hay algo que buscar? Con solo "cómo" todavía no.
const buscadas = (texto) => {
	const todas = sueltas(texto)
	const ultimaAbierta = !/[\s?!.,]$/.test(String(texto))
	return conPeso(texto).map((palabra) => ({ palabra, raiz: raiz(palabra), aMedias: ultimaAbierta && palabra === todas.at(-1) }))
		.filter((b) => b.palabra.length >= 3 || APARTE[b.palabra])
}
export const hayQueBuscar = (texto) => buscadas(texto).length > 0

// Las mejores tareas para lo escrito. Cada palabra pesa más mientras menos tareas la tengan; las que no están en ninguna pesan 1.
// Solo se ofrece una tarea si tiene más de la mitad de ese peso: así "borro una foto" no contesta con "borrar asignación".
export const buscarAyuda = (indice, texto, maximo = MAXIMO) => {
	const pedidas = buscadas(texto)
	if (!pedidas.length) return []
	const tiene = (frase, b) => frase.some((p) => esLaMisma(b, p))
	const enTarea = (t, b) => t.frases.some((f) => tiene(f, b))
	const peso = pedidas.map((b) => 1 / Math.max(1, indice.filter((t) => enTarea(t, b)).length))
	return indice.map((t, orden) => {
		const acierta = pedidas.map((b) => enTarea(t, b))
		const suyo = acierta.reduce((n, si, i) => n + (si ? peso[i] : 0), 0)
		const cubierto = suyo / (suyo + acierta.filter((si) => !si).length)
		if (!(cubierto > 0.5)) return null
		// Entre las que alcanzan: la que lo dice junto en una misma frase, más si es su título y más si es lo primero que dice (su verbo).
		const esSuVerbo = t.frases[0][0] && pedidas.some((b) => esLaMisma(b, t.frases[0][0]))
		const enFrase = Math.max(...t.frases.map((f, n) => {
			if (!f.length) return 0
			const juntas = pedidas.filter((b) => tiene(f, b))
			const parte = juntas.reduce((x, b) => x + peso[pedidas.indexOf(b)], 0) / peso.reduce((x, y) => x + y, 0)
			return parte + 0.5 * (juntas.length / f.length) + (n === 0 && juntas.length ? 0.2 : 0)
		}))
		// Para desempatar: la palabra tal cual se escribió ("días" del tablero no es "Tu día").
		const talCual = pedidas.filter((b) => t.frases.some((f) => f.some((p) => p.palabra === b.palabra))).length
		return { ...t, puntos: cubierto + enFrase + (esSuVerbo ? 0.3 : 0) + 0.01 * talCual, orden }
	}).filter(Boolean).sort((a, b) => b.puntos - a.puntos || a.orden - b.orden).slice(0, maximo)
		.map(({ modulo, nombre, tarea, titulo }) => ({ modulo, nombre, tarea, titulo }))
}

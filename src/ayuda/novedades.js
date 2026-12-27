// S21-c: "Novedades" dentro de "Avisos de SERO". Viven aquí y salen junto con el cambio que anuncian.
// A quién: a quien puede ver el módulo y ya lo había usado (quien no lo conoce recibe el recorrido). Nunca como notificación del navegador.
// Cuánto: suma al número de la campana hasta que se lee; a los 14 días de `fecha` se retira sola. Al publicar, `fecha` es el día que sale.
// El texto lo aprueba el usuario. tarea: opcional, para abrir el panel con esa respuesta. No cambiar una `clave` ya publicada.

export const DIAS = 14
export const NOVEDADES = [
	{
		clave: 'ayuda-asignacion', modulo: 'asignacion', fecha: '2026-12-26',
		titulo: 'Asignación ya tiene ayuda',
		texto: 'Toca ? junto a la campana: explica cada tarea paso a paso, con imágenes.',
	},
]

// Regla 11: "hoy" es el de México.
export const hoyEnMexico = (ahora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(ahora)
export const vigente = (n, hoy) => (Date.parse(hoy) - Date.parse(n.fecha)) / 86400000 < DIAS

export const claveLeida = (n) => `novedad:${n.clave}`
// Se anota a quien conoce el módulo con la novedad ya publicada: para él no es nueva.
export const claveNoAplica = (n) => `novedad:${n.clave}-no-aplica`

// Las que ve esta persona: [{ ...novedad, nombre, leida }]. estado: lo de /me/ayuda (null = no se supo: ninguna).
// Ya lo había usado = contestó su recorrido; a quien pidió no ver recorridos, basta con que lo tenga entre sus pantallas recientes.
export const novedadesDe = ({ novedades = NOVEDADES, modulos, tiene, estado, recientes, hoy }) => {
	if (!estado) return []
	return novedades.flatMap((n) => {
		const m = modulos.find((x) => x.modulo === n.modulo)
		if (!m || !tiene(m.permiso) || !vigente(n, hoy) || estado.visto[claveNoAplica(n)]) return []
		const usado = estado.visto[`recorrido:${m.modulo}`] || (estado.recorridos === false && recientes.includes(m.ruta))
		return usado ? [{ ...n, nombre: m.nombre, leida: Boolean(estado.visto[claveLeida(n)]) }] : []
	})
}

// S21-c: "Novedades" dentro de "Avisos de SERO". Viven aquí y salen junto con el cambio que anuncian.
// A quién: a quien puede ver el módulo y ya lo había usado (quien no lo conoce recibe el recorrido). Nunca como notificación del navegador.
// Cuánto: suma al número de la campana hasta que se lee; a los 14 días de `fecha` se retira sola. Al publicar, `fecha` es el día que sale.
// El texto lo aprueba el usuario. tarea: opcional, para abrir el panel con esa respuesta. No cambiar una `clave` ya publicada.
// antes: cuando la ayuda del módulo sale junto con la novedad, nadie ha contestado su recorrido. Cómo se sabe que ya usaba la
// pantalla: 'recientes' = la tiene entre sus pantallas recientes; 'entrada' = es a donde entra, basta con poder verla.

export const DIAS = 14
export const NOVEDADES = [
	{
		clave: 'ayuda-asignacion', modulo: 'asignacion', fecha: '2026-12-26',
		titulo: 'Asignación ya tiene ayuda',
		texto: 'Toca ? junto a la campana: explica cada tarea paso a paso, con imágenes.',
	},
	{
		clave: 'ayuda-gerente', modulo: 'gerente', fecha: '2026-12-26', antes: 'recientes',
		titulo: 'El Tablero de Gerente ya tiene ayuda',
		texto: 'Toca ? en ese tablero: el semáforo, lo urgente de la semana y el detalle de cada colonia.',
	},
	{
		clave: 'ayuda-direccion', modulo: 'direccion', fecha: '2026-12-26', antes: 'recientes',
		titulo: 'El Tablero de Dirección ya tiene ayuda',
		texto: 'Toca ? en ese tablero: las cifras, qué hay que resolver y si conviene más gente.',
	},
	{
		clave: 'asignacion-repartir', modulo: 'asignacion', fecha: '2026-12-28', tarea: 'repartir',
		titulo: 'Asigna por colonia o en el mapa',
		texto: 'En Asignación ya puedes elegir una zona y repartirla entre varios gestores.',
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
// Con `antes` (ver arriba) vale además lo que diga.
export const novedadesDe = ({ novedades = NOVEDADES, modulos, tiene, estado, recientes, hoy }) => {
	if (!estado) return []
	return novedades.flatMap((n) => {
		const m = modulos.find((x) => x.modulo === n.modulo)
		if (!m || !tiene(m.permiso) || !vigente(n, hoy) || estado.visto[claveNoAplica(n)]) return []
		const reciente = (estado.recorridos === false || n.antes === 'recientes') && recientes.includes(m.ruta)
		const usado = estado.visto[`recorrido:${m.modulo}`] || reciente || n.antes === 'entrada'
		return usado ? [{ ...n, nombre: m.nombre, leida: Boolean(estado.visto[claveLeida(n)]) }] : []
	})
}

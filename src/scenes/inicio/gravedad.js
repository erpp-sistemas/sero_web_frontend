// S19 › qué detiene cada pendiente por resolver. Cuál es cuál lo dice el servidor (config/pendientes.js); aquí, sus palabras y su color de dato.
// El color va en un punto y nunca solo: el nombre siempre está escrito, con el color del texto.
import { colores } from '../../tema/nombres'
import { plural } from '../tableros/gerente/comun'

export const GRAVEDAD = {
	campo: { texto: 'Detiene campo', color: colores.datoPrincipal, cuenta: (n) => (n === 1 ? '1 detiene campo' : `${n} detienen campo`) },
	cobros: { texto: 'Detiene cobros', color: colores.datoDorado, cuenta: (n) => (n === 1 ? '1 detiene cobros' : `${n} detienen cobros`) },
	datos: { texto: 'Datos', color: colores.datoGris },
}

// "5 asuntos por resolver. 2 detienen cobros." Si ninguno detiene cobros, dice los que detienen campo.
export const resumenAsuntos = (filas) => {
	const n = (g) => filas.filter((f) => f.gravedad === g).length
	const grave = ['cobros', 'campo'].find(n)
	return filas.length ? [`${plural(filas.length, 'asunto', 'asuntos')} por resolver.`, grave && `${GRAVEDAD[grave].cuenta(n(grave))}.`].filter(Boolean).join(' ') : ''
}

// Cosas de "Qué hay que resolver" (los tableros) que dicen lo mismo que un pendiente: si ese pendiente está en la lista, no se repiten en "Tu día".
const MISMO_ASUNTO = { sin_pagos: 'pagos_faltan', incompletos: 'incompletos' }
// pendientes = las claves de la lista; null = todavía cargan (no se enseña para no quitarlo un segundo después).
export const focosSinRepetir = (focos, pendientes) => focos.filter((f) => !MISMO_ASUNTO[f.clave] || (pendientes && !pendientes.has(MISMO_ASUNTO[f.clave])))

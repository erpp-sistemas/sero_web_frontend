// S15-d: las cuentas que se van eligiendo por colonia o en el mapa (las dos vistas comparten la misma selección). Se recuerda al ir a una
// ficha y volver; no va en la dirección porque un área dibujada no cabe.
import { useCallback, useState } from 'react'

export const NADA = { colonias: [], areas: [], cuentas: [], sin: [] }
const NUEVO = { grupo: NADA, colores: ['negro', 'gris'], conGestor: false, destino: { gestores: [], tarea: '', cuantas: 'iguales', juntar: 'calle' }, propuesta: null }
const recordados = new Map() // 'plaza|servicio' → lo elegido

export const vacio = (g) => !g.colonias.length && !g.areas.length && !g.cuentas.length

export const useGrupo = (clave) => {
	const [estado, setEstado] = useState(() => recordados.get(clave) ?? NUEVO)
	const cambiar = useCallback((cambios) => setEstado((e) => {
		const n = { ...e, ...(typeof cambios === 'function' ? cambios(e) : cambios) }
		if (n.grupo !== e.grupo && vacio(n.grupo)) n.grupo = NADA // sin nada elegido, tampoco quedan cuentas quitadas a mano
		recordados.set(clave, n)
		return n
	}), [clave])
	const limpiar = useCallback(() => { recordados.delete(clave); setEstado(NUEVO) }, [clave])
	return { ...estado, cambiar, limpiar }
}

const alternar = (lista, x) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x])
export const conColonia = (g, colonia) => ({ ...g, colonias: alternar(g.colonias, colonia) })
export const conArea = (g, area) => ({ ...g, areas: [...g.areas, area] })
export const sinArea = (g, i) => ({ ...g, areas: g.areas.filter((_, k) => k !== i) })

const dentroDe = (lon, lat, area) => {
	let si = false
	for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
		const [xi, yi] = area[i], [xj, yj] = area[j]
		if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) si = !si
	}
	return si
}
// p = { cuenta, colonia, lat, lon, color, con_gestor, sin_adeudo }. ¿Se va a asignar? La misma regla que el servidor.
export const cuentaTomada = (p, { grupo, colores, conGestor }) => {
	if (p.sin_adeudo || grupo.sin.includes(p.cuenta)) return false
	if (grupo.cuentas.includes(p.cuenta)) return true
	return colores.includes(p.color) && (conGestor || !p.con_gestor) && (grupo.colonias.includes(p.colonia) || grupo.areas.some((a) => dentroDe(p.lon, p.lat, a)))
}
// Tocar una cuenta en el mapa la agrega (aunque su color esté apagado o ya tenga gestor) o la quita.
export const alternarCuenta = (estado, p) => {
	const g = estado.grupo
	if (!cuentaTomada(p, estado)) return { ...g, sin: g.sin.filter((c) => c !== p.cuenta), cuentas: g.cuentas.includes(p.cuenta) ? g.cuentas : [...g.cuentas, p.cuenta] }
	const sinSuelta = { ...g, cuentas: g.cuentas.filter((c) => c !== p.cuenta) }
	return cuentaTomada(p, { ...estado, grupo: sinSuelta }) ? { ...sinSuelta, sin: [...g.sin, p.cuenta] } : sinSuelta
}

// Cómo se eligieron, para "Qué va a cambiar" y Movimientos (hasta 200 letras).
const enLista = new Intl.ListFormat('es', { type: 'conjunction' })
export const comoSeEligieron = (g, personas) => {
	const partes = [
		...g.colonias.slice(0, 2), ...(g.colonias.length > 2 ? [`${g.colonias.length - 2} ${g.colonias.length === 3 ? 'colonia más' : 'colonias más'}`] : []),
		...(g.areas.length ? [g.areas.length === 1 ? 'un área del mapa' : `${g.areas.length} áreas del mapa`] : []), ...(g.cuentas.length ? ['cuentas elegidas una por una'] : []),
	]
	const fin = personas > 1 ? `, repartidas entre ${personas} gestores` : ''
	return `${(partes.length ? `De ${enLista.format(partes)}` : 'De una lista').slice(0, 200 - fin.length)}${fin}`
}
// Cuántas se asignarían con lo que está prendido (r = lo que contó el servidor).
export const deEse = (x, conGestor) => x.libres + (conGestor ? x.con_gestor : 0)
export const cuantasSon = (r, { colores, conGestor }) => r.sueltas + colores.reduce((s, k) => s + deEse(r.colores[k], conGestor), 0)

export const queFalta = ({ gestores, tarea }) => [!gestores.length && 'elegir a quién', !tarea && 'elegir la tarea'].filter(Boolean)
export const fraseFalta = (faltan) => `Falta ${enLista.format(faltan)}.`

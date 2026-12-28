// S06 Pagos válidos (beta): formatos y reglas de pantalla compartidos por la lista y la revisión.
import { pesos } from '../../utils/dinero'
import { fuentes, letra } from '../../tema/nombres'

export { pesos }
export const numero = (n) => new Intl.NumberFormat('es-MX').format(n ?? 0)
export const tnum = { fontFeatureSettings: '"tnum"' }
export const mono = { fontFamily: fuentes.mono, fontSize: letra.apoyo }
// Hoy en México (regla 11): nunca toISOString().
export const hoyMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
export const fechaCorta = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}` : '')
export const fechaLarga = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : '')
// S22-g: la fecha y la hora en palabras, sin separadores.
export const cuandoFue = (t) => (t ? `${fechaLarga(t)} a las ${t.slice(11, 16)}` : '')
// 'fachada, evidencia y ubicación'
export const listaDeFaltas = (claves) => {
	const n = claves.map((k) => FALTA_TEXTO[k].replace('Falta ', ''))
	return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} y ${n.at(-1)}`
}

export const FALTA_TEXTO = { fachada: 'Falta fachada', evidencia: 'Falta evidencia', ubicacion: 'Falta ubicación' }
export const ESTADO_FOCO = {
	listos: ['exito', 'Lista para ficha'],
	incompletos: ['advertencia', 'Incompleta'],
	fuera_de_rango: ['neutro', 'Fuera de rango'],
	posterior: ['neutro', 'Gestión posterior'],
	sin_gestion: ['neutro', 'Nunca gestionado'],
	no_cartera: ['error', 'No existe en cartera'],
	periodo_no_valido: ['neutro', 'Periodo no válido'],
}

// Contadores y montos de los focos desde la lista (así, al recalcular una cuenta, los focos cambian al momento).
export const focosDe = (focosServidor, grupos) => {
	const cuenta = Object.fromEntries(focosServidor.map((f) => [f.clave, { n: 0, monto: 0 }]))
	for (const g of grupos) {
		const n = g.pagos.length
		cuenta.todos.n += n
		cuenta.todos.monto += g.monto
		if (cuenta[g.foco]) {
			cuenta[g.foco].n += n
			cuenta[g.foco].monto += g.monto
		}
	}
	return focosServidor.map((f) => ({ ...f, n: cuenta[f.clave].n, monto: Math.round(cuenta[f.clave].monto * 100) / 100 }))
}
// La fila de la lista: cuenta + gestión (+ foco). Es la que lleva la URL al abrir la revisión.
export const claveFila = (g) => `${g.cuenta}|${g.fecha_gestion ?? ''}`

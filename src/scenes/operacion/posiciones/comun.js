import { colores, fuentes, letra } from '../../../tema/nombres'

// S05-H5.14 Posiciones de predios: utilidades compartidas por las pestañas.
export const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }
export const compacta = { '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }
// Revisión UX 2026-12 (#2): casilla con 32 px de área (WCAG 2.5.8 pide al menos 24); la tabla compacta la dejaba en 20.
export const casilla = { '&&&': { p: '6px', m: '-6px 0' } } // &&&: MUI pone padding 0 a las casillas de tablas compactas
// Revisión UX 2026-12 (#4): columna de acciones fija a la derecha, para que "Usar sugerencia" y "Corregir" siempre se vean.
export const accionesFijas = { position: 'sticky', right: 0, zIndex: 1, bgcolor: colores.tarjeta, boxShadow: `inset 1px 0 0 ${colores.linea}` }
export const accionesFijasEncabezado = { ...accionesFijas, zIndex: 3, bgcolor: colores.banda }

export const ESTADOS_POSICION = {
	con_posicion: { tipo: 'exito', texto: 'Con posición' },
	sin_posicion: { tipo: 'error', texto: 'Sin posición' },
	aproximada: { tipo: 'advertencia', texto: 'Punto compartido' },
	fuera_del_area: { tipo: 'error', texto: 'Fuera de la plaza' },
}

export const coordenadas = (lat, lon) => (lat === null || lat === undefined || Number(lat) === 0 ? 'Sin posición' : `${Number(lat).toFixed(6)}, ${Number(lon).toFixed(6)}`)
export const metrosTexto = (m) => (m === null || m === undefined ? '—' : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`)
export const cuando = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)} ${t.slice(11, 16)}` : '')

// Distancia en metros entre dos puntos { lat, lon } (haversine), o null.
export const metrosEntre = (a, b) => {
	if (!a || !b) return null
	const r = Math.PI / 180
	const dLat = (b.lat - a.lat) * r
	const dLon = (b.lon - a.lon) * r
	const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
	return Math.round(6371000 * 2 * Math.asin(Math.sqrt(h)))
}

export const revisarCoordenada = (texto, minimo, maximo) => {
	if (texto === '' || texto === null || texto === undefined) return 'Escribe un número.'
	const n = Number(String(texto).replace(',', '.'))
	if (!Number.isFinite(n)) return 'Debe ser un número (con punto decimal).'
	if (n === 0) return 'No puede ser 0.'
	if (n < minimo || n > maximo) return `Debe estar entre ${minimo} y ${maximo}.`
	return null
}

// Revisión UX 2026-12: "Sugerencia de visitas" → "Posición sugerida"; "Verificada" → "Confiable"; "Sin verificar" → "De una visita".
export const AYUDA_SUGERIDA = 'Posición sugerida: dónde estaba el gestor cuando encontró el predio, en una visita completa con foto de fachada. Confiable: 2 o más visitas coinciden a menos de 30 m (o la corrigió una persona). De una visita: revisa el mapa antes de usarla.'

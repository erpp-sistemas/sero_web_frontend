// S05-H5.1 Operación (beta): textos y formatos de la pantalla "Hoy en campo".
// Las horas llegan del backend como texto 'AAAA-MM-DDTHH:MM:SS' en hora de México (sin zona): se leen como texto.
import { pesos } from '../../../utils/dinero'

const ESTADOS_GESTOR = {
	sin_entrada: { tipo: 'error', texto: 'Sin entrada' },
	sin_actividad: { tipo: 'advertencia', texto: 'Sin actividad' },
	trabajando: { tipo: 'exito', texto: 'Trabajando' },
	termino: { tipo: 'neutro', texto: 'Terminó su día' },
	no_trabajo: { tipo: 'advertencia', texto: 'No trabajó' },
	aun_no_entra: { tipo: 'neutro', texto: 'Aún no entra' },
	sin_visitas: { tipo: 'neutro', texto: 'Todavía no hace visitas' }, // S22-a: no tenía que checar, así que no es "sin entrada"
}
export const duracion = (minutos) => {
	if (minutos === null || minutos === undefined) return ''
	const h = Math.floor(minutos / 60)
	const m = minutos % 60
	return h > 0 ? `${h} h ${m} min` : `${m} min`
}

export const textoEstado = (g) =>
	g.estado === 'sin_actividad' ? `Sin actividad ${duracion(g.minutos_sin_actividad)}` : ESTADOS_GESTOR[g.estado]?.texto ?? g.estado

// 'AAAA-MM-DDTHH:MM:SS' → 'HH:MM'
export const hora = (texto) => (texto ? String(texto).slice(11, 16) : '')

// 'AAAA-MM-DD' → 'martes 18 de noviembre de 2026'
export const fechaLarga = (fecha) => {
	if (!fecha) return ''
	const d = new Date(`${fecha}T12:00:00Z`)
	return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
}

export const numero = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX').format(n))

// Montos de tablero: completos, con separador de miles y 2 decimales (DESIGN.md › "Dinero siempre completo", 2026-12-17).
// Antes se abreviaban ($2.75 M, $812 mil).
export const montoTablero = (monto) => pesos(monto)

// Mapa (ajustes 2026-12-01): se distinguen por color, tamaño y forma (no solo color).
//   trabajando: relleno verde señal con borde tinta; sin actividad: ámbar y más grande; terminó: círculo hueco gris.
// Color = nombre en tema/tokens.js; el valor real lo da useColores().
export const estiloPunto = {
	trabajando: { relleno: 'verde', borde: 'tinta', radio: 6, grosor: 1.5, opacidad: 1 },
	sin_actividad: { relleno: 'aviso', borde: 'tarjeta', radio: 10, grosor: 2, opacidad: 1 },
	termino: { relleno: 'tarjeta', borde: 'datoNeutro', radio: 6, grosor: 2.5, opacidad: 0 },
}
export const estiloPor = (estado, c) => {
	const e = estiloPunto[estado] ?? estiloPunto.termino
	return { ...e, relleno: c[e.relleno], borde: c[e.borde] }
}

// Distancia aproximada en línea recta: "≈ 40 m" o "≈ 1.6 km".
export const distanciaTexto = (m) => (m === null || m === undefined ? '' : m >= 1000 ? `≈ ${(m / 1000).toFixed(1)} km` : `≈ ${m} m`)

// "45 s", "1 min 35 s", "12 min", "1 h 5 min" (segundos entre visitas).
export const tiempoCorto = (s) => {
	if (s === null || s === undefined) return ''
	if (s < 60) return `${s} s`
	if (s < 120) return `1 min ${s - 60} s`
	return duracion(Math.round(s / 60))
}

// Etiqueta corta del tipo de foto guardado por la app ("Fachada predio" → "Fachada", "Evidencia" → "Evidencia").
export const etiquetaFoto = (tipo) => {
	const t = String(tipo ?? '').toLowerCase()
	if (t.includes('fachada')) return 'Fachada'
	if (t.includes('evidencia')) return 'Evidencia'
	return tipo || 'Foto'
}

// S05-H5.13: "dd/mm hh:mm" de un texto AAAA-MM-DDThh:mm:ss (hora de México que manda el backend).
export const cuandoTexto = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 16)}` : '')

// S05-H5.9: una corrección de ubicación en palabras (motivo, fuente y distancia a la original).
export const textoCorreccion = (c, separador = ' · ') => {
	if (c.accion === 'restaurar') return 'Volver a la ubicación original'
	const partes = [`${c.motivo_texto}${c.descripcion ? `: ${c.descripcion}` : ''}`, c.fuente === 'domicilio' ? 'ubicación del domicilio, no del gestor' : c.fuente_texto]
	if (c.metros_desde_original !== null && c.metros_desde_original !== undefined) partes.push(`a ${distanciaTexto(c.metros_desde_original).replace('≈ ', '')} de la original`)
	else partes.push('la visita no tenía ubicación')
	return partes.join(separador)
}

// S06-H6 (D3 b): por qué los pagos válidos dan $0, en lugar de un "$0" sin explicación. null si hay monto o no se sabe.
export const motivoSinPagos = (data, { periodo = 'este periodo' } = {}) => {
	if (!data || Number(data.monto) > 0 || !data.motivo_vacio) return null
	const ultimo = data.ultimo_pago ? `${data.ultimo_pago.slice(8, 10)}/${data.ultimo_pago.slice(5, 7)}/${data.ultimo_pago.slice(0, 4)}` : null
	if (data.motivo_vacio === 'sin_pagos') return `Aún no hay pagos cargados de ${periodo}${ultimo ? `; el último cargado es del ${ultimo}` : ''}`
	if (data.motivo_vacio === 'sin_gestiones') return 'Este proceso no tiene visitas en el periodo; elige otro proceso en el selector'
	const n = Number(data.pagos_en_periodo) || 0
	return `Hay ${new Intl.NumberFormat('es-MX').format(n)} ${n === 1 ? 'pago' : 'pagos'} en el periodo, pero ninguno con gestión válida`
}

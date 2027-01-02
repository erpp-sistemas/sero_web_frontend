// S06 Pagos válidos (beta). Todas las llamadas llevan la sesión y un permiso pagos_validos_beta.* (read / export).
// Parámetros: plaza y servicio del selector de arriba, procesos elegidos en la pantalla, días válidos y periodo (un mes).
import axios from './axios'

const params = ({ idPlaza, idServicio, procesos, dias, desde, hasta }) => ({
	place_id: idPlaza, service_id: idServicio, procesos: procesos.join(','), dias, desde, hasta,
})

export const pagosBetaTableroRequest = (filtros) => axios.get('/pagos-validos-beta', { params: params(filtros), timeout: 120000 })

export const pagosBetaCuentaRequest = (filtros, cuenta) =>
	axios.get(`/pagos-validos-beta/cuenta/${encodeURIComponent(cuenta)}`, { params: params(filtros), timeout: 60000 })

// tipo: 'fichas' (el Excel de siempre para Fichas) o 'foco' con foco: clave del foco.
export const pagosBetaExcelRequest = (filtros, tipo, foco) =>
	axios.get('/pagos-validos-beta/excel', { params: { ...params(filtros), tipo, ...(foco ? { foco } : {}) }, responseType: 'blob', timeout: 180000 })

// S06-d,e: revisión de una cuenta + gestión (gestion vacía = pago sin gestión), marcas de revisión y fachada de una visita pasada.
export const pagosBetaRevisionRequest = (filtros, cuenta, gestion) =>
	axios.get('/pagos-validos-beta/revision', { params: { ...params(filtros), cuenta, gestion: gestion ?? '' }, timeout: 60000 })

// cuerpo: { id_foto, resultado: 'sirve' | 'no_sirve', motivo?: 'dedo' | 'suelo' | 'equivocada' | 'otro', comentario? }
export const pagosBetaMarcaRequest = (filtros, cuenta, gestion, cuerpo) =>
	axios.post('/pagos-validos-beta/revision/marca', cuerpo, { params: { ...params(filtros), cuenta, gestion: gestion ?? '' }, timeout: 60000 })

// Quita la marca "sirve" de una foto. La marca de antes queda en el historial.
export const pagosBetaQuitarMarcaRequest = (filtros, cuenta, gestion, idFoto) =>
	axios.post('/pagos-validos-beta/revision/quitar-marca', { id_foto: idFoto }, { params: { ...params(filtros), cuenta, gestion: gestion ?? '' }, timeout: 60000 })

// cuerpo: { id_foto_origen, comentario? }
export const pagosBetaCopiarFachadaRequest = (filtros, cuenta, gestion, cuerpo) =>
	axios.post('/pagos-validos-beta/revision/copiar-fachada', cuerpo, { params: { ...params(filtros), cuenta, gestion: gestion ?? '' }, timeout: 60000 })

// S06-f: miniatura de una foto (token que da el servidor en la lista y en la revisión). Se pide con la sesión.
export const pagosBetaMiniaturaRequest = (token, signal) =>
	axios.get(`/pagos-validos-beta/miniatura/${token}`, { responseType: 'blob', timeout: 60000, signal })

// S06-g: "Usar esta como principal". cuerpo: { foto: 'campo-123' } devuelve qué pasaría; con { aplicar: true, quitar: [...], comentario? } lo hace.
export const pagosBetaUsarPrincipalRequest = (filtros, cuenta, gestion, cuerpo) =>
	axios.post('/pagos-validos-beta/revision/usar-principal', cuerpo, { params: { ...params(filtros), cuenta, gestion: gestion ?? '' }, timeout: 60000 })

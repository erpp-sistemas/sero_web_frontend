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

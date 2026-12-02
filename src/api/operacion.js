// S05-H5.1 Operación (beta) › Hoy (/operacion). Todas las llamadas llevan la sesión (permiso operacion.read;
// exportar, operacion.export).
import axios from './axios'

const params = ({ idPlaza, idServicio, idProceso }) => ({ place_id: idPlaza, service_id: idServicio, process_id: idProceso })

export const operacionHoyRequest = (ctx) => axios.get('/operacion/hoy', { params: params(ctx) })

// fecha: la del día que muestra la pantalla (en el resumen del día anterior es otra que hoy).
export const operacionVisitasGestorRequest = (ctx, idUsuario, fecha) =>
	axios.get(`/operacion/hoy/gestor/${encodeURIComponent(idUsuario)}`, { params: { ...params(ctx), ...(fecha ? { fecha } : {}) } })

// S05-H5.2: detalle del gestor en un día (fecha opcional: hoy por omisión).
export const operacionDetalleGestorRequest = (ctx, idUsuario, fecha) =>
	axios.get(`/operacion/gestor/${encodeURIComponent(idUsuario)}/dia`, { params: { ...params(ctx), ...(fecha ? { fecha } : {}) } })

// Exportar lo filtrado del detalle: mismos datos que el detalle, con operacion.export.
export const operacionExportarDetalleRequest = (ctx, idUsuario, fecha) =>
	axios.get(`/operacion/gestor/${encodeURIComponent(idUsuario)}/dia/exportar`, { params: { ...params(ctx), ...(fecha ? { fecha } : {}) } })

// "Pendientes: N cuentas": asignaciones del gestor con estatus 1 (pendiente).
export const operacionPendientesGestorRequest = (ctx, idUsuario) =>
	axios.get(`/operacion/gestor/${encodeURIComponent(idUsuario)}/pendientes`, { params: params(ctx) })

export const operacionPagosMesRequest = (ctx) => axios.get('/operacion/pagos-mes', { params: params(ctx), timeout: 180000 })

export const operacionExportarRequest = (ctx) => axios.get('/operacion/hoy/exportar', { params: params(ctx) })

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

// S05-H5.3: ajustes de fotos desde el detalle del gestor (cada uno queda pendiente hasta que otra persona lo apruebe).
// cuerpo: { id_usuario, fecha, cuenta, accion, origen?, id_foto?, tipo?, imagenBase64?, motivo }
export const operacionAjusteFotoRequest = (ctx, cuerpo) => axios.post('/operacion/fotos/ajustes', cuerpo, { params: params(ctx) })
export const operacionAjustesPendientesRequest = (ctx) => axios.get('/operacion/fotos/ajustes', { params: params(ctx) })
export const operacionAprobarAjusteRequest = (ctx, id, motivo) =>
	axios.post(`/operacion/fotos/ajustes/${encodeURIComponent(id)}/aprobar`, { motivo }, { params: params(ctx) })
export const operacionRechazarAjusteRequest = (ctx, id, motivo) =>
	axios.post(`/operacion/fotos/ajustes/${encodeURIComponent(id)}/rechazar`, { motivo }, { params: params(ctx) })

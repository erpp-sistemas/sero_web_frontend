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

// dias: con cuántos días después de la visita es válido un pago (S08; los elige la persona).
export const operacionPagosMesRequest = (ctx, dias) => axios.get('/operacion/pagos-mes', { params: { ...params(ctx), dias }, timeout: 180000 })

export const operacionExportarRequest = (ctx) => axios.get('/operacion/hoy/exportar', { params: params(ctx) })

// S05-H5.3: cambios de fotos de una visita; se aplican al guardar, en registro_foto_movil (S05-H5.17).
// cuerpo: { id_usuario, fecha, cuenta, id_gestion?, accion, id_foto?, tipo?, imagenBase64?, motivo }
// S05-H5.16-a: ordenar. { foto, id_usuario, fecha, cuenta, id_gestion?, lugar: { foto, lado } | { lado: 'principal' } }
export const operacionOrdenFotoRequest = (ctx, cuerpo) => axios.post('/operacion/fotos/orden', cuerpo, { params: params(ctx) })
export const operacionAjusteFotoRequest = (ctx, cuerpo) => axios.post('/operacion/fotos/ajustes', cuerpo, { params: params(ctx) })
// Sin uso desde S05-H5.13 (ya no hay aprobación): se borran junto con DialogoPorAprobar, DialogoResolverAjuste,
// CargasPorAprobar y UbicacionesPorAprobar.
export const operacionAjustesPendientesRequest = (ctx) => axios.get('/operacion/fotos/ajustes', { params: params(ctx) })
export const operacionAprobarAjusteRequest = (ctx, id, motivo) =>
	axios.post(`/operacion/fotos/ajustes/${encodeURIComponent(id)}/aprobar`, { motivo }, { params: params(ctx) })
export const operacionRechazarAjusteRequest = (ctx, id, motivo) =>
	axios.post(`/operacion/fotos/ajustes/${encodeURIComponent(id)}/rechazar`, { motivo }, { params: params(ctx) })

// S05-H5.5: descargar gestiones (se preparan en segundo plano; con operacion.export).
export const operacionPedirDescargaRequest = (ctx, cuerpo) => axios.post('/operacion/descargas', cuerpo, { params: params(ctx) })
export const operacionDescargasRequest = () => axios.get('/operacion/descargas')
export const operacionArchivoDescargaRequest = (id) =>
	axios.get(`/operacion/descargas/${encodeURIComponent(id)}/archivo`, { responseType: 'blob', timeout: 300000 })

// S05-H5.6: Desempeño por periodo (operacion.read). Los pagos válidos usan el SP oficial y tardan: aparte.
export const operacionDesempenoRequest = (ctx, desde, hasta) => axios.get('/operacion/desempeno', { params: { ...params(ctx), desde, hasta } })
export const operacionDesempenoGestorRequest = (ctx, idUsuario, desde, hasta) =>
	axios.get(`/operacion/desempeno/gestor/${encodeURIComponent(idUsuario)}`, { params: { ...params(ctx), desde, hasta } })
// S22-e: las esperas de más de 45 minutos de un gestor en el periodo.
export const operacionEsperasRequest = (ctx, idUsuario, desde, hasta) =>
	axios.get(`/operacion/desempeno/gestor/${encodeURIComponent(idUsuario)}/esperas`, { params: { ...params(ctx), desde, hasta } })
export const operacionPagosPeriodoRequest = (ctx, desde, hasta, dias) =>
	axios.get('/operacion/desempeno/pagos', { params: { ...params(ctx), desde, hasta, dias }, timeout: 300000 })

// S05-H5.7: carga masiva de fotos (operacion_fotos.create; aprobar: operacion_fotos.approve).
// S05-H5.16-b "Fotos de las visitas" › Una por una.
export const operacionCuentasFotosRequest = (ctx, q, filtros = {}) => axios.get('/operacion/fotos/cuentas', { params: { ...params(ctx), q, ...filtros }, timeout: 60000 })
export const operacionGestoresFotosRequest = (ctx) => axios.get('/operacion/fotos/gestores', { params: params(ctx) })
// S05-H5.16-c/d: a qué visita va cada foto. archivos: [{ i, nombre, tamano, sha256, cuenta?, tipo?, dia?, id_gestion? }]
export const operacionResolverFotosRequest = (ctx, archivos, extra = {}) => axios.post('/operacion/fotos/resolver', { archivos, ...extra }, { params: params(ctx), timeout: 180000 })
export const operacionFotosCuentaRequest = (ctx, cuenta, dia) => axios.get(`/operacion/fotos/cuenta/${encodeURIComponent(cuenta)}`, { params: { ...params(ctx), dia }, timeout: 60000 })
export const operacionCrearCargaRequest = (ctx, cuerpo) => axios.post('/operacion/fotos/cargas', cuerpo, { params: params(ctx), timeout: 120000 })
export const operacionSubirFotoCargaRequest = (ctx, idCarga, n, blob) =>
	axios.put(`/operacion/fotos/cargas/${encodeURIComponent(idCarga)}/archivos/${encodeURIComponent(n)}`, blob, {
		params: params(ctx),
		headers: { 'Content-Type': blob.type || 'application/octet-stream' },
		timeout: 180000,
	})
export const operacionMisCargasRequest = (ctx, cuenta) => axios.get('/operacion/fotos/cargas', { params: { ...params(ctx), cuenta } })
export const operacionCancelarCargaRequest = (ctx, idCarga) => axios.post(`/operacion/fotos/cargas/${encodeURIComponent(idCarga)}/cancelar`, {}, { params: params(ctx) })
export const operacionCargasPorAprobarRequest = (ctx) => axios.get('/operacion/fotos/cargas/por-aprobar', { params: params(ctx) })
export const operacionFotosCargaRequest = (ctx, idCarga) => axios.get(`/operacion/fotos/cargas/${encodeURIComponent(idCarga)}/fotos`, { params: params(ctx) })
export const operacionResolverCargaRequest = (ctx, idCarga, aprobar, motivo) =>
	axios.post(`/operacion/fotos/cargas/${encodeURIComponent(idCarga)}/resolver`, { aprobar, motivo }, { params: params(ctx), timeout: 300000 })

// S05-H5.9: ubicación de las gestiones (operacion_ubicacion.*).
export const operacionDatosUbicacionRequest = (ctx, idGestion) => axios.get(`/operacion/ubicaciones/visita/${encodeURIComponent(idGestion)}`, { params: params(ctx) })
// cuerpo: { id_gestion, accion: 'corregir'|'restaurar', fuente: 'domicilio'|'mapa', latitud, longitud, motivo, descripcion, comentario }
export const operacionCorregirUbicacionRequest = (ctx, cuerpo) => axios.post('/operacion/ubicaciones', cuerpo, { params: params(ctx) })
export const operacionUbicacionesPendientesRequest = (ctx) => axios.get('/operacion/ubicaciones', { params: params(ctx) })
export const operacionAprobarUbicacionRequest = (ctx, id, motivo) => axios.post(`/operacion/ubicaciones/${encodeURIComponent(id)}/aprobar`, { motivo }, { params: params(ctx) })
export const operacionRechazarUbicacionRequest = (ctx, id, motivo) => axios.post(`/operacion/ubicaciones/${encodeURIComponent(id)}/rechazar`, { motivo }, { params: params(ctx) })
export const operacionReporteUbicacionRequest = (ctx, desde, hasta) => axios.get('/auditoria/evidencia/ubicaciones', { params: { ...params(ctx), desde, hasta } })

// S05-H5.13-c: deshacer un cambio de foto o de ubicación { motivo, comentario? } (crea otro registro; el original se queda).
export const operacionDeshacerFotoRequest = (ctx, id, cuerpo) => axios.post(`/operacion/fotos/ajustes/${id}/deshacer`, cuerpo, { params: params(ctx) })
export const operacionDeshacerUbicacionRequest = (ctx, id, cuerpo) => axios.post(`/operacion/ubicaciones/${id}/deshacer`, cuerpo, { params: params(ctx) })
export const operacionDeshacerCargaRequest = (ctx, id, cuerpo) => axios.post(`/operacion/fotos/cargas/${id}/deshacer`, cuerpo, { params: params(ctx) })
// S05-H5.17: qué pasaría al deshacer (sin cambiar nada). El cuerpo de deshacer acepta cascada (cambio) o resolver (carga): deshace antes lo que lo bloquea.
export const operacionRevisarDeshacerFotoRequest = (ctx, id) => axios.get(`/operacion/fotos/ajustes/${id}/deshacer/revisar`, { params: params(ctx) })
export const operacionRevisarDeshacerUbicacionRequest = (ctx, id) => axios.get(`/operacion/ubicaciones/${id}/deshacer/revisar`, { params: params(ctx) })
export const operacionRevisarDeshacerCargaRequest = (ctx, id) => axios.get(`/operacion/fotos/cargas/${id}/deshacer/revisar`, { params: params(ctx) })

// S05-H5.13-e: Operación › Cambios recientes. filtros: { desde, hasta, persona?, tipo?, origen?, revisar? }
export const operacionCambiosRequest = (ctx, { desde, hasta, persona, tipo, origen, revisar }) =>
	axios.get('/auditoria/evidencia/cambios', { // Administracion › Auditoría de evidencia (2026-12-10)
		params: { ...params(ctx), desde, hasta, ...(persona ? { persona } : {}), ...(tipo ? { tipo } : {}), ...(origen ? { origen } : {}), ...(revisar ? { revisar: '1' } : {}) },
	})

// S05-H5.15: catálogo de columnas de la descarga y plantillas (operacion.export).
export const operacionCatalogoDescargaRequest = (ctx) => axios.get('/operacion/descargas/catalogo', { params: params(ctx), timeout: 120000 })
export const operacionCrearPlantillaRequest = (ctx, cuerpo) => axios.post('/operacion/descargas/plantillas', cuerpo, { params: params(ctx) })
export const operacionCambiarPlantillaRequest = (ctx, id, cuerpo) => axios.put(`/operacion/descargas/plantillas/${encodeURIComponent(id)}`, cuerpo, { params: params(ctx) })
export const operacionQuitarPlantillaRequest = (ctx, id) => axios.post(`/operacion/descargas/plantillas/${encodeURIComponent(id)}/quitar`, {}, { params: params(ctx) })
// S22-c: Gestiones por completar. fecha: el día; hasta: el último día con pendientes hasta esa fecha; incluir: gestores a conservar.
export const operacionPorCompletarRequest = (ctx, { fecha, hasta, incluir } = {}) =>
	axios.get('/operacion/completar', { params: { ...params(ctx), ...(fecha ? { fecha } : {}), ...(hasta ? { hasta } : {}), ...(incluir?.length ? { incluir: incluir.join(',') } : {}) } })

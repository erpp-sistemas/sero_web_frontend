// S05-H5.14 Operación › Posiciones de predios (/operacion/posiciones). Todas las llamadas llevan la sesión y un permiso
// predio_posicion.* (read / update / create / export). La posición es del predio: plaza y servicio (el proceso no importa).
import axios from './axios'

const params = ({ idPlaza, idServicio }) => ({ place_id: idPlaza, service_id: idServicio })

export const posicionesCatalogoRequest = (ctx) => axios.get('/operacion/posiciones/catalogo', { params: params(ctx) })

export const posicionCuentaRequest = (ctx, cuenta) =>
	axios.get(`/operacion/posiciones/cuenta/${encodeURIComponent(cuenta)}`, { params: params(ctx) })

// cuerpo: { latitud, longitud, lat_vista, lon_vista, motivo, comentario } o { usar_sugerencia: true, lat_vista, lon_vista, motivo, comentario }
export const posicionCorregirRequest = (ctx, cuenta, cuerpo) =>
	axios.post(`/operacion/posiciones/cuenta/${encodeURIComponent(cuenta)}`, cuerpo, { params: params(ctx) })

export const posicionDeshacerRequest = (ctx, idCambio, comentario) =>
	axios.post(`/operacion/posiciones/cambios/${encodeURIComponent(idCambio)}/deshacer`, { comentario }, { params: params(ctx) })

// Listas (S05-H5.14-c): tipo = sin_posicion | aproximadas | fuera_del_area.
// filtros: { colonia, cp, sugerencia ('' | 'con' | 'sin' | 'verificada'), minimo, pagina, por_pagina }
export const posicionesListaRequest = (ctx, tipo, filtros) =>
	axios.get(`/operacion/posiciones/listas/${encodeURIComponent(tipo)}`, { params: { ...params(ctx), ...filtros } })

export const posicionesConteosRequest = (ctx) => axios.get('/operacion/posiciones/listas', { params: params(ctx), timeout: 60000 })

export const posicionesColoniasRequest = (ctx) => axios.get('/operacion/posiciones/colonias', { params: params(ctx) })

// cuerpo: { cuentas: [{ cuenta, lat_vista, lon_vista }], motivo, comentario }
export const posicionesUsarSugerenciasRequest = (ctx, cuerpo) =>
	axios.post('/operacion/posiciones/sugerencias', cuerpo, { params: params(ctx), timeout: 180000 })

// Carga masiva (S05-H5.14-d): el archivo va como multipart (campo "archivo").
export const posicionesSubirCargaRequest = (ctx, archivo, { motivo, comentario }) => {
	const datos = new FormData()
	datos.append('archivo', archivo)
	if (motivo) datos.append('motivo', motivo)
	if (comentario) datos.append('comentario', comentario)
	return axios.post('/operacion/posiciones/cargas', datos, { params: params(ctx), timeout: 300000 })
}
// S05-H5.14-c (ajustes): plantilla completa directa (Excel o CSV), como archivo.
export const posicionesPlantillaRequest = (ctx, formato) =>
	axios.get('/operacion/posiciones/plantilla', { params: { ...params(ctx), formato }, responseType: 'blob', timeout: 300000 })
export const posicionesCargasRequest = (ctx) => axios.get('/operacion/posiciones/cargas', { params: params(ctx) })
export const posicionesCargaRequest = (ctx, id, filtros) =>
	axios.get(`/operacion/posiciones/cargas/${encodeURIComponent(id)}`, { params: { ...params(ctx), ...filtros } })
export const posicionesAplicarCargaRequest = (ctx, id) =>
	axios.post(`/operacion/posiciones/cargas/${encodeURIComponent(id)}/aplicar`, {}, { params: params(ctx), timeout: 300000 })
export const posicionesDeshacerCargaRequest = (ctx, id, comentario) =>
	axios.post(`/operacion/posiciones/cargas/${encodeURIComponent(id)}/deshacer`, { comentario }, { params: params(ctx), timeout: 300000 })

// Cambios fuera de la web (S05-H5.14-f).
// Desde 2026-12-10 en Administracion › Auditoría de evidencia (auditoria_evidencia.read; registrar pide además predio_posicion.update).
export const posicionesFueraDeLaWebRequest = (ctx) => axios.get('/auditoria/evidencia/fuera-de-la-web', { params: params(ctx), timeout: 120000 })
// cuerpo: { filas: [{ id, lat_esperada, lon_esperada, lat_actual, lon_actual }], motivo, comentario }
export const posicionesRegistrarExternosRequest = (ctx, cuerpo) =>
	axios.post('/auditoria/evidencia/fuera-de-la-web/registrar', cuerpo, { params: params(ctx) })

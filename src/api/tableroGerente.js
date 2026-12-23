// S08-b, c y d Tablero de Gerente (/tablero/gerente). Rutas nuevas de la web con sesión y permiso tablero_gerente.*.
// ctx = { idPlaza, idServicio, idProceso (opcional), desde y hasta (AAAA-MM, opcionales), dias, fecha (AAAA-MM-DD, opcional: la de referencia del semáforo; sin ella, hoy) }
import axios from './axios'

const params = ({ idPlaza, idServicio, idProceso, desde, hasta, dias, fecha }) => ({
	place_id: idPlaza, service_id: idServicio,
	...(idProceso ? { process_id: idProceso } : {}), ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}), ...(dias ? { dias } : {}), ...(fecha ? { fecha } : {}),
})

export const tableroGerenteRequest = (parte, ctx) => axios.get(`/tablero/gerente/${parte}`, { params: params(ctx), timeout: 120000 })
// filtro = { colonia, color }
export const tableroCuentasRequest = (ctx, filtro, pagina = 1) => axios.get('/tablero/gerente/territorio/cuentas', { params: { ...params(ctx), ...filtro, pagina }, timeout: 120000 })
export const tableroAsignarRequest = (ctx, filtro) => axios.get('/tablero/gerente/territorio/excel', { params: { ...params(ctx), ...filtro }, responseType: 'blob', timeout: 300000 })
export const tableroPuntosRequest = (ctx, filtro) => axios.get('/tablero/gerente/territorio/puntos', { params: { ...params(ctx), ...filtro }, timeout: 120000 })
// Con adeudo del mes y fuera del padrón.
export const tableroFueraRequest = (ctx, pagina = 1) => axios.get('/tablero/gerente/territorio/fuera', { params: { ...params(ctx), pagina }, timeout: 60000 })
export const tableroFueraExcelRequest = (ctx) => axios.get('/tablero/gerente/territorio/fuera/excel', { params: params(ctx), responseType: 'blob', timeout: 120000 })
// Más de descarga_directa cuentas: se prepara en segundo plano.
export const tableroPedirDescargaRequest = (ctx, filtro) => axios.post('/tablero/gerente/territorio/descargas', null, { params: { ...params(ctx), ...filtro } })
export const tableroEstadoDescargaRequest = (id) => axios.get(`/tablero/gerente/territorio/descargas/${id}`)
export const tableroArchivoRequest = (id) => axios.get(`/tablero/gerente/territorio/descargas/${id}/archivo`, { responseType: 'blob', timeout: 300000 })
// Paneles de visitas.
export const tableroVisitasPorGestorRequest = (ctx) => axios.get('/tablero/gerente/visitas/gestores', { params: params(ctx), timeout: 60000 })
export const tableroDiasGestorRequest = (ctx, idUsuario) => axios.get(`/tablero/gerente/visitas/gestor/${idUsuario}`, { params: params(ctx), timeout: 60000 })
export const tableroVisitasDiaRequest = (ctx, idUsuario, fecha) => axios.get(`/tablero/gerente/visitas/gestor/${idUsuario}/dia`, { params: { ...params(ctx), fecha }, timeout: 120000 })

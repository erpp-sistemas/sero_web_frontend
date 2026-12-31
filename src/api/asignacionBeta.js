// S15 Asignación (beta): /asignacion-beta/*. Todo pasa primero por una vista previa ("Qué va a cambiar"); solo aplicar y deshacer cambian asignaciones.
import axios from './axios'

const LARGO = 180000 // archivos grandes y operaciones de miles de cuentas
const params = ({ idPlaza, idServicio }, mas = {}) => ({ place_id: idPlaza, service_id: idServicio, ...mas })
const de = (id, parte = '') => `/asignacion-beta/movimientos/${id}${parte}`

export const gestoresRequest = (ctx, dias, sinTocar) => axios.get('/asignacion-beta/gestores', { params: params(ctx, { dias, sin_tocar: sinTocar }) })
export const opcionesRequest = (ctx) => axios.get('/asignacion-beta/opciones', { params: params(ctx) })
export const cuentasRequest = (ctx, dias, idUsuario) => axios.get('/asignacion-beta/cuentas', { params: params(ctx, { dias, id_usuario: idUsuario ?? undefined }), timeout: LARGO })
export const cuentasExcelRequest = (ctx, dias, idUsuario) => axios.get('/asignacion-beta/cuentas/excel', { params: params(ctx, { dias, id_usuario: idUsuario ?? undefined }), responseType: 'blob', timeout: LARGO })
export const revisarArchivoRequest = (ctx, archivo) => {
	const cuerpo = new FormData()
	cuerpo.append('archivo', archivo)
	return axios.post('/asignacion-beta/archivo', cuerpo, { params: params(ctx), headers: { 'Content-Type': 'multipart/form-data' }, timeout: LARGO })
}
export const revisarListaRequest = (ctx, cuerpo) => axios.post('/asignacion-beta/lista', cuerpo, { params: params(ctx), timeout: LARGO })
export const movimientosRequest = (ctx, pagina) => axios.get('/asignacion-beta/movimientos', { params: params(ctx, { pagina }) })
export const movimientoRequest = (ctx, id) => axios.get(de(id), { params: params(ctx) })
export const movimientoCuentasRequest = (ctx, id, ver, pagina) => axios.get(de(id, '/cuentas'), { params: params(ctx, { ver, pagina }) })
export const movimientoExcelRequest = (ctx, id, ver) => axios.get(de(id, '/excel'), { params: params(ctx, { ver }), responseType: 'blob', timeout: LARGO })
// preparadaEn = de qué plaza y servicio era lo que se estaba viendo; el servidor lo compara antes de cambiar nada.
export const aplicarRequest = (ctx, id, preparadaEn) => axios.post(de(id, '/aplicar'), { preparada_en: preparadaEn }, { params: params(ctx), timeout: LARGO })
export const verDeshacerRequest = (ctx, id) => axios.get(de(id, '/deshacer'), { params: params(ctx), timeout: LARGO })
export const deshacerRequest = (ctx, id, preparadaEn) => axios.post(de(id, '/deshacer'), { preparada_en: preparadaEn }, { params: params(ctx), timeout: LARGO })
// S15-d: por colonia, en el mapa y repartir. Solo leen; el reparto se guarda con revisarListaRequest ({ partes }).
export const coloniasRequest = (ctx, dias) => axios.get('/asignacion-beta/colonias', { params: params(ctx, { dias }), timeout: LARGO })
export const mapaRequest = (ctx, dias, vista, signal) => axios.get('/asignacion-beta/mapa', { params: params(ctx, { dias, ...vista }), signal, timeout: LARGO })
export const grupoRequest = (ctx, dias, grupo) => axios.post('/asignacion-beta/grupo', { grupo }, { params: params(ctx, { dias }), timeout: LARGO })
export const repartirRequest = (ctx, dias, cuerpo) => axios.post('/asignacion-beta/repartir', cuerpo, { params: params(ctx, { dias }), timeout: LARGO })

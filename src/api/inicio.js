// S19 Inicio (beta) (/inicio). Rutas nuevas de la web con sesión y permiso inicio_beta.read. Solo leen.
// ctx = { idPlaza, idServicio, idProceso } o null (sin plaza elegida: solo lo que vale para todo el sistema)
import axios from './axios'

const params = (ctx) => (ctx ? { place_id: ctx.idPlaza, service_id: ctx.idServicio, ...(ctx.idProceso ? { process_id: ctx.idProceso } : {}) } : {})

// solo = una clave: se vuelve a contar en ese momento, sin lo que el servidor recordaba.
export const pendientesRequest = (ctx, solo) => axios.get('/inicio/pendientes', { params: { ...params(ctx), ...(solo ? { solo, exacto: 1 } : {}) }, timeout: 60000 })
export const tuDiaRequest = (ctx, dia) => axios.get('/inicio/tu-dia', { params: { ...params(ctx), dia }, timeout: 60000 })
export const sistemaRequest = () => axios.get('/inicio/sistema', { timeout: 60000 })

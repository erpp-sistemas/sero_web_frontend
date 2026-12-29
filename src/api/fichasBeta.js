// S18 Fichas (beta): /fichas-beta/*. Probar no guarda nada en la base; generar de verdad está apagado hasta que un Superadmin lo enciende.
import axios from './axios'

const LARGO = 180000
const de = ({ idPlaza, idServicio }, mas = {}) => ({ place_id: idPlaza, service_id: idServicio, ...mas })
const delMes = (ctx, { mes, dias, procesos }) => de(ctx, { mes, dias, procesos: procesos.join(',') })
const ficha = (id, cuenta, parte = '') => `/fichas-beta/entregas/${id}/fichas/${encodeURIComponent(cuenta)}${parte}`
const archivo = (params) => ({ params, responseType: 'blob', timeout: LARGO })

export const mesesRequest = (ctx) => axios.get('/fichas-beta/meses', { params: de(ctx) })
export const mesRequest = (ctx, filtros) => axios.get('/fichas-beta/mes', { params: delMes(ctx, filtros), timeout: LARGO })
export const interruptorRequest = (ctx, cuerpo) => axios.put('/fichas-beta/interruptor', de(ctx, cuerpo))

export const probarRequest = (ctx, filtros, cuerpo) => axios.post('/fichas-beta/pruebas', { ...delMes(ctx, filtros), ...cuerpo }, { timeout: LARGO })
export const pruebasRequest = () => axios.get('/fichas-beta/pruebas')
export const pruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}`)
export const avancePruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}/avance`)
export const detenerPruebaRequest = (id) => axios.post(`/fichas-beta/pruebas/${id}/detener`)
export const pdfPruebaRequest = (id, cuenta) => axios.get(`/fichas-beta/pruebas/${id}/pdf/${encodeURIComponent(cuenta)}`, archivo())
export const zipPruebaRequest = (id, parte) => axios.get(`/fichas-beta/pruebas/${id}/zip`, archivo({ parte }))
export const excelPruebaRequest = (id) => axios.get(`/fichas-beta/pruebas/${id}/excel`, archivo())

export const generarRequest = (ctx, filtros, cuerpo) => axios.post('/fichas-beta/entregas', { ...delMes(ctx, filtros), ...cuerpo }, { timeout: LARGO })
export const entregasRequest = (ctx) => axios.get('/fichas-beta/entregas', { params: de(ctx) })
export const entregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}`)
export const avanceEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/avance`)
export const cambiosEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/cambios`, { timeout: LARGO })
export const reintentarRequest = (id) => axios.post(`/fichas-beta/entregas/${id}/reintentar`)
export const cancelarRequest = (id, motivo) => axios.post(`/fichas-beta/entregas/${id}/cancelar`, { motivo })
export const zipEntregaRequest = (id, parte) => axios.get(`/fichas-beta/entregas/${id}/zip`, archivo({ parte }))
export const excelEntregaRequest = (id) => axios.get(`/fichas-beta/entregas/${id}/excel`, archivo())
export const versionesRequest = (id, cuenta) => axios.get(ficha(id, cuenta, '/versiones'))
export const pdfFichaRequest = (id, cuenta, version) => axios.get(ficha(id, cuenta, '/pdf'), archivo(version ? { version } : undefined))
export const regenerarRequest = (id, cuenta, motivo) => axios.post(ficha(id, cuenta, '/regenerar'), { motivo }, { timeout: LARGO })

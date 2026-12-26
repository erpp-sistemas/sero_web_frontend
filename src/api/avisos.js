// S20-c y d Avisos de SERO. La persona sale de la sesión: aquí nunca se manda de quién.
import axios from './axios'

export const misAvisosRequest = () => axios.get('/mi-cuenta/avisos')
export const avisosNuevosRequest = () => axios.get('/mi-cuenta/avisos/nuevos')
export const marcarLeidosRequest = (ids) => axios.post('/mi-cuenta/avisos/leidos', ids ? { ids } : { todos: true })
export const prefAvisosRequest = () => axios.get('/mi-cuenta/avisos/preferencias')
export const guardarPrefAvisosRequest = (pref) => axios.put('/mi-cuenta/avisos/preferencias', pref)
export const misEquiposRequest = () => axios.get('/mi-cuenta/avisos/equipos')
export const activarEquipoRequest = (equipo) => axios.post('/mi-cuenta/avisos/equipos', equipo)
export const ligarEquipoRequest = (huella) => axios.post('/mi-cuenta/avisos/equipos/ligar', { huella })
export const quitarEquipoRequest = (id) => axios.post(`/mi-cuenta/avisos/equipos/${id}/quitar`)
export const probarEquiposRequest = () => axios.post('/mi-cuenta/avisos/equipos/probar', null, { timeout: 120000 })
export const enviosDeAvisosRequest = (antes) => axios.get('/admin/avisos', { params: antes ? { antes } : {} })

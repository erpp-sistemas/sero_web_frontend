// S20 Mi cuenta. La persona sale de la sesión: aquí nunca se manda de quién.
import axios from './axios'

export const misDatosRequest = () => axios.get('/mi-cuenta/datos')
export const misPreferenciasRequest = () => axios.get('/mi-cuenta/preferencias')
export const guardarPreferenciasRequest = (cambio) => axios.put('/mi-cuenta/preferencias', cambio)
export const misDiasRequest = () => axios.get('/mi-cuenta/dias')
export const guardarMisDiasRequest = (linea) => axios.put('/mi-cuenta/dias', linea)
export const miActividadRequest = (params) => axios.get('/mi-cuenta/actividad', { params, timeout: 60000 })
export const misSesionesRequest = () => axios.get('/mi-cuenta/sesiones')
export const cerrarSesionRequest = (id) => axios.post(`/mi-cuenta/sesiones/${id}/cerrar`)
export const cerrarDemasSesionesRequest = () => axios.post('/mi-cuenta/sesiones/cerrar-demas')
export const misEntradasRequest = () => axios.get('/mi-cuenta/entradas')
export const cambiarContrasenaRequest = (datos) => axios.post('/mi-cuenta/contrasena', datos)
// "Cerrar sesión": también la cierra en el servidor. No retiene a nadie: si tarda o falla, se sale igual.
export const salirRequest = () => axios.post('/mi-cuenta/salir', null, { timeout: 2500 })

export const recordarTema = (tema) => guardarPreferenciasRequest({ tema })

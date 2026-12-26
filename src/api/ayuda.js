// S21 Ayuda dentro de cada módulo: qué recorridos ya vio la persona de la sesión. Aquí nunca se manda de quién.
import axios from './axios'

export const misAyudasRequest = () => axios.get('/me/ayuda')
export const guardarAyudaRequest = (clave, datos) => axios.put(`/me/ayuda/${clave}`, datos)

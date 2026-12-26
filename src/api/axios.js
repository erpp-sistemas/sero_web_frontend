import axios from 'axios'
import { avisarSesionTerminada, terminoSesion } from '../hooks/sesion'

const instance = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
})

// S02 (2026-11-23): en producción la web (Firebase) y el backend están en dominios distintos y la cookie "token"
// que pone el frontend no viaja al backend. Las rutas con authRequired también aceptan el token de localStorage
// en "Authorization: Bearer"; las demás rutas lo ignoran. Solo para esta instancia (la de nuestra API).
instance.interceptors.request.use((config) => {
    let token = null
    try {
        token = localStorage.getItem('token')
    } catch {
        token = null
    }
    if (token && !config.headers?.Authorization) {
        config.headers = config.headers ?? {}
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// S20: si la sesión venció o se cerró desde otro equipo, se avisa una vez y App.jsx lleva al inicio de sesión. Solo si la petición
// llevaba el token de ahora: una respuesta atrasada de la sesión anterior no saca a quien acaba de entrar.
instance.interceptors.response.use(undefined, (error) => {
    const fin = terminoSesion(error?.response)
    if (fin) {
        try {
            const token = localStorage.getItem('token')
            if (token && error.config?.headers?.Authorization === `Bearer ${token}`) avisarSesionTerminada(fin)
        } catch {
            // sin almacenamiento local no hay sesión que terminar
        }
    }
    return Promise.reject(error)
})

export default instance

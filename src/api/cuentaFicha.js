// S16 Información de la cuenta (beta): /cuenta-beta/*. Solo lectura, salvo la bitácora de "Mostrar" y del PDF.
import axios from './axios'

const params = ({ idPlaza, idServicio }, mas = {}) => ({ place_id: idPlaza, service_id: idServicio, ...mas })
const ruta = (cuenta, parte = '') => `/cuenta-beta/${encodeURIComponent(cuenta)}${parte}`

export const buscarPadronRequest = (contexto, q, signal) => axios.get('/cuenta-beta/buscar', { params: params(contexto, { q }), signal })
export const fichaRequest = (contexto, cuenta, dias) => axios.get(ruta(cuenta), { params: params(contexto, { dias }) })
export const seccionRequest = (contexto, cuenta, parte, mas) => axios.get(ruta(cuenta, `/${parte}`), { params: params(contexto, mas) })
export const propietarioRequest = (contexto, cuenta) => axios.post(ruta(cuenta, '/propietario'), null, { params: params(contexto) })
export const pdfRequest = (contexto, cuenta, dias, conPropietario) =>
	axios.get(ruta(cuenta, '/pdf'), { params: params(contexto, { dias, ...(conPropietario ? { propietario: 1 } : {}) }), responseType: 'blob', timeout: 120000 })

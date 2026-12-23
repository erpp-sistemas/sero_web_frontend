// S08-e Tablero de Dirección (/tablero/direccion): todas las plazas. Rutas nuevas de la web con sesión y permiso tablero_direccion.*.
// ctx = { desde y hasta (AAAA-MM, opcionales), dias }
import axios from './axios'

const params = ({ desde, hasta, dias }) => ({ ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}), ...(dias ? { dias } : {}) })

export const tableroDireccionRequest = (ctx) => axios.get('/tablero/direccion', { params: params(ctx), timeout: 60000 })
export const tableroDireccionExcelRequest = (ctx) => axios.get('/tablero/direccion/excel', { params: params(ctx), responseType: 'blob', timeout: 120000 })
// Los días de la persona para todas las plazas (los de cada plaza y servicio van aparte: api/diasPagos.js).
export const diasDireccionRequest = () => axios.get('/tablero/direccion/dias')
export const recordarDiasDireccionRequest = (dias) => axios.put('/tablero/direccion/dias', { dias })

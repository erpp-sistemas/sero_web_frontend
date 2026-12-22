// S08-b, c y d Tablero de Gerente (/tablero/gerente). Rutas nuevas de la web con sesión y permiso tablero_gerente.*.
// ctx = { idPlaza, idServicio, idProceso (opcional), desde y hasta (AAAA-MM, opcionales), dias }
import axios from './axios'

const params = ({ idPlaza, idServicio, idProceso, desde, hasta, dias }) => ({
	place_id: idPlaza, service_id: idServicio,
	...(idProceso ? { process_id: idProceso } : {}), ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}), ...(dias ? { dias } : {}),
})

export const tableroGerenteRequest = (parte, ctx) => axios.get(`/tablero/gerente/${parte}`, { params: params(ctx), timeout: 120000 })
// filtro = { colonia, color, semana }
export const tableroCuentasRequest = (ctx, filtro, pagina = 1) => axios.get('/tablero/gerente/territorio/cuentas', { params: { ...params(ctx), ...filtro, pagina }, timeout: 120000 })
export const tableroAsignarRequest = (ctx, filtro) => axios.get('/tablero/gerente/territorio/excel', { params: { ...params(ctx), ...filtro }, responseType: 'blob', timeout: 300000 })

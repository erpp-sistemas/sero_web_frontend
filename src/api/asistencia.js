// S14-a1: Asistencia (beta) y Mi asistencia. Rutas nuevas de la web; Reportes › Asistencia (la actual) sigue en su propio archivo.
import axios from './axios'

const largo = { timeout: 180000 }
export const asistenciaListaRequest = (periodo) => axios.get('/asistencia-beta', { params: periodo, ...largo })
export const asistenciaPersonaRequest = (id, periodo) => axios.get(`/asistencia-beta/persona/${id}`, { params: periodo, ...largo })
export const asistenciaDiaRequest = (id, fecha) => axios.get(`/asistencia-beta/persona/${id}/dia/${fecha}`, largo)
export const asistenciaPendientesRequest = () => axios.get('/asistencia-beta/pendientes')
export const asistenciaCambiosRequest = () => axios.get('/asistencia-beta/cambios', largo)
// S22-b: incidencias (se calculan al momento) y por qué una está justificada.
export const incidenciasRequest = (periodo) => axios.get('/asistencia-beta/incidencias', { params: periodo, ...largo })
export const justificarRequest = (datos) => axios.post('/asistencia-beta/justificaciones', datos)
export const deshacerJustificacionRequest = (id, datos) => axios.post(`/asistencia-beta/justificaciones/${id}/deshacer`, datos)
export const pedirCorreccionRequest = (datos) => axios.post('/asistencia-beta/correcciones', datos)
export const decidirCorreccionRequest = (id, decision, comentario) => axios.post(`/asistencia-beta/correcciones/${id}/decision`, { decision, comentario })
export const anularCorreccionRequest = (id, motivo) => axios.post(`/asistencia-beta/correcciones/${id}/anular`, { motivo })
export const cancelarCorreccionRequest = (id) => axios.post(`/asistencia-beta/correcciones/${id}/cancelar`)

const params = ({ personas, ...periodo }) => ({ ...periodo, ...(personas?.length ? { personas: personas.join(',') } : {}) })
export const revisarReporteRequest = (filtro) => axios.get('/asistencia-beta/reporte/revision', { params: params(filtro), ...largo })
export const descargarReporteRequest = (formato, filtro) => axios.get(`/asistencia-beta/reporte/archivo/${formato}`, { params: params(filtro), responseType: 'blob', ...largo })
export const entregasReporteRequest = () => axios.get('/asistencia-beta/reporte/entregas')
export const empresaAsistenciaRequest = () => axios.get('/asistencia-beta/empresa')
export const guardarEmpresaAsistenciaRequest = (datos) => axios.put('/asistencia-beta/empresa', datos)

// La persona sale de la sesión: aquí nunca se manda de quién.
export const miAsistenciaRequest = (periodo) => axios.get('/mi-asistencia', { params: periodo, ...largo })
export const miDiaRequest = (fecha) => axios.get(`/mi-asistencia/dia/${fecha}`, largo)
export const pedirMiCorreccionRequest = ({ fecha, horas, motivo, comentario }) => axios.post('/mi-asistencia/correcciones', { fecha, horas, motivo, comentario })
export const cancelarMiCorreccionRequest = (id) => axios.post(`/mi-asistencia/correcciones/${id}/cancelar`)

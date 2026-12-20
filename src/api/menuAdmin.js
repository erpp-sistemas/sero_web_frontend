// S07-d: editor del menú (Configuración › Menú). Todas las llamadas llevan la sesión. Cada cambio responde
// { cambio: { id_cambio, resumen }, estado } con el menú completo ya actualizado.
import axios from './axios'

export const obtenerMenuRequest = () => axios.get('/admin/menu')
export const historialMenuRequest = (limite = 100) => axios.get('/admin/menu/cambios', { params: { limite } })

export const crearSeccionRequest = (datos) => axios.post('/admin/menu/secciones', datos)
export const editarSeccionRequest = (id, datos) => axios.patch(`/admin/menu/secciones/${id}`, datos)
export const ordenarSeccionesRequest = (ids) => axios.put('/admin/menu/secciones/orden', { ids })
export const ordenarOpcionesRequest = (idSeccion, ids) => axios.put(`/admin/menu/secciones/${idSeccion}/orden`, { ids })

export const editarOpcionRequest = (id, datos) => axios.patch(`/admin/menu/opciones/${id}`, datos)
export const agregarOpcionRequest = (recurso, idSeccion) => axios.post('/admin/menu/opciones', { recurso, id_seccion: idSeccion })

export const deshacerCambioMenuRequest = (id) => axios.post(`/admin/menu/cambios/${id}/deshacer`, {})

// El menú lateral vuelve a pedir /me/menu cuando el editor cambia algo (hooks/useMenusUsuario).
export const EVENTO_MENU_CAMBIO = 'sero:menu-cambio'
export const avisarCambioDeMenu = () => window.dispatchEvent(new Event(EVENTO_MENU_CAMBIO))

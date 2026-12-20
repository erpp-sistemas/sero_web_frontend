// S02-H2.4: usuarios de la web (/admin/usuarios). Todas las llamadas llevan la sesión (cookie).
import axios from './axios'

export const obtenerMisPermisosRequest = () => axios.get('/me/permisos')

// S02-H2.6: menú lateral calculado con permisos (misma forma que /MenusUserId)
export const obtenerMiMenuRequest = () => axios.get('/me/menu')

export const obtenerCatalogosUsuariosRequest = () => axios.get('/admin/usuarios/catalogos')

export const listarUsuariosRequest = ({ buscar, idRol, idPlaza, estado, sinApp, sinPlazas } = {}) =>
	axios.get('/admin/usuarios', {
		params: {
			...(buscar ? { buscar } : {}),
			...(idRol ? { id_rol: idRol } : {}),
			...(idPlaza ? { id_plaza: idPlaza } : {}),
			...(sinApp ? { sin_app: '1' } : {}),
			...(sinPlazas ? { sin_plazas: '1' } : {}),
			estado: estado || 'activo',
		},
	})

export const obtenerUsuarioRequest = (id) => axios.get(`/admin/usuarios/${id}`)

export const crearUsuarioRequest = (datos) => axios.post('/admin/usuarios', datos)

export const editarUsuarioRequest = (id, datos) => axios.put(`/admin/usuarios/${id}`, datos)

export const cambiarEstadoUsuarioRequest = (id, activo) => axios.patch(`/admin/usuarios/${id}/estado`, { activo })

// La foto de una persona que ya existe se guarda sola, al subirla (docs/decisiones/usuarios-foto-y-asignaciones-inexistentes.md).
export const cambiarFotoUsuarioRequest = (id, foto) => axios.put(`/admin/usuarios/${id}/foto`, { foto })

export const cambiarAccesoAppRequest = (id, activo, contrasena) =>
	axios.patch(`/admin/usuarios/${id}/acceso-app`, contrasena ? { activo, contrasena } : { activo })

// S07-a: el acceso a la app (Firebase) lo hace el backend dentro de /admin/usuarios; la web ya no llama a /updateActiveUser.
// Las respuestas de estado y acceso-app traen app = { estado: 'sincronizada' | 'sin_documento' | 'apagada' | 'fallo', mensaje }.
// "Reintentar en la app": vuelve a quitar el acceso en Firebase cuando falló al desactivar.
export const reintentarAppRequest = (id) => axios.post(`/admin/usuarios/${id}/sincronizar-app`)

// S07-b: correo sugerido y posibles duplicados para el alta.
export const sugerenciasUsuarioRequest = ({ nombre, apellidoPaterno, apellidoMaterno }) =>
	axios.get('/admin/usuarios/sugerencias', { params: { nombre, apellido_paterno: apellidoPaterno, ...(apellidoMaterno ? { apellido_materno: apellidoMaterno } : {}) } })

// S07-b: acciones en grupo. aplicar=false es la vista previa (no cambia nada).
// accion: activar | desactivar | cambiar_jefe | agregar_alcance | quitar_alcance
export const loteUsuariosRequest = (cuerpo) => axios.post('/admin/usuarios/lote', cuerpo, { timeout: 120000 })

// Mensaje legible de un error de la API (lista de mensajes o { message }).
export const mensajeDeError = (error, porDefecto = 'Error del servidor, intenta de nuevo') => {
	const data = error?.response?.data
	if (Array.isArray(data) && data.length) return data.join(' ')
	if (data && typeof data.message === 'string') return data.message
	if (!error?.response) return 'No hay conexión con el servidor, intenta de nuevo'
	return porDefecto
}

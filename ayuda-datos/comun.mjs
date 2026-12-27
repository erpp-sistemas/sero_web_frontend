// S21-b: datos INVENTADOS para las imágenes de la ayuda. La web publicada abre sin sesión: aquí no va ningún nombre, cuenta,
// domicilio, monto ni foto reales, ni copiados ni "disfrazados". Todo se escribe a mano.
// Lo que sigue es el armazón (quién entró, su menú y sus permisos); cada módulo tiene su archivo aparte.

// El día y la hora que "ve" la web al tomar las imágenes: fijos, para que dos corridas den lo mismo.
export const AHORA = '2027-01-13T10:15:00-06:00'

export const PERSONA = { id_usuario: 9001, nombre: 'Persona de ejemplo' }
export const PLAZA = { id_plaza: 99, nombre_plaza: 'Plaza de ejemplo', id_servicio: 1, nombre_servicio: 'Predial', id_proceso: 1, nombre_proceso: '1ra carta' }

// Lo que la web guarda en el navegador al iniciar sesión. El "token" no es de nadie: no existe servidor que lo reciba.
export const sesion = () => ({
	token: 'ejemplo',
	'persist:root': JSON.stringify({
		user: JSON.stringify({
			user_id: PERSONA.id_usuario, name: PERSONA.nombre, birthdate: '', sex: '', personal_phone: '', work_phone: '', username: 'persona.ejemplo', profile_id: 1, profile: 'Superadmin', active: true, isAuthenticated: true,
			place_service_process: [{
				id_plaza: PLAZA.id_plaza, nombre_plaza: PLAZA.nombre_plaza,
				servicios: [{ id_servicio: PLAZA.id_servicio, nombre_servicio: PLAZA.nombre_servicio, procesos: [{ id_proceso: PLAZA.id_proceso, nombre_proceso: PLAZA.nombre_proceso }] }],
			}],
		}),
		contexto: JSON.stringify({ id_plaza: PLAZA.id_plaza, id_servicio: PLAZA.id_servicio, id_proceso: PLAZA.id_proceso }),
		_persist: JSON.stringify({ version: -1, rehydrated: true }),
	}),
})

// Peticiones que hace cualquier pantalla. permisos: los que necesita el módulo para verse completo.
export const comunes = (permisos) => ({
	'POST /verify': { id: PERSONA.id_usuario, username: 'persona.ejemplo' },
	'GET /me/permisos': {
		permisos, acciones: {}, id_usuario: PERSONA.id_usuario, id_rol: 1, rol: 'Superadmin', nivel: 1, id_rol_personalizado: null, rol_personalizado: null,
		alcance_total: true, alcance: [{ id_plaza: PLAZA.id_plaza, id_servicio: PLAZA.id_servicio, id_proceso: PLAZA.id_proceso }], activo: true,
	},
	'GET /me/menu': [],
	'POST /SubmenuAccessLog': {}, // la web anota qué opción se abrió; aquí no se guarda nada
	'GET /notifications/inbox': { userId: PERSONA.id_usuario, capabilities: { sos: false, support: false }, unavailable: [], truncated: [], items: [], generatedAt: AHORA, pollAfterMs: 60000 },
	// Sin recorridos que ofrecer: la tarjeta de bienvenida saldría encima de la imagen.
	'GET /me/ayuda': { recorridos: false, visto: {} },
})

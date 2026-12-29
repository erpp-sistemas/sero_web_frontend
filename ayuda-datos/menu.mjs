// S21: imagen de la ayuda del editor del Menú. Datos INVENTADOS: un menú de ejemplo.
import { comunes } from './comun.mjs'

const opcion = (id, recurso, nombre, ruta, orden) => ({ id_sub_menu: id, id_recurso: id, recurso, nombre, icono: '', ruta, orden, activo: true, roles_ver: [1], catalogo: { nombre, icono: '', redirige: null, nota: null }, avisos: [] })
const seccion = (id, codigo, nombre, orden, opciones) => ({ id_menu: id, id_recurso: id, codigo, nombre, icono: '', orden, activo: true, opciones, avisos: [] })

export const respuestas = {
	...comunes(['menus.read', 'menus.create', 'menus.update', 'menus.deactivate']),
	'GET /admin/menu': {
		secciones: [
			seccion(1, 'operacion_grupo', 'Operación', 1, [opcion(11, 'operacion', 'Hoy en campo', '/operacion', 1), opcion(12, 'operacion_fotos', 'Fotos de las visitas', '/operacion/fotos', 2)]),
			seccion(2, 'config_grupo', 'Configuración', 2, [opcion(21, 'usuarios', 'Usuarios', '/usuarios', 1), opcion(22, 'roles', 'Roles y permisos', '/roles-y-permisos', 2)]),
		],
		sin_seccion: [], fijas: [], pantallas: [], roles: [{ id_rol: 1, nombre: 'Superadmin', es_personalizado: false, personas: 1 }], iconos: [],
	},
}

export const tomas = [
	{
		nombre: 'menu-ordenar', ruta: '/configuracion/menu', ancho: 1140, listo: { marca: 'menu-secciones' },
		recorte: [{ marca: 'menu-secciones' }], arriba: true,
		marcas: [{ n: 1, en: { css: 'button[aria-label="Subir la sección Configuración"]' } }, { n: 1, en: { css: 'button[aria-label="Bajar la sección Operación"]' } }, { n: 3, en: { css: 'section[aria-label="Sección Operación"] button:has([data-testid="AddIcon"])' } }],
	},
]

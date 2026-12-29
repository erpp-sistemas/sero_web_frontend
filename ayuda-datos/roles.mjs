// S21: imagen de la ayuda de Roles y permisos. Datos INVENTADOS: roles y cantidades que no existen.
import { comunes } from './comun.mjs'

const rol = (id_rol, nombre, descripcion, personas) => ({ id_rol, nombre, descripcion, es_heredado: false, solo_app: false, es_personalizado: false, id_rol_base: null, rol_base: null, nivel: 2, version: 1, activo: true, permisos: 6, personas, asignaciones: 0, puede_editar: true })
const COLUMNAS = { read: 'Ver', create: 'Crear', update: 'Cambiar', export: 'Descargar' }
const pantalla = (codigo, nombre, acciones) => ({ codigo, nombre, tipo: 'pantalla', acciones: acciones.map((a) => ({ accion: a, codigo: `${codigo}.${a}`, nombre: `${nombre} · ${COLUMNAS[a]}` })) })

export const respuestas = {
	...comunes(['roles.read', 'roles.update', 'roles.create', 'roles.deactivate', 'operacion.read', 'operacion.export', 'operacion_fotos.read', 'operacion_fotos.create', 'operacion_fotos.update', 'predio_posicion.read', 'predio_posicion.update', 'predio_posicion.export']),
	'GET /admin/roles': [rol(3, 'Coordinador', 'Lleva a un equipo de gestores.', 4), rol(2, 'Gerente', 'Responde por una plaza.', 1), rol(4, 'Gestor', 'Visita predios con la app.', 18)],
	'GET /admin/roles/catalogo': {
		acciones: Object.entries(COLUMNAS).map(([codigo, nombre], i) => ({ codigo, nombre, descripcion: '', orden: i + 1, es_especial: false })),
		grupos: [{ codigo: 'operacion_grupo', nombre: 'Operación', tipo: 'menu', acciones: [], pantallas: [pantalla('operacion', 'Hoy en campo', ['read', 'export']), pantalla('operacion_fotos', 'Fotos de las visitas', ['read', 'create', 'update']), pantalla('predio_posicion', 'Posiciones de predios', ['read', 'update', 'export'])] }],
	},
	'GET /admin/roles/3': { ...rol(3, 'Coordinador', 'Lleva a un equipo de gestores.', 4), permisos: ['operacion.read', 'operacion_fotos.read', 'operacion_fotos.create', 'predio_posicion.read'] },
}

export const tomas = [
	{
		nombre: 'roles-cambiar', ruta: '/roles-y-permisos?rol=3', ancho: 1280, listo: { boton: 'Revisar y guardar' },
		antes: [{ clic: { css: 'input[aria-label^="Hoy en campo · Descargar"]' } }],
		recorte: [{ marca: 'roles-lista' }, { marca: 'roles-guardar' }], arriba: true,
		marcas: [{ n: 1, en: { css: 'nav[aria-label="Roles"] button[aria-current="true"]' } }, { n: 2, en: { css: 'input[aria-label^="Hoy en campo · Descargar"]' } }, { n: 3, en: { boton: 'Revisar y guardar' } }],
	},
]

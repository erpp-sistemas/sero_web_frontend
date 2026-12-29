// S21: imágenes de la ayuda de Usuarios. Datos INVENTADOS (ver comun.mjs y operacion.mjs): personas y correos que no existen.
import { comunes } from './comun.mjs'
import { GESTORES } from './operacion.mjs'

const [ID] = GESTORES.alma
const PERMISOS = ['usuarios.read', 'usuarios.create', 'usuarios.update', 'usuarios.deactivate', 'tipo_cuenta.update']
const rol = (id_rol, nombre, descripcion) => ({ id_rol, nombre, descripcion, es_heredado: false, solo_app: false, nivel: id_rol === 4 ? 1 : 2, nivel_jefe: null, sin_jefe: false })

export const respuestas = {
	...comunes(PERMISOS),
	'GET /admin/usuarios/catalogos': {
		roles: [{ ...rol(1, 'Superadmin', 'Puede todo.'), nivel: 9 }, rol(3, 'Coordinador', 'Lleva a un equipo de gestores.'), rol(4, 'Gestor', 'Visita predios con la app.')],
		permisos: [], roles_personalizados: [], base_por_rol: { 3: [], 4: [] }, arbol: [{ id_plaza: 99, nombre: 'Plaza de ejemplo', servicios: [{ id_servicio: 1, nombre: 'Predial', procesos: [{ id_proceso: 1, nombre: '1ra carta' }] }] }],
		sexos: [{ id_sexo: 1, nombre: 'Femenino' }, { id_sexo: 2, nombre: 'Masculino' }], jefes: [], jefes_vigentes: {},
	},
	[`GET /admin/usuarios/${ID}`]: {
		id_usuario: ID, nombre: 'Alma', apellido_paterno: 'Robles', apellido_materno: 'Duarte', fecha_nacimiento: '1990-05-10', id_sexo: 1, telefono_personal: '', telefono_empresa: '', activo: true, fecha_baja: null, motivo_sin_fecha: null, fecha_ingreso: '2026-03-01',
		tiene_acceso: true, usuario: 'persona@ejemplo.com', acceso_web: false, acceso_app: true, id_rol: 4, rol: 'Gestor', rol_heredado: false, id_rol_personalizado: null, rol_personalizado: null, id_supervisor: null, supervisor: null,
		alcance: [{ id_plaza: 99, id_servicio: 1, id_proceso: 1 }], excepciones: [], tipo_cuenta: { tipo: 'persona', tipo_texto: 'Persona', vigencias: [], cambios: [] }, movimientos: [], foto: '', permisos: [], alcance_inexistente: [],
	},
}

export const tomas = [
	{
		nombre: 'usuarios-alta', ruta: '/usuarios/nuevo', ancho: 1140, listo: { boton: 'Generar una' },
		recorte: [{ css: '#usuario-contrasena' }, { css: '#usuario-id_rol' }, { boton: 'Copiar de otra persona' }], orilla: 12, alto: 940,
		marcas: [{ n: 2, en: { boton: 'Generar una' } }, { n: 3, en: { css: '#usuario-id_rol' } }],
	},
	{
		nombre: 'usuarios-baja', ruta: `/usuarios/${ID}`, ancho: 1140, listo: { boton: 'Desactivar cuenta…' },
		antes: [{ clic: { boton: 'Desactivar cuenta…' } }, { esperar: { css: '.MuiDialog-paper' } }],
		recorte: [{ css: '.MuiDialog-paper' }],
		marcas: [{ n: 3, en: { css: '.MuiDialog-paper input[type="date"]' } }, { n: 3, en: { texto: 'Fecha desconocida' } }, { n: 4, en: { boton: 'Desactivar' } }],
	},
	{
		nombre: 'usuarios-tipo', ruta: `/usuarios/${ID}`, ancho: 1140, listo: { marca: 'usuarios-asistencia' },
		recorte: [{ marca: 'usuarios-asistencia' }], arriba: true,
		marcas: [{ n: 2, en: { css: 'button[aria-label="Cambiar si es de una persona de la nómina"]' } }, { n: 4, en: { css: 'button[aria-label="Cambiar si registra su entrada y salida"]' } }],
	},
]

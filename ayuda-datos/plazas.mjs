// S21: imágenes de la ayuda de Plazas y servicios. Datos INVENTADOS: plaza, porcentaje y fechas que no existen.
import { comunes, PLAZA } from './comun.mjs'

const P = PLAZA.id_plaza
const vigencia = { id: 1, id_servicio: 1, desde: '2027-01-04', obligatorio: true, dias: '12345', comentario: '', reemplaza_a: null, creado_en: '2027-01-02T10:00:00', anulado_en: null, anulado_comentario: null, creado_por: 'Persona de ejemplo', anulado_por: null }

export const respuestas = {
	...comunes(['plazas.read', 'plazas.update']),
	'GET /admin/catalogo': {
		plazas: [{ id_plaza: P, nombre: PLAZA.nombre_plaza ?? 'Plaza de ejemplo', activo: true, orden: 1, latitud: 19.41, longitud: -99.11, radius: 5000, id_horario: null, estado_republica: 'Ejemplo', have_service_public: false, personas: 18, combinaciones: [{ id_plaza_servicio_proceso: 1, id_plaza: P, id_servicio: 1, id_proceso: 1, personas: 18 }] }],
		servicios: [{ id_servicio: 1, nombre: 'Predial', activo: true, orden: 1, icono_app_movil: '' }],
		procesos: [{ id_proceso: 1, nombre: '1ra carta', activo: true, url_aplicacion_movil: '', imagen: '', tabla_gestion: '', procedimiento_almacenado_gestion: '' }],
		tareas: [], horarios: [], puede_crear_plaza: true,
	},
	[`GET /admin/catalogo/plazas/${P}/comision`]: {
		mes_actual: '2027-01', mes_minimo: '2026-01', mes_maximo: '2027-12',
		servicios: [{ id_servicio: 1, nombre: 'Predial', actual: { porcentaje: 12, desde: '2027-01' }, version: '1', aviso_fichas: null, proxima: null, vigencias: [{ id: 1, porcentaje: 12, desde: '2027-01', creado_en: '2027-01-02T10:00:00', creado_por: 'Persona de ejemplo', anulado_en: null }] }],
	},
	[`GET /admin/catalogo/plazas/${P}/checada`]: {
		hoy: '2027-01-13', desde_minimo: '2026-01-01', desde_maximo: '2027-12-31', dias_inicial: '12345',
		grupos: [{ clave: 'servicio-1', grupo: 'servicio', id_servicio: 1, nombre: 'Predial', version: '1', actual: vigencia, proxima: null, vigencias: [vigencia] }],
	},
}

export const tomas = [
	{
		nombre: 'plazas-comision', ruta: `/plazas-servicios?plaza=${P}`, ancho: 1140, listo: { css: '[data-ayuda="plazas-comision"] h3' },
		recorte: [{ seccion: 'Porcentaje de comisión' }], arriba: true,
		marcas: [{ n: 2, en: { css: '#comision-capturar-1' } }],
	},
	{
		nombre: 'plazas-checada', ruta: `/plazas-servicios?plaza=${P}`, ancho: 1140, listo: { css: '[data-ayuda="plazas-checada"] button' },
		recorte: [{ seccion: '¿Desde cuándo es obligatorio checar?' }], arriba: true,
		marcas: [{ n: 2, en: { css: 'button[aria-label^="Cambiar la fecha de"]' } }],
	},
]

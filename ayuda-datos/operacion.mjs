// S21: lo que comparten las imágenes de Operación. Datos INVENTADOS (ver comun.mjs): nombres, cuentas y calles que no existen.
import { EVIDENCIA, FACHADA } from './fotos-ejemplo.mjs'
import { PERSONA, PLAZA } from './comun.mjs'

export const HOY = '2027-01-13'
export const hora = (h, dia = HOY) => `${dia}T${h}:00`
export const GESTORES = { alma: [9101, 'Alma Robles Duarte'], bruno: [9103, 'Bruno Cisneros Lara'], carla: [9102, 'Carla Medina Ortiz'], daniel: [9104, 'Daniel Ponce Rivas'], elisa: [9105, 'Elisa Tapia Moreno'], fabian: [9106, 'Fabián Quiroz Salas'] }
export const CONTEXTO = { id_plaza: PLAZA.id_plaza, id_servicio: PLAZA.id_servicio, id_proceso: PLAZA.id_proceso }
export const MOTIVOS = {
	foto: [{ clave: 'no_subio', texto: 'La foto no subió desde el teléfono' }, { clave: 'mal_tipo', texto: 'El tipo de foto está mal' }, { clave: 'otra', texto: 'Otro' }],
	deshacer: [{ clave: 'error', texto: 'Me equivoqué' }, { clave: 'otra', texto: 'Otro' }],
}
export const PUEDE_FOTOS = { ver_ajustes: true, agregar: true, editar: true, ocultar: true, reglas: { dias_libres: 14, dias_maximo: 90, pasadas: true, sin_limite: true } }

let serie = 500
export const FOTO = (tipo, h, datos = {}) => ({
	id: (serie += 1), tipo: tipo === 'fachada' ? 'Foto de fachada predio' : 'Foto de evidencia predio', clase: tipo, url: tipo === 'fachada' ? FACHADA : EVIDENCIA, mini: null,
	fecha: hora(h), fecha_captura: hora(h), hora_fuente: 'campo', subida_web: false, origen: 'app', principal: true, oculta: false, tipo_cambiado: false, tipo_original: null, ...datos,
})

// Una visita de la línea de tiempo. n: su número en el día; minutos: desde la anterior.
export const VISITA = (n, h, cuenta, datos = {}) => ({
	numero: n, id: 70000 + n, hora: hora(h), hora_guardada: null, cuenta, estatus_predio: 'Predio localizado', tarea: 'Entrega de carta invitación', latitud: 19.4 + n / 1000, longitud: -99.1 - n / 1000,
	estado: 'completa', faltan: [], sin_fachada: false, sin_evidencia: false, sin_ubicacion: false, comparten_fotos: 0, fotos: [FOTO('fachada', h), FOTO('evidencia', h)], completa_web: false,
	ajustes: [], ajustes_pendientes: 0, segundos_desde_anterior: n === 1 ? null : 900, minutos_desde_anterior: n === 1 ? null : 15, metros_desde_anterior: n === 1 ? null : 180, hueco_previo_minutos: null, rapida: false,
	domicilio: `Calle Muestra ${n * 4}, Colonia Ejemplo`, metros_domicilio: 12, domicilio_origen: 'padron', domicilio_verificada: false, predio: { latitud: 19.4 + n / 1000, longitud: -99.1 - n / 1000, origen: 'padron' },
	posicion_predio: 'confiable', cuentas_en_el_punto: 1, lejos_domicilio: false, ubicacion_corregida: false, ubicacion_original: null, metros_original_domicilio: null, correccion_vigente: null, correccion_pendiente: null, correcciones: [],
	domicilio_latitud: 19.4 + n / 1000, domicilio_longitud: -99.1 - n / 1000, para_revisar: [], cambios: [], ...datos,
})

export const AYUDA_PERSONA = PERSONA

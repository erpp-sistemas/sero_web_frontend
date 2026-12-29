// S21: imágenes de la ayuda de Hoy en campo y del día de un gestor. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { AHORA, PERSONA, comunes } from './comun.mjs'
import { CONTEXTO, FOTO, GESTORES, HOY, MOTIVOS, PUEDE_FOTOS, VISITA, hora } from './operacion.mjs'

const GESTOR = (clave, datos) => ({
	id_usuario: GESTORES[clave][0], nombre: GESTORES[clave][1], asignado: true, entrada: hora('09:02'), salida: null, visitas: 9, completas: 9, incompletas: 0, pendientes: 40, por_sincronizar: 0, sin_evidencia: 0,
	ultima_llegada_fotos: null, localizados: 8, prom_entre_seg: 480, max_entre_seg: 900, primera_visita: hora('09:10'), ultima_visita: hora('10:05'), bateria: 82, bateria_hora: hora('10:05'), ultima_cuenta: '990011',
	espera_mayor: { desde: hora('09:20'), hasta: hora('09:35'), segundos: 900 }, horas_movidas: [], estado: 'trabajando', tarde: false, suele_empezar: '09:05', sin_registro_entrada: false, debe_checar: true,
	minutos_desde_ultima_visita: 10, minutos_entre_visitas: 8, pct_incompletas: 0, incompletas_altas: false, bateria_baja: false, sin_sincronizar_anterior: 0, hueco_largo: false, minutos_desde_actividad: 10, ...datos,
})
const gestores = [
	GESTOR('daniel', { estado: 'sin_entrada', entrada: null, visitas: 0, completas: 0, localizados: 0, ultima_visita: null, primera_visita: null, prom_entre_seg: null, max_entre_seg: null, espera_mayor: null, minutos_desde_ultima_visita: null }),
	GESTOR('bruno', { estado: 'sin_actividad', minutos_sin_actividad: 95, ultima_visita: hora('08:40'), minutos_desde_ultima_visita: 95, visitas: 3, completas: 3, localizados: 3 }),
	GESTOR('alma', { visitas: 11, completas: 8, incompletas: 1, por_sincronizar: 2 }),
	GESTOR('carla', { visitas: 10, completas: 7, sin_sincronizar_anterior: 4, por_sincronizar: 3 }),
	GESTOR('fabian', { visitas: 9, completas: 9, ultima_visita: hora('10:12'), minutos_desde_ultima_visita: 3 }),
]
const casos = (claves, detalle) => claves.map((k) => ({ id_usuario: GESTORES[k][0], nombre: GESTORES[k][1], detalle }))
const alerta = (tipo, gravedad, texto, claves, detalle = '') => ({ tipo, gravedad, texto, casos: casos(claves, detalle), directo: false })

const hoy = {
	modo: 'en_curso', generado_en: hora('10:15'), fecha: HOY, hora_referencia: '10:15', hora_simulada: false, horario: { entrada: '09:00', tolerancia: '09:15', salida: '18:00' }, dia_inhabil: false, feriado: null,
	checar: { obligatorio: true, texto: '', posible_falla: false }, reglas: { minutos_sin_actividad: 60, minutos_gracia_foto: 20, bateria_baja: 20, pct_incompletas_alto: 20, min_visitas_evaluadas: 5, minutos_lote: 20, hueco_minutos: 45 },
	alertas: [
		alerta('sin_entrada', 'error', '1 gestor no ha checado entrada', ['daniel'], 'Suele empezar a las 09:05.'),
		alerta('sin_actividad', 'advertencia', '1 gestor lleva más de una hora sin visitas', ['bruno'], 'Última visita a las 08:40.'),
		alerta('fotos_ayer', 'advertencia', '1 gestor no ha subido las fotos de ayer', ['carla'], '4 visitas esperan sus fotos.'),
	],
	indicadores: {
		trabajando: 4, trabajaron: 4, no_trabajaron: 0, asignados: 5, con_visitas: 4, con_visitas_sin_asignar: 0, sin_entrada: 1, sin_visitas: 1, sin_actividad: 1, visitas: 33, promedio_a_esta_hora: 30, promedio_dia: 92, variacion_pct: 10, dias_promedio: 10,
		completas: 27, incompletas: 1, pendientes: 210, por_sincronizar: 5, localizados: 28, no_localizados: 5, ubicaciones_corregidas: 0, sincronizadas: 28, evaluando_dia: false, pct_completas: null,
	},
	conteos: { sin_entrada: 1, sin_actividad: 1, trabajando: 3, aun_no_entra: 0, sin_visitas: 0, sin_visitas_tarde: 0, termino: 0, no_trabajo: 0 },
	gestores,
	mapa: gestores.filter((g) => g.ultima_visita).map((g, i) => ({ id_usuario: g.id_usuario, nombre: g.nombre, estado: g.estado, minutos_sin_actividad: null, latitud: 19.4 + i / 100, longitud: -99.1 - i / 100, ultima_visita: g.ultima_visita })),
}

const visitas = [
	VISITA(1, '09:10', '990011'),
	VISITA(2, '09:24', '990012', { estado: 'incompleta', sin_fachada: true, faltan: ['Falta la foto de fachada'], fotos: [FOTO('evidencia', '09:24')] }),
	VISITA(3, '09:31', '990013', { rapida: true, segundos_desde_anterior: 60, minutos_desde_anterior: 1, metros_desde_anterior: 420, para_revisar: ['rapida'] }),
	VISITA(4, '09:52', '990014', { estado: 'incompleta', sin_ubicacion: true, latitud: 0, longitud: 0, faltan: ['Falta la ubicación'], posicion_predio: 'confiable' }),
]
const dia = {
	generado_en: hora('10:15'), fecha: HOY, en_curso: true, hora_simulada: false, gestor: { id_usuario: GESTORES.alma[0], nombre: GESTORES.alma[1], entrada: hora('09:02'), salida: null, debe_checar: true },
	horario: { entrada: '09:00', salida: '18:00' }, reglas: { hueco_minutos: 45, rapida_segundos: 120, rapida_metros: 300, lejos_metros: 500 },
	resumen: {
		visitas: 4, completas: 2, completas_web: 0, ajustes_pendientes: 0, incompletas: 2, pendientes: 40, por_sincronizar: 0, primera_visita: hora('09:10'), ultima_visita: hora('09:52'), minutos_entre_visitas: 14,
		huecos: 0, minutos_en_huecos: 0, rapidas: 1, lejos_domicilio: 0, predio_no_confiable: 0, horas_movidas: 0, ubicaciones_corregidas: 0, correcciones_pendientes: 0, metros_recorridos_aprox: 1200,
	},
	asignaciones: { pendientes: 40, atendidas_hoy: 4 }, sincronizacion: { ultima_llegada: null, evaluando: false, minutos_lote: 20 },
	puede_fotos: PUEDE_FOTOS, puede_ubicacion: { ver: true, corregir: true }, motivos: MOTIVOS, visitas,
}

const Q = `?dias=60`
export const respuestas = {
	...comunes(['operacion.read', 'operacion.export', 'operacion_completar.read', 'operacion_fotos.read', 'operacion_fotos.create', 'operacion_fotos.update', 'operacion_fotos.deactivate', 'operacion_ubicacion.read', 'operacion_ubicacion.create', 'predio_posicion.update']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /operacion/hoy': hoy,
	[`GET /operacion/gestor/${GESTORES.alma[0]}/dia`]: dia,
}
export const contexto = CONTEXTO
export const persona = PERSONA
export const ahora = AHORA
export const dias = Q

const DIA = `/operacion/gestor/${GESTORES.alma[0]}?fecha=${HOY}`
export const tomas = [
	{
		nombre: 'hoy-apoyo', ruta: '/operacion', ancho: 1140, listo: { marca: 'hoy-gestores' },
		recorte: [{ marca: 'hoy-gestores' }], arriba: true,
		marcas: [{ n: 3, en: { encabezado: 'Qué pasa ahora' } }, { n: 4, en: { encabezado: 'Qué le falta' } }, { n: 5, en: { texto: 'Daniel Ponce Rivas' } }],
	},
	{
		nombre: 'hoy-dia', ruta: DIA, ancho: 900, listo: { marca: 'gestor-linea' },
		recorte: [{ marca: 'gestor-linea' }], arriba: true, alto: 560,
		marcas: [{ n: 4, en: { texto: 'Falta la foto de fachada' } }],
	},
	{
		nombre: 'hoy-corregir', ruta: DIA, ancho: 900, listo: { marca: 'gestor-linea' },
		recorte: [{ marca: 'gestor-linea' }], arriba: true, alto: 620,
		marcas: [{ n: 2, en: { boton: 'Agregar la foto que falta' } }, { n: 3, en: { boton: 'Corregir ubicación de la visita' } }],
	},
]

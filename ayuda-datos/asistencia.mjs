// S21: imágenes de la ayuda de Asistencia. Datos INVENTADOS (ver comun.mjs y operacion.mjs): personas, horas y folios que no existen.
import { comunes } from './comun.mjs'
import { GESTORES, hora } from './operacion.mjs'

const [ID, NOMBRE] = GESTORES.alma
const CHECAR = { obligatorio: 'todo', texto: 'Checar es obligatorio desde el 04/01/2027.' }
const SIN = { entrada: null, comida_inicio: null, comida_fin: null, salida: null }
const dia = (fecha, nombreDia, estado, texto, entrada, salida, minutos) => {
	const horas = { ...SIN, entrada: entrada && hora(entrada, fecha), salida: salida && hora(salida, fecha) }
	return { fecha, dia: nombreDia, estado, estado_texto: texto, notas: [], original: horas, vigente: horas, corregidos: [], minutos, minutos_comida: null, como: null, registros: entrada ? 2 : 0, plaza: 'Plaza de ejemplo', horario: null, sin_jornada: null, debe_checar: true }
}
const DIAS = [
	dia('2027-01-04', 'lunes', 'completo', 'Completo', '08:58', '17:05', 487),
	dia('2027-01-05', 'martes', 'sin_salida', 'Sin salida', '09:03', null, null),
	dia('2027-01-06', 'miércoles', 'sin_registro', 'Sin registro', null, null, null),
	dia('2027-01-07', 'jueves', 'completo', 'Completo', '09:00', '17:00', 480),
]
const resumen = { dias: 3, minutos: 967, dias_con_horas: 2, sin_salida: 1, revisar: 0, sin_registro: 1, corregidos: 0 }
const fila = (g, i) => ({
	id: g[0], nombre: g[1], rol: 'Gestor', puesto: 'Gestor de campo', id_area: 1, area: 'Campo', activo: true, id_jefe: null, jefe: null, tipo: 'persona', tipo_texto: 'Persona', baja_desconocida: null, con_horario: false, sin_jornada: [], exento_todo: false,
	dias: 4 - i, minutos: 1920 - i * 480, dias_con_horas: 4 - i, sin_salida: i, revisar: 0, sin_registro: 0, corregidos: 0, por_atender: { sin_salida: i, revisar: 0, sin_registro: 0 }, plazas: ['Plaza de ejemplo'], por_aprobar: 0,
})
const incidencia = (g, fecha, tipo, titulo, detalle) => ({ id_usuario: g[0], nombre: g[1], plazas: ['Plaza de ejemplo'], fecha, tipo, titulo, detalle, estado: 'por_revisar', propia: false, justificacion: null })
const TIPOS = { sin_entrada: 'Trabajó sin checar entrada', sin_salida: 'No checó salida', sin_visitas: 'Checó y no hizo visitas', no_trabajo: 'No trabajó' }

export const respuestas = {
	...comunes(['asistencia_beta.read', 'asistencia_beta.export', 'asistencia_incidencia.read', 'asistencia_incidencia.update', 'asistencia_correccion.create', 'asistencia_todas.read']),
	'GET /asistencia-beta': {
		desde: '2027-01-01', hasta: '2027-01-15', ve_todas: true, personas: [fila(GESTORES.alma, 0), fila(GESTORES.bruno, 1)], ocultas: [], checar: CHECAR,
		totales: { personas: 2, dias: 7, minutos: 3360, sin_salida: 1, revisar: 0, sin_registro: 0, corregidos: 0, por_atender: { sin_salida: 1, revisar: 0, sin_registro: 0 } }, avisos: { por_decidir: 0, esperan_a_otros: 0, mias: 0, nadie_puede: 0 }, sin_rh: false, cambios: 0,
	},
	[`GET /asistencia-beta/persona/${ID}`]: {
		desde: '2027-01-01', hasta: '2027-01-15', plazo_dias: 7, motivos: [], quien_decide: 'Las correcciones las decide su jefe directo', checar: CHECAR, por_atender: { sin_salida: 1, revisar: 0, sin_registro: 1 },
		persona: { id: ID, nombre: NOMBRE, rol: 'Gestor', puesto: 'Gestor de campo', id_area: 1, area: 'Campo', ingreso: '2026-03-01', baja: null, activo: true, id_jefe: null, jefe: null, tipo: 'persona', tipo_texto: 'Persona', baja_desconocida: null, con_horario: false, resumen, sin_jornada: [], exento_todo: false, falta_curp: false },
		dias: DIAS, correcciones: [],
	},
	'GET /asistencia-beta/incidencias': {
		desde: '2027-01-01', hasta: '2027-01-15', hoy: '2027-01-13', checar: CHECAR, dias: [], plazas_sin_leer: [], avisos: [], tipos: TIPOS,
		explica: { sin_entrada: '', sin_salida: '', sin_visitas: '', no_trabajo: '' }, razones: [{ clave: 'permiso', texto: 'Permiso' }], como_reporto: [{ clave: 'telefono', texto: 'Por teléfono' }],
		incidencias: [
			incidencia(GESTORES.alma, '2027-01-05', 'sin_salida', TIPOS.sin_salida, 'Entró a las 09:03 y no hay salida.'),
			incidencia(GESTORES.bruno, '2027-01-06', 'no_trabajo', TIPOS.no_trabajo, 'No hay checadas ni visitas.'),
		],
	},
	[`GET /asistencia-beta/persona/${ID}/dia/2027-01-05`]: {
		persona: { id: ID, nombre: NOMBRE }, plazo_dias: 7, quien_decide: 'Las correcciones las decide su jefe directo', dia: DIAS[1],
		registros: [], visitas: { total: 0, primera: null, ultima: null }, visitas_error: false, cambios: [], correcciones: [], incidencias: [], justificaciones: [],
	},
	'GET /asistencia-beta/reporte/revision': { empresa: { razon_social: 'Empresa de ejemplo, S.A.', rfc: null, registro_patronal: null }, personas: 2, dias: 7, cabe_en_pdf: true, maximo_pdf: 2000, sin_curp: [GESTORES.bruno[1]], sin_puesto: [], sin_salida: 1, revisar: 0, por_aprobar: 0 },
	'GET /asistencia-beta/reporte/entregas': { entregas: [] },
	'GET /asistencia-beta/empresa': { empresa: { razon_social: 'Empresa de ejemplo, S.A.', rfc: null, registro_patronal: null } },
}

const PERIODO = 'desde=2027-01-01&hasta=2027-01-15'

export const tomas = [
	{
		nombre: 'asistencia-leer', ruta: `/asistencia-beta/persona/${ID}?${PERIODO}`, ancho: 1140, listo: { marca: 'asistencia-dias' },
		recorte: [{ marca: 'asistencia-dias' }], arriba: true,
		marcas: [{ n: 2, en: { texto: '08:58' } }, { n: 3, en: { texto: 'Sin salida' } }, { n: 4, en: { texto: 'Ver ›' } }],
	},
	{
		nombre: 'asistencia-incidencias', ruta: `/asistencia-beta?vista=incidencias&${PERIODO}`, ancho: 1140, listo: { texto: 'Entró a las 09:03 y no hay salida.' },
		recorte: [{ css: 'table[aria-label="Incidencias"]' }], arriba: true, orilla: 2,
		marcas: [{ n: 2, en: { texto: 'No checó salida' } }, { n: 4, en: { texto: 'No trabajó' } }],
	},
	{
		nombre: 'asistencia-corregir', ruta: `/asistencia-beta?vista=incidencias&${PERIODO}`, ancho: 1140, listo: { texto: 'Entró a las 09:03 y no hay salida.' },
		antes: [{ clic: { css: `button[aria-label^="Corregir: ${NOMBRE}"]` } }, { esperar: { css: '#pedir-que' } }, { clic: { css: '#pedir-que input' } }, { escribir: { css: '#pedir-salida' }, texto: '17:00' }],
		recorte: [{ css: '.MuiDialog-paper' }],
		marcas: [{ n: 2, en: { css: '#pedir-que' } }, { n: 3, en: { css: '#pedir-salida' } }, { n: 4, en: { boton: 'Pedir corrección' } }],
	},
	{
		nombre: 'asistencia-reporte', ruta: `/asistencia-beta?vista=reporte&${PERIODO}`, ancho: 1140, listo: { boton: 'Descargar reporte' },
		recorte: [{ seccion: 'Reporte para la autoridad' }], arriba: true,
		marcas: [{ n: 2, en: { css: '#reporte-personas' } }, { n: 3, en: { css: '.MuiAlert-standardWarning' } }, { n: 4, en: { boton: 'Descargar reporte' } }],
	},
]

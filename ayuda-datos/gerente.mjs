// S21-d: imágenes de la ayuda del Tablero de Gerente. Datos INVENTADOS (ver comun.mjs): colonias, personas, cuentas y montos.
// La forma de cada respuesta es la del servidor; se compara con `npm run ayuda:imagenes -- gerente --forma`.
import { semaforo } from '../src/tema/tokens.js'
import { PLAZA, comunes } from './comun.mjs'

const COLORES = ['negro', 'gris', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco']
const HOY = '2027-01-13'
const PERIODO = { mes_desde: '2027-01', mes_hasta: '2027-01', meses: 1, parcial: true, desde: '2027-01-01', hasta: HOY, anterior: { mes_desde: '2026-12', mes_hasta: '2026-12', desde: '2026-12-01', hasta: '2026-12-13' } }
const COMUN = { hoy: HOY, periodo: PERIODO, dias: 60, ve_dinero: true }
const ADEUDO = { mes: '2027-01', corte: '2027-01-08', pedido: '2027-01' }

// Cuentas por color, en el orden de COLORES.
const COLONIA = (colonia, n, datos) => {
	const porColor = Object.fromEntries(COLORES.flatMap((k, i) => [[k, n[i]], [`adeudo_${k}`, n[i] * 2150]]))
	const cuentas = n.reduce((s, x) => s + x, 0)
	return { colonia, cuentas, visitas: 0, visitadas: 0, adeudo: cuentas * 2150, ...porColor, lat: 20, lon: -100, sin_posicion: 0, pagos_validos: 0, monto_valido: 0, ...datos }
}
const colonias = [
	COLONIA('Colonia Ejemplo', [48, 40, 22, 18, 20, 30, 130, 12], { visitas: 120, visitadas: 96, pagos_validos: 31, monto_valido: 128400 }),
	COLONIA('Colonia Muestra', [22, 30, 14, 16, 18, 24, 128, 8], { visitas: 104, visitadas: 88, pagos_validos: 27, monto_valido: 112300 }),
	COLONIA('Colonia Prueba', [130, 24, 6, 8, 6, 10, 24, 2], { visitas: 40, visitadas: 34, pagos_validos: 8, monto_valido: 34150 }),
	COLONIA('Colonia Modelo', [10, 62, 9, 11, 12, 16, 58, 2], { visitas: 60, visitadas: 44, pagos_validos: 14, monto_valido: 61800 }),
	COLONIA('Colonia Ilustrativa', [8, 14, 30, 12, 14, 18, 50, 4], { visitas: 48, visitadas: 30, pagos_validos: 11, monto_valido: 47900 }),
	COLONIA('Colonia Demostración', [12, 10, 4, 6, 8, 12, 64, 4], { visitas: 40, visitadas: 26, pagos_validos: 5, monto_valido: 27800 }),
]
const sumar = (campo) => colonias.reduce((s, c) => s + c[campo], 0)
const total = Object.fromEntries(['cuentas', 'visitas', 'visitadas', 'adeudo', ...COLORES.flatMap((k) => [k, `adeudo_${k}`])].map((k) => [k, sumar(k)]))

const FOCOS = (n, monto) => Object.fromEntries(['listos', 'incompletos', 'fuera_de_rango', 'posterior', 'sin_gestion', 'no_cartera', 'periodo_no_valido'].map((k, i) => [k, { n: n[i], monto: monto[i] }]))
const MES = (mes, n, monto) => ({
	mes, focos: Object.fromEntries(Object.entries(FOCOS(n, monto)).map(([k, v]) => [k, { ...v, cuentas: v.n }])),
	pagos: n.reduce((s, x) => s + x, 0), reportado: monto.reduce((s, x) => s + x, 0), validos: n[0] + n[1], monto_valido: monto[0] + monto[1],
})
const PAGOS = { pagos: 214, validos: 96, monto: 412350, focos: FOCOS([88, 8, 14, 12, 70, 16, 6], [393900, 18450, 38200, 41100, 265000, 52000, 17600]) }
const VISITAS = { visitas: 412, completas: 371, incompletas: 29, por_sincronizar: 12, localizados: 318, gestores: 6, pct_completas: 92.8 }
const VISITAS_ANTES = { visitas: 388, completas: 345, incompletas: 43, por_sincronizar: 0, localizados: 290, gestores: 6, pct_completas: 88.9 }

const GESTOR = (id, nombre, grupo, datos) => ({
	id_usuario: id, nombre, asignado: true, id_coordinador: null, coordinador: null, grupo, atencion: [], apoyo: [], jornadas: 8, visitas: 96, por_jornada: 12, por_jornada_antes: 11.5, jornadas_ritmo: 8,
	completas: 90, evaluadas: 96, localizados: 74, pct_completas: 93.8, pct_localizados: 77.1, pagos_validos: 16, monto_valido: 68700, id_proceso: PLAZA.id_proceso, ...datos,
})
// Lo que sale de sus visitas, para que las cifras de cada persona cuadren entre sí.
const CON_VISITAS = (g) => ({ ...g, evaluadas: g.visitas, completas: Math.round((g.visitas * g.pct_completas) / 100), localizados: Math.round((g.visitas * g.pct_localizados) / 100) })
const gestores = [
	GESTOR(9106, 'Fabián Quiroz Salas', 'atencion', { atencion: ['3 días seguidos sin visitas'], jornadas: 5, visitas: 41, por_jornada: 8.2 }),
	GESTOR(9102, 'Carla Medina Ortiz', 'atencion', { atencion: ['Hace pausas largas seguido'], visitas: 72, por_jornada: 9 }),
	GESTOR(9104, 'Daniel Ponce Rivas', 'apoyo', { apoyo: ['Menos de 80% de visitas completas'], pct_completas: 71.4, visitas: 70 }),
	GESTOR(9101, 'Alma Robles Duarte', 'bien', { visitas: 131, por_jornada: 16.4 }),
	GESTOR(9103, 'Bruno Cisneros Lara', 'bien', { visitas: 112, por_jornada: 14 }),
].map(CON_VISITAS)

const CUENTA = (n, color, quedan, ultima, datos) => ({
	cuenta: `9902${n}`, colonia: 'Colonia Ejemplo', color, quedan, ultima_visita: ultima, gestor: 'Alma Robles Duarte', tarea: 'Entrega de carta invitación', asignada_a: null,
	propietario: 'Persona de ejemplo', domicilio: `Calle Muestra ${Number(n) * 3}`, entre_calles: null, codigo_postal: '00000', latitud: 20, longitud: -100, adeudo: 1450 + Number(n) * 610, ...datos,
})
const cuentas = [
	CUENTA('01', 'rojo', 2, '2026-11-17'), CUENTA('02', 'rojo', 4, '2026-11-19'), CUENTA('03', 'naranja', 9, '2026-11-24'), CUENTA('04', 'amarillo', 17, '2026-12-02'),
	CUENTA('05', 'negro', null, null, { gestor: null }), CUENTA('06', 'gris', -12, '2026-11-02', { gestor: 'Bruno Cisneros Lara' }),
]

// Lo que se dibuja en el plano inventado: [izquierda %, arriba %, color, cuántas].
export const plano = [
	[14, 30, 'azul', 34], [27, 62, 'negro', 12], [38, 24, 'rojo', 7], [45, 52, 'azul', 58], [56, 76, 'verde', 9], [63, 34, 'gris', 15], [72, 60, 'azul', 41], [84, 22, 'naranja', 6], [88, 74, 'amarillo', 8], [33, 84, 'blanco', 3],
].map(([x, y, color, n]) => ({ x, y, n, relleno: semaforo[color].hex, tinta: semaforo[color].tinta }))

export const respuestas = {
	...comunes(['tablero_gerente.read', 'tablero_gerente.export', 'tablero_dinero.read', 'usuarios.read', 'pagos_validos_beta.read', 'operacion.read']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /tablero/gerente/resumen': {
		...COMUN, procesos: [{ id_proceso: PLAZA.id_proceso, nombre: PLAZA.nombre_proceso }],
		pagos: { ...PAGOS, anterior: { pagos: 190, validos: 81, monto: 352900, focos: FOCOS([75, 6, 12, 9, 66, 15, 7], [339000, 13900, 31000, 30500, 240000, 49000, 19000]) }, ultimo_pago: '2027-01-12', ultimo_mes: null, faltan: null },
		por_mes: [
			MES('2026-11', [92, 3, 10, 8, 71, 14, 5], [401000, 7400, 27300, 26000, 250000, 44000, 14100]),
			MES('2026-12', [94, 5, 13, 11, 74, 17, 6], [408600, 11200, 33800, 35200, 262000, 49700, 15900]),
			MES('2027-01', [88, 8, 14, 12, 70, 16, 6], [393900, 18450, 38200, 41100, 265000, 52000, 17600]),
		],
		cartera: { cuentas: total.cuentas, visitadas: total.visitadas, pct: 25.6 },
		visitas: { ...VISITAS, anterior: VISITAS_ANTES },
		gestores: { en_campo: 6, asignados: 7, anterior: 6 },
		actualizado_hace_min: 4,
	},
	'GET /tablero/gerente/gente': {
		...COMUN, gestores, equipo: { por_jornada: 12, pct_completas: 93.6, pct_localizados: 77.1 },
		umbrales: { jornadas_sin_visitas: 3, jornada_equipo_pct: 50, sin_entrada_veces: 3, sin_entrada_pct: 30, huecos_por_jornada: 1, sin_evidencia_pct: 20, sin_evidencia_min_visitas: 5, ritmo_pct_equipo: 70, completas_pct: 80, completas_min_evaluadas: 10, localizados_puntos: 20, baja_propia_pct: 30, min_jornadas: 3 },
		checar: { obligatorio: 'nada', texto: 'En estos días no era obligatorio checar.' }, jornadas_equipo: 8, dia_cierre: '2027-01-12', id_proceso_principal: PLAZA.id_proceso, otros_pagos: { gestores: 0, n: 0, monto: 0 },
	},
	'GET /tablero/gerente/territorio': {
		...COMUN, fecha: HOY, colonia_chica: 20, descarga_directa: 5000, primera_visita: '2026-08-03', adeudo: { ...ADEUDO, total: total.adeudo },
		padron: { mes_adeudo: ADEUDO.mes, con_adeudo: total.cuentas, sin_adeudo: 0 }, fuera_del_padron: { cuentas: 0, total: 0 }, total, colonias, pagos_fuera_del_padron: 0,
	},
	'GET /tablero/gerente/territorio/cuentas': { total: colonias[0].cuentas, adeudo: ADEUDO, cuentas, pagina: 1, ve_adeudo: true, descarga_directa: 5000 },
	// Solo hace falta que haya posiciones: el plano se dibuja encima (no hay servicio de mapas).
	'GET /tablero/gerente/territorio/puntos': { total: colonias[0].cuentas, con_posicion: colonias[0].cuentas, agrupado: false, metros: 0, puntos: [[20, -100, 2, '990201'], [20.001, -100.001, 6, '990202']] },
	'GET /tablero/gerente/evidencia': {
		...COMUN, visitas: 412, completas: 371, incompletas: 29, por_sincronizar: 12, sin_fachada: 11, sin_evidencia: 14, sin_ubicacion: 6, gestores_incompletas: 4, pct_completas: 92.8,
		anterior: { visitas: 388, completas: 345, incompletas: 43, por_sincronizar: 0, sin_fachada: 18, sin_evidencia: 19, sin_ubicacion: 9, gestores_incompletas: 5, pct_completas: 88.9 },
		posiciones: { sin_posicion: { total: 40, con_sugerencia: 6 }, aproximadas: { total: 60, con_sugerencia: 30 }, fuera_del_area: { total: 0, con_sugerencia: 0 } },
	},
}

const PANEL = '/tablero/gerente?lista=1&colonia=Colonia%20Ejemplo'
const SEMAFORO = { marca: 'gerente-semaforo' }

export const tomas = [
	{
		nombre: 'gerente-semaforo', ruta: '/tablero/gerente', listo: { marca: 'gerente-semaforo' }, arriba: true,
		recorte: [{ texto: 'Fecha de referencia' }, SEMAFORO],
		marcas: [{ n: 2, en: { css: '[data-ayuda="gerente-semaforo"] > *:nth-child(1)' } }, { n: 5, en: { boton: 'Ver cuentas' } }, { n: 6, en: { texto: 'Fecha de referencia' }, lado: 'derecha' }],
	},
	{
		nombre: 'gerente-que-hacer', ruta: '/tablero/gerente', listo: { texto: 'Completa la evidencia' }, arriba: true,
		recorte: [{ marca: 'gerente-que-hacer' }], orilla: 0,
		marcas: [{ n: 1, en: { texto: 'Completa la evidencia' } }],
	},
	{
		nombre: 'gerente-descargar', ruta: '/tablero/gerente', listo: { marca: 'gerente-semaforo' }, arriba: true,
		recorte: [SEMAFORO],
		marcas: [{ n: 1, en: { boton: 'Descargar' } }],
	},
	{
		nombre: 'gerente-descargar-colonia', ruta: PANEL, listo: { boton: 'Descargar para asignar' },
		antes: [{ esperar: { texto: 'Mapa no disponible' } }, { plano }],
		recorte: [{ css: '[role="dialog"]' }], orilla: 0, alto: 678,
		marcas: [{ n: 2, en: { boton: 'Descargar para asignar' } }],
	},
	{
		nombre: 'gerente-colonias-tabla', ruta: '/tablero/gerente', listo: { marca: 'gerente-colonias' }, arriba: true,
		recorte: [{ campo: 'Buscar colonia' }, { marca: 'gerente-colonias' }],
		marcas: [{ n: 1, en: { boton: 'Colonia Ejemplo', prefijo: true } }, { n: 4, en: { campo: 'Buscar colonia' } }, { n: 4, en: { campo: 'Ordenar por' }, lado: 'derecha' }],
	},
	{
		nombre: 'gerente-colonia', ruta: PANEL, listo: { boton: 'Descargar para asignar' },
		antes: [{ esperar: { texto: 'Mapa no disponible' } }, { plano }],
		recorte: [{ css: '[role="dialog"]' }], orilla: 0, alto: 600,
		marcas: [{ n: 2, en: { css: '[data-plano]' } }, { n: 3, en: { css: '[role="dialog"] [aria-label="Color de las cuentas"]' } }],
	},
	{
		nombre: 'gerente-dias', ruta: '/tablero/gerente', listo: { marca: 'gerente-dias' },
		recorte: [{ marca: 'gerente-filtros' }], orilla: 0,
		marcas: [{ n: 2, en: { boton: '90' } }, { n: 3, en: { boton: 'Otro' } }],
	},
]

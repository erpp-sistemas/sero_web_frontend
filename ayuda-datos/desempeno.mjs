// S21: imágenes de la ayuda de Desempeño. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { comunes } from './comun.mjs'
import { GESTORES, hora } from './operacion.mjs'

const [DESDE, HASTA] = ['2027-01-01', '2027-01-13']
const habiles = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12', '2027-01-13']
const dia = (f) => `${f}T`

const GESTOR = (clave, datos) => ({
	id_usuario: GESTORES[clave][0], nombre: GESTORES[clave][1], asignado: true, dias_trabajados: 8, gestiones: 128, completas: 122, incompletas: 2, por_sincronizar: 4, pct_completas: 98, localizados: 110,
	sin_ubicacion: 0, sin_fachada: 1, sin_evidencia: 1, domicilios_verificados: 12, horas_promedio: 6.4, prom_entre_seg: 540, huecos_45: 1, horas_movidas: 0,
	asistencia: { dias_habiles: 8, con_entrada: 8, completas: 8, sin_entrada: 0, sin_salida: 0, entro_trabajados: 8, le_tocaba: 8, cumplio: 8, falto_salida: 0, falto_con_visitas: 0, sin_asistencia: 0, pct: 100 },
	casos: { incompletas: [], sin_ubicacion: [], sin_fachada: [], sin_evidencia: [], checada: [] }, motivos: [], para_revisar: [], ...datos,
})
const gestores = [
	GESTOR('alma', { gestiones: 142, completas: 139, incompletas: 1, localizados: 127, prom_entre_seg: 480, huecos_45: 0 }),
	GESTOR('carla', { gestiones: 120, completas: 96, incompletas: 20, pct_completas: 83, localizados: 98, huecos_45: 3 }),
	GESTOR('fabian', { gestiones: 104, completas: 103, incompletas: 1, localizados: 90, prom_entre_seg: 660, huecos_45: 4 }),
	GESTOR('bruno', { gestiones: 118, completas: 115, incompletas: 1, localizados: 101, prom_entre_seg: 600, huecos_45: 2 }),
]
const suma = (c) => gestores.reduce((s, g) => s + g[c], 0)

const desempeno = {
	desde: DESDE, hasta: HASTA, anterior: { desde: '2026-12-19', hasta: '2026-12-31' }, generado_en: hora('10:00'),
	umbrales: { completas_pct: 85, min_evaluadas: 10, sin_ubicacion_pct: 5, sin_fachada_pct: 10, sin_evidencia_pct: 10, asistencia_pct: 90, asistencia_minimo: 3 },
	checar: { obligatorio: '2027-01-04', texto: '' },
	indicadores: {
		gestiones: suma('gestiones'), gestiones_anterior: 452, gestores_activos: 4, completas: suma('completas'), incompletas: suma('incompletas'), por_sincronizar: suma('por_sincronizar'), pct_completas: 95,
		localizados: suma('localizados'), no_localizados: suma('gestiones') - suma('localizados'), domicilios_verificados: 48, dias_habiles: 8, dias_con_visitas: 8, dias_extra: 0, asignados: 5,
	},
	por_dia: habiles.map((f, i) => ({ fecha: f, gestiones: [58, 64, 61, 55, 66, 62, 70, 48][i], fecha_anterior: `2026-12-${19 + i}`, gestiones_anterior: [52, 60, 57, 58, 55, 61, 59, 50][i] })),
	gestores,
	distribuciones: {
		estatus_predio: [{ valor: 'Predio localizado', n: 416 }, { valor: 'Predio abandonado', n: 38 }, { valor: 'Lote baldío', n: 30 }],
		tipo_servicio: [{ valor: 'Predial', n: 484 }], tipo_predio: [{ valor: 'Casa habitación', n: 400 }, { valor: 'Comercio', n: 84 }],
		motivo_no_pago: [{ valor: 'Falta de recursos', n: 120 }, { valor: 'No sabía del adeudo', n: 64 }], tarea: [{ valor: 'Entrega de carta invitación', n: 484 }], hora: [{ valor: '10', n: 80 }, { valor: '11', n: 92 }],
	},
	bateria: [], resumen: { dias_sin_calcular: [], ultima_actualizacion: hora('10:00') },
}

const espera = (fecha, desde, hasta, segundos, a, b) => ({
	fecha, desde: `${dia(fecha)}${desde}:00`, hasta: `${dia(fecha)}${hasta}:00`, segundos, comida: null,
	antes: { hora: `${dia(fecha)}${desde}:00`, cuenta: a, domicilio: 'Calle Muestra 8, Colonia Ejemplo', guardada: null },
	despues: { hora: `${dia(fecha)}${hasta}:00`, cuenta: b, domicilio: 'Calle Muestra 20, Colonia Prueba', guardada: null },
})

export const respuestas = {
	...comunes(['operacion.read', 'operacion.export', 'operacion_completar.read', 'operacion_fotos.read', 'predio_posicion.read']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /operacion/desempeno': desempeno,
	'GET /operacion/desempeno/pagos': { desde: DESDE, hasta: HASTA, ventana_dias: 60, monto: 186450.5, pagos: 74, cuentas: 70, por_gestor: [
		{ clave: 'alma robles duarte', monto: 72340, pagos: 29, cuentas: 27 }, { clave: 'carla medina ortiz', monto: 41200.5, pagos: 17, cuentas: 16 },
		{ clave: 'fabian quiroz salas', monto: 33110, pagos: 13, cuentas: 12 }, { clave: 'bruno cisneros lara', monto: 39800, pagos: 15, cuentas: 15 },
	], calculado_en: hora('10:00'), ultimo_pago: '2027-01-12', motivo_vacio: '', pagos_en_periodo: 120, gestiones_en_periodo: suma('gestiones') },
	[`GET /operacion/desempeno/gestor/${GESTORES.carla[0]}/esperas`]: {
		id_usuario: GESTORES.carla[0], nombre: GESTORES.carla[1], desde: DESDE, hasta: HASTA, minutos: 45,
		esperas: [espera('2027-01-05', '11:20', '12:55', 5700, '990021', '990022'), espera('2027-01-08', '13:05', '14:10', 3900, '990033', '990034'), espera('2027-01-12', '10:15', '11:03', 2880, '990041', '990042')],
	},
}

export const tomas = [
	{
		nombre: 'desempeno-periodo', ruta: '/operacion/desempeno', ancho: 1140, listo: { marca: 'desempeno-cifras' },
		antes: [{ clic: { boton: 'Rango' } }],
		recorte: [{ marca: 'desempeno-periodo' }, { marca: 'desempeno-cifras' }], arriba: true,
		marcas: [{ n: 1, en: { boton: 'Este mes' } }, { n: 2, en: { boton: 'Ver periodo' } }, { n: 3, en: { marca: 'desempeno-cifras' } }],
	},
	{
		nombre: 'desempeno-esperas', ruta: `/operacion/desempeno?panel=esperas&persona=${GESTORES.carla[0]}`, ancho: 1140, listo: { boton: 'Ver su día ›' },
		recorte: [{ css: '.MuiDrawer-paper' }], alto: 620,
		marcas: [{ n: 3, en: { texto: 'Antes' } }, { n: 4, en: { boton: 'Ver su día ›' } }],
	},
	{
		nombre: 'desempeno-gestor', ruta: '/operacion/desempeno', ancho: 1140, listo: { marca: 'desempeno-gestores' },
		antes: [{ clic: { boton: GESTORES.carla[1] } }],
		recorte: [{ marca: 'desempeno-gestores' }], arriba: true, alto: 640,
		marcas: [{ n: 1, en: { texto: GESTORES.carla[1] } }, { n: 2, en: { boton: 'Ver su periodo ›' } }],
	},
]

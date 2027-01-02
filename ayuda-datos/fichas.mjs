// S18: imágenes de la ayuda de Fichas (beta). Datos INVENTADOS (ver comun.mjs y operacion.mjs): cuentas, montos, folios y nombres que no existen.
import { comunes } from './comun.mjs'
import { GESTORES, hora } from './operacion.mjs'

const G = [GESTORES.alma[1], GESTORES.carla[1]]
const f = (n, total, falta = []) => ({ cuenta: `9900${10 + n}`, colonia: 'Colonia Ejemplo', gestor: G[n % 2], fecha_gestion: hora('10:24', `2026-11-${10 + n}`), pagos: 1, total, falta, avisos: [], revision: n < 4 ? 'revisada' : 'sin_revisar' })
const cuentas = [f(1, 4250), f(2, 3180.5), f(3, 1920), f(4, 2740), f(5, 6310), f(6, 1875), f(7, 2260, ['fachada']), f(8, 990, ['fachada'])]
const conteo = (l) => ({ fichas: l.length, pagos: l.length, monto: l.reduce((s, x) => s + x.total, 0) })
const [listas, incompletas] = [cuentas.filter((x) => !x.falta.length), cuentas.filter((x) => x.falta.length)]

const mes = {
	mes: '2026-12', dias: 90, procesos: [1], real: { encendida: true, desde_mes: '2026-12', quien: 'Persona de ejemplo', cuando: hora('09:10', '2027-01-11'), comentario: null, puede: true, motivo: null, almacen: 's3' },
	entregado_antes: false, eleccion: { dias: 90, procesos: [1], id: 1, quien: 'Persona de ejemplo', id_usuario: 9001, cuando: hora('09:20', '2027-01-11'), puede: true }, porcentaje: { propuesto: 20, origen: 'ultimo' }, folio_siguiente: 121, pagos_cargados: { total: 40, ultimo: '2026-12-31' }, mes_sin_terminar: false,
	conteos: { listas: conteo(listas), incompletas: conteo(incompletas), ya_entregadas: { fichas: 0, pagos: 0, monto: 0 }, sin_revisar: 3, sin_revisar_incompletas: 2 }, cuentas, entregas: [], formato: { id_formato: 2, version: 2, calidad: 'C' },
}
const FOTO = (h) => `https://ejemplo/2026-10-14T${h}:00.000Z`
const igual = (n, total) => ({ cuenta: `9900${10 + n}`, folio: `EJ/PRED/9900${10 + n}/00${10 + n}`, id_paquete: 1, estado: 'igual', total_entregada: total, total_nueva: total, falta: [], diferencias: [] })
const prueba = {
	id: 'ejemplo', modo: 'comparar', id_usuario: 9001, creada_en: '2027-01-13T15:40:00.000Z', estado: 'lista', parametros: { place_id: 99, service_id: 1, mes: '2026-10', procesos: [1], procesos_nombres: ['Carta invitación'], dias: 90, porcentaje: 20, calidad: 'C' },
	resumen: {
		iguales: 46, distintas: 1, solo_entregada: 1, solo_nueva: 0, entregado: { fichas: 48, pagos: 49, monto: 164310.5, porcentaje: 20, honorarios: 32862.1, iva: 5257.94, por_cobrar: 38120.04 }, nuevo: { fichas: 47, pagos: 48, monto: 161890.5, porcentaje: 20, honorarios: 32378.1, iva: 5180.5, por_cobrar: 37558.6 },
		causas: [{ clave: 'fuera_de_rango', texto: 'La visita quedó más lejos del pago que los días elegidos', fichas: 1 }, { clave: 'foto_posterior', texto: 'Después de la entrega se subió otra foto', fichas: 1 }], dias_para_todas: 97, hay_entrega: true, incompletas: 0,
		folios: { desde: 121, hasta: 167, repetidos: 0, entregado: { renglones: 49, cuentas: 48, folios: 48, mal_formato: 0, cuentas_con_varios: 0, folios_en_varias: 0 }, nuevo: { renglones: 48, cuentas: 47, folios: 47, mal_formato: 0, cuentas_con_varios: 0, folios_en_varias: 0 } },
	},
	renglones: [
		{ ...igual(2, 3180.5), estado: 'distinta', diferencias: [{ campo: 'fachada', entregada: FOTO('10:24'), nueva: FOTO('10:26'), causa: 'foto_posterior', porque: 'Después de la entrega se subió otra foto: llegó el 20/11/2026 a las 09:15 y los datos de la entrega se sacaron el 12/11/2026 a las 17:30' }] },
		{ ...igual(5, 2420), estado: 'solo_entregada', total_nueva: null, dias_minimos: 97, diferencias: [{ campo: 'pagos', entregada: 'Recibo R-9005', nueva: null, causa: 'fuera_de_rango', porque: 'La visita quedó más lejos del pago que los días elegidos: la visita fue 97 días antes del pago y se eligieron 90' }] },
		igual(1, 4250),
	],
	paquetes: [], pdf: null,
}
// Las fichas del mes preparadas para verlas.
const PDF = { total: 8, listos: 8, fallas: [], sin_mapa: 0 }
const preparadas = { id: 'preparadas', modo: 'revisar', id_usuario: 9001, creada_en: '2027-01-13T15:40:00.000Z', vence_en: '2027-01-14T15:40:00.000Z', estado: 'lista', parametros: { place_id: 99, service_id: 1, mes: '2026-12', procesos: [1], procesos_nombres: ['Carta invitación'], dias: 90, porcentaje: null, calidad: 'C' }, resumen: { fichas: 8 }, pdf: PDF }
const P = ['Persona de ejemplo', 'Otra persona']
const E = {
	id_entrega: 1, id_paquete: 1, id_plaza: 99, id_servicio: 1, mes: '2026-11', dias: 90, procesos: '1', procesos_nombres: ['Carta invitación'], porcentaje: 20, porcentaje_origen: 'escrito', calidad_foto: 'C', formato: 2, incluye_incompletas: false, fichas: 6, pagos: 6, monto: 20275.5, honorarios: 4055.1, iva: 648.82, folio_desde: 115, folio_hasta: 120,
	creado_en: hora('11:20', '2026-12-08'), terminada_en: hora('11:24', '2026-12-08'), cancelada_en: null, cancelada_motivo: null, quien: P[0], cancelada_por: null, cerrada_en: hora('11:21', '2026-12-08'), cerrada_por: P[0], reabierta_en: null, congeladas: 6, fallas: 0, haciendo: 0, listas: 6, pdf_fallas: 0, pdf_haciendo: 0, estado: 'cerrada', solicitud: null, entregadas: 6, firmadas: 4, entregada_el: '2027-01-08',
	desde: '2026-11-01', hasta: '2026-11-30',
}
const ev = (id_evento, tipo, quien, h, detalle = null) => ({ id_evento, tipo, quien, cuando: hora(h, id_evento < 4 ? '2026-12-08' : '2027-01-12'), cuenta: null, version: null, detalle })
const historial = [ev(1, 'generada', P[0], '11:20'), ev(2, 'cerrada', null, '11:21'), ev(3, 'pdf_listos', null, '11:24')]
const MOTIVO = 'La foto de fachada de una cuenta no es la correcta'
const pedida = ev(4, 'reapertura_pedida', P[1], '09:40', MOTIVO)
const fichasDe = (version = 1) => listas.map((x, i) => ({ ...x, folio: `EJ/PRED/${x.cuenta}/0${115 + i}`, consecutivo: 115 + i, version, vigente: 1, congelada: true, estado: 'lista', falla: null, avisos: [] }))
const entrega = { ...E, historial, fichas_por_zip: 300, partes: [{ parte: 1, desde: 0, cuantas: 6, bytes: 306000, listas: 6, faltan: 0, lista: true }], cuentas: fichasDe() }
const conSolicitud = { ...entrega, id_entrega: 2, historial: [...historial, pedida], solicitud: { id_solicitud: 1, tipo: 'reapertura', motivo: MOTIVO, quien: P[1], id_usuario: 9002, cuando: pedida.cuando, mia: false, puedo_decidir: true, deciden: 2 } }
const reabierta = { ...entrega, id_entrega: 3, estado: 'reabierta', reabierta_en: hora('10:05', '2027-01-12'), historial: [...historial, pedida, ev(5, 'reapertura_aprobada', P[0], '10:05', 'De acuerdo')] }
// Cuatro firmadas de seis, entregadas el mismo día.
const recibo = { fichas: entrega.cuentas.map((x, i) => ({ cuenta: x.cuenta, consecutivo: x.consecutivo, lista: true, entregada: '2027-01-08', firmada: i < 4 ? '2027-01-11' : null, firmada_antes: false })), movimientos: [
	{ id_evento: 12, tipo: 'firmada', fecha: '2027-01-11', recibio: null, quien: P[0], cuando: hora('12:05', '2027-01-11'), fichas: 4, cuenta: null },
	{ id_evento: 11, tipo: 'entregada', fecha: '2027-01-08', recibio: 'Persona del municipio', quien: P[0], cuando: hora('16:30', '2027-01-08'), fichas: 6, cuenta: null },
] }
// Un mes que se entregó antes de usar la pantalla.
const antes = { mes: '2026-10', fichas: 8, pagos: 8, monto: 23525.5, sin_archivo: 0, partes: [{ parte: 1, desde: 0, cuantas: 8, bytes: 408000, lista: true }], cuentas: cuentas.map((x, i) => ({ cuenta: x.cuenta, consecutivo: i + 1, gestor: x.gestor, pagos: 1, total: x.total, archivo: true })) }
const CAMBIOS = { revisadas: 6, cambios: [{ cuenta: '990013', tipo: 'datos', campos: [{ campo: 'fachada', antes: 'https://ejemplo/2026-11-13T10:24:00.000Z', ahora: 'https://ejemplo/2026-11-13T10:26:00.000Z' }] }] }
const VERSIONES = { versiones: [{ version: 1, congelada: true, estado: 'lista', falla: null, motivo: null, bytes: 51000, cuando: hora('11:21', '2026-12-08'), quien: P[0] }] }

const BASE = { firmas: [], renglones: 'pago', descripcion: 'no', total: false, valor_catastral: true, empresa: 'Empresa de ejemplo', titulo: 'Ficha técnica comprobación de pago', pie: 'Plaza de ejemplo', pagina: '', calidad: null }
const version = (v, desde_mes, motivo, mas) => ({ id_formato: v, version: v, desde_mes, motivo, creado_en: hora('09:00', '2026-11-02'), quien: null, anulado_en: null, anulado_motivo: null, anulado_por: null, fichas: 0, opciones: null, se_puede_anular: false, ...mas })
const formato = { actual: 2, ultima: 2, siguiente: 3, calidad_servidor: 'C', ejemplo_folio: 'EJ/PRED/CUENTA/0001', base: BASE, meses: ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03'], versiones: [version(2, '2026-11', 'Cada pago lleva su propio periodo.', { opciones: BASE, fichas: 6 }), version(1, null, 'La ficha de siempre.')] }

export const respuestas = {
	...comunes(['fichas_beta.read', 'fichas_beta.create', 'fichas_beta.update', 'fichas_beta.export', 'fichas_beta.approve', 'fichas_beta_cierre.create', 'fichas_beta_cierre.approve', 'fichas_beta_recibo.create', 'fichas_beta_formato.read', 'fichas_beta_formato.create', 'pagos_validos_beta.read', 'pagos_validos_beta.update', 'operacion_fotos.create', 'operacion_ubicacion.create', 'predio_posicion.update']),
	'GET /pagos-dias': { dias: 90, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /fichas-beta/meses': { meses: [{ mes: '2026-12', pagos: 40, entregado_en: null }, { mes: '2026-11', pagos: 38, entregado_en: 'aqui' }] },
	'GET /fichas-beta/mes': mes,
	'GET /fichas-beta/interruptor': { real: mes.real, folio_siguiente: 121 },
	'GET /fichas-beta/mes/eleccion': mes.eleccion,
	'GET /fichas-beta/pruebas': { pruebas: [preparadas], porcentaje: mes.porcentaje },
	'GET /fichas-beta/pruebas/preparadas/avance': { estado: 'lista', pdf: PDF, partes: [{ parte: 1, desde: 0, cuantas: 8, bytes: 408000 }] },
	'GET /fichas-beta/formato': formato,
	'GET /fichas-beta/formato/cuentas': { cuentas: [{ cuenta: '990011', pagos: 2 }, { cuenta: '990012', pagos: 1 }] },
	'POST /fichas-beta/formato/vista-previa': { hojas: 1, pdf: '' },
	'GET /fichas-beta/pruebas/ejemplo': prueba,
	'GET /fichas-beta/entregas/1': entrega,
	'GET /fichas-beta/entregas/2': conSolicitud,
	'GET /fichas-beta/entregas/3': reabierta,
	'GET /fichas-beta/entregas/1/recibo': recibo,
	'GET /fichas-beta/entregas/2/recibo': recibo,
	'GET /fichas-beta/entregas/3/recibo': recibo,
	'GET /fichas-beta/anteriores/2026-10': antes,
	'GET /fichas-beta/entregas/3/cambios': CAMBIOS,
	'GET /fichas-beta/entregas/3/fichas/990013/versiones': VERSIONES,
}

const MES = '/fichas-beta?mes=2026-12'
const conPorcentaje = { escribir: { css: '#porcentaje' }, texto: '20' }
export const tomas = [
	{
		nombre: 'fichas-revisar', ruta: `${MES}&paso=revisar`, ancho: 1140, listo: { boton: 'Ver la ficha' },
		recorte: [{ marca: 'fichas-revisar' }], arriba: true, alto: 620,
		marcas: [{ n: 2, en: { boton: 'Ver la ficha' } }, { n: 4, en: { marca: 'fichas-preparar' } }],
	},
	{
		nombre: 'fichas-mes', ruta: `${MES}&paso=generar`, ancho: 1140, listo: { marca: 'fichas-porcentaje' }, antes: [conPorcentaje],
		recorte: [{ marca: 'fichas-generar' }], arriba: true, alto: 900,
		marcas: [{ n: 2, en: { css: '#porcentaje' } }, { n: 3, en: { css: '[aria-labelledby="generar-cuales"]' } }, { n: 4, en: { boton: 'Generar 6 fichas' } }],
	},
	{
		nombre: 'fichas-resumen', ruta: `${MES}&paso=generar`, ancho: 1140, listo: { marca: 'fichas-porcentaje' }, antes: [conPorcentaje, { clic: { boton: 'Generar 6 fichas' } }, { esperar: { css: '[aria-labelledby="generar-titulo"] dl' } }],
		recorte: [{ css: '[aria-labelledby="generar-titulo"]' }], alto: 900,
		marcas: [{ n: 5, en: { css: '[aria-labelledby="generar-titulo"] dl' } }],
	},
	{
		nombre: 'fichas-comparacion', ruta: '/fichas-beta?vista=pruebas&abierta=ejemplo', ancho: 1140, listo: { marca: 'fichas-resultado' },
		recorte: [{ marca: 'fichas-resultado' }], arriba: true, alto: 900,
		marcas: [{ n: 4, en: { texto: 'Por qué cambian' } }],
	},
	{
		nombre: 'fichas-diferencia', ruta: '/fichas-beta?vista=pruebas&abierta=ejemplo&cuenta=990012', ancho: 1140, listo: { css: '#panel-titulo' },
		recorte: [{ css: '.MuiDrawer-paper' }], alto: 460, marcas: [{ n: 5, en: { texto: 'Foto de fachada' } }],
	},
	{
		nombre: 'fichas-faltan', ruta: `${MES}&paso=completar`, ancho: 1140, listo: { marca: 'fichas-faltan' },
		recorte: [{ marca: 'fichas-faltan' }], arriba: true, alto: 900, marcas: [{ n: 2, en: { boton: 'Agregar fachada' } }, { n: 5, en: { boton: 'Completar la primera' } }],
	},
	{
		nombre: 'fichas-entrega', ruta: '/fichas-beta?vista=entregas&abierta=1', ancho: 1140, listo: { marca: 'fichas-descargar' },
		recorte: [{ css: '[aria-labelledby="entrega-archivos"]' }], arriba: true, alto: 900,
		marcas: [{ n: 2, en: { boton: 'Descargar fichas (ZIP)' } }, { n: 3, en: { boton: 'Descargar la relación (Excel)' } }],
	},
	{
		nombre: 'fichas-imprimir', ruta: '/fichas-beta?vista=entregas&abierta=1', ancho: 1140, listo: { marca: 'fichas-imprimir' },
		recorte: [{ css: '[aria-labelledby="entrega-papel"]' }], arriba: true, alto: 900,
		marcas: [{ n: 3, en: { boton: 'Descargar la prueba de impresión (PDF)' } }, { n: 4, en: { boton: 'Descargar para imprimir (PDF)' } }, { n: 6, en: { boton: 'Descargar la hoja de control (PDF)' } }],
	},
	{
		nombre: 'fichas-recibo', ruta: '/fichas-beta?vista=entregas&abierta=1', ancho: 1140, listo: { texto: 'Lo que se ha marcado' },
		recorte: [{ css: '[aria-labelledby="entrega-recibo"]' }], arriba: true, alto: 900,
		marcas: [{ n: 3, en: { boton: 'Marcar como firmadas' } }, { n: 4, en: { boton: 'Ver cuáles' } }, { n: 5, en: { boton: 'Deshacer' } }],
	},
	{
		nombre: 'fichas-antes', ruta: '/fichas-beta?vista=entregas&antes=2026-10', ancho: 1140, listo: { marca: 'fichas-buscar' },
		recorte: [{ css: '[aria-labelledby="anterior-lista"]' }], arriba: true, alto: 560,
		marcas: [{ n: 2, en: { marca: 'fichas-buscar' } }, { n: 3, en: { boton: 'Ver la ficha' } }],
	},
	{
		nombre: 'fichas-solicitud', ruta: '/fichas-beta?vista=entregas&abierta=2', ancho: 1140, listo: { marca: 'fichas-solicitud' },
		recorte: [{ marca: 'fichas-solicitud' }, { css: '[aria-labelledby="entrega"]' }], arriba: true, alto: 900,
		marcas: [{ n: 2, en: { texto: `Motivo: ${MOTIVO}` } }, { n: 3, en: { boton: 'Aprobar…' } }],
	},
	{
		nombre: 'fichas-corregir', ruta: '/fichas-beta?vista=entregas&abierta=3', ancho: 1140, listo: { texto: 'Cambió después' },
		recorte: [{ css: '[aria-labelledby="entrega"]' }], arriba: true, alto: 900,
		marcas: [{ n: 3, en: { boton: 'Volver a hacer la que cambió' } }, { n: 5, en: { boton: 'Cerrar la entrega otra vez' } }],
	},
	{
		nombre: 'fichas-versiones', ruta: '/fichas-beta?vista=entregas&abierta=3', ancho: 1140, listo: { texto: 'Cambió después' },
		antes: [{ clic: { boton: '990013' } }, { esperar: { texto: 'La de ahora, del 8 de diciembre de 2026.' } }],
		recorte: [{ css: '.MuiDrawer-paper' }], alto: 720, marcas: [{ n: 2, en: { boton: 'Corregir fotos o ubicación' } }, { n: 4, en: { texto: 'Cuándo se hizo' } }],
	},
	{
		nombre: 'fichas-impresora', ruta: `${MES}&paso=entregar`, ancho: 1140, listo: { marca: 'fichas-impresora' },
		recorte: [{ marca: 'fichas-impresora' }], alto: 400, marcas: [{ n: 2, en: { boton: 'Descargar la prueba de impresión (PDF)' } }],
	},
	{
		nombre: 'fichas-formato', ruta: '/fichas-beta?vista=formato&cambiar=1', ancho: 1140, listo: { texto: 'Vista previa' },
		recorte: [{ css: '[aria-labelledby="formato-cambiar"]' }], arriba: true, alto: 620, // el visor de PDF no se dibuja aquí: la imagen es solo del formulario
		marcas: [{ n: 2, en: { css: '[aria-labelledby="f-firmas"]' } }],
	},
]

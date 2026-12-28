// S21-d: imágenes de la ayuda del Tablero de Dirección. Datos INVENTADOS (ver comun.mjs): dos plazas de ejemplo, sus montos y su gente.
// La forma de cada respuesta es la del servidor; se compara con `npm run ayuda:imagenes -- direccion --forma`.
import { PLAZA, comunes } from './comun.mjs'

const COLORES = ['negro', 'gris', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco']
const HOY = '2027-01-13'
const PERIODO = { mes_desde: '2027-01', mes_hasta: '2027-01', meses: 1, parcial: true, desde: '2027-01-01', hasta: HOY, anterior: { mes_desde: '2026-12', mes_hasta: '2026-12', desde: '2026-12-01', hasta: '2026-12-13' } }
const ADEUDO = { mes: '2027-01', corte: '2027-01-08', pedido: '2027-01' }

const FOCOS = (n, monto) => Object.fromEntries(['listos', 'incompletos', 'fuera_de_rango', 'posterior', 'sin_gestion', 'no_cartera', 'periodo_no_valido'].map((k, i) => [k, { n: n[i], monto: monto[i] }]))
const PAGOS = (pagos, validos, monto, reportado, anterior, pctValido) => ({
	pagos, validos, monto, focos: FOCOS([validos - 8, 8, 14, 12, 70, 16, 6], [monto - 18000, 18000, 38200, 41100, 265000, 52000, 17600]), reportado,
	anterior: { ...anterior, focos: FOCOS([anterior.validos - 6, 6, 12, 9, 66, 15, 7], [anterior.monto - 13000, 13000, 31000, 30500, 240000, 49000, 19000]) }, ultimo_pago: '2027-01-12', pct_valido: pctValido,
})
const semaforoDe = (n) => Object.fromEntries(COLORES.map((k, i) => [k, { cuentas: n[i], adeudo: n[i] * 2150 }]))
const cuentasDe = (n) => n.reduce((s, x) => s + x, 0)
const GENTE = (datos) => ({ dias_habiles: 42, por_gestor: 14, sin_vigencia: 0, dias_periodo: 8, ...datos })

const N1 = [2480, 1860, 640, 720, 760, 980, 4700, 260] // 12,400 cuentas
const N2 = [820, 530, 180, 190, 210, 290, 1900, 80] // 4,200

const plazaUno = {
	id_plaza: PLAZA.id_plaza, plaza: PLAZA.nombre_plaza, id_servicio: PLAZA.id_servicio, servicio: PLAZA.nombre_servicio, nombre: `${PLAZA.nombre_plaza} · ${PLAZA.nombre_servicio}`, estado: 'ok',
	pagos: PAGOS(1214, 486, 2085400, 4460000, { pagos: 1102, validos: 431, monto: 1846200 }, 46.8),
	comision: { comision: 312810, iva: 50049.6, origen: '15 % del contrato', tramos: [{ porcentaje: 15 }], sin_meses: [] }, comision_desde: '2026-01',
	visitas: 2040, visitas_antes: 1910, visitas_por_dia: 14.2,
	gestores: { al_dia: 18, en_campo: 19, asignados: 20, anterior: 19 },
	cartera: { cuentas: cuentasDe(N1), vigentes: 7680, pct: 61.9 }, semaforo: semaforoDe(N1), adeudo: { ...ADEUDO, total: 26660000 },
	gente: GENTE({
		cuentas: cuentasDe(N1), visitas_al_dia: 296, necesarios: 22, salen: 18, distintos: 19, conclusion: 'si', faltan: 4, corta: 'faltan unos 4',
		texto: 'Con 60 días faltan unos 4 gestores para no dejar vencer cuentas.',
		por_dias: [{ dias: 60, corta: 'faltan unos 4' }, { dias: 90, corta: 'no falta gente' }, { dias: 120, corta: 'no falta gente' }],
	}),
	focos: [
		{ clave: 'tarde', titulo: '14 pagos llegaron tarde', detalle: 'Más de 60 días después de la última visita: no cuentan.', monto: 38200, monto_de: 'pagado que no cuenta', seccion: 'pagos' },
		{ clave: 'incompletos', titulo: '8 pagos válidos sin evidencia completa', detalle: 'Les falta una foto o la ubicación: así no sale su ficha.', monto: 18450, monto_de: 'detenido', seccion: 'pagos' },
	],
	actualizado_hace_min: 4,
}
const plazaDos = {
	id_plaza: 98, plaza: 'Otra plaza de ejemplo', id_servicio: 1, servicio: 'Predial', nombre: 'Otra plaza de ejemplo · Predial', estado: 'ok',
	pagos: PAGOS(402, 148, 612300, 1498000, { pagos: 455, validos: 182, monto: 788900 }, 40.9),
	comision: null, comision_desde: null,
	visitas: 870, visitas_antes: 905, visitas_por_dia: 12.1,
	gestores: { al_dia: 9, en_campo: 10, asignados: 10, anterior: 10 },
	cartera: { cuentas: cuentasDe(N2), vigentes: 2850, pct: 67.9 }, semaforo: semaforoDe(N2), adeudo: { ...ADEUDO, total: 9030000 },
	gente: GENTE({
		cuentas: cuentasDe(N2), visitas_al_dia: 100, necesarios: 8, salen: 9, distintos: 10, por_gestor: 13, sin_vigencia: 1350, conclusion: 'no', corta: 'no falta gente',
		texto: 'Con 60 días alcanza la gente. El problema es el reparto: 1,350 cuentas no tienen gestión vigente.',
		por_dias: [{ dias: 60, corta: 'no falta gente' }, { dias: 90, corta: 'no falta gente' }, { dias: 120, corta: 'no falta gente' }],
	}),
	focos: [{ clave: 'baja', titulo: 'Pagos válidos 22% abajo', detalle: 'Enero de 2027, contra diciembre de 2026 al mismo día.', monto: 176600, monto_de: 'menos que antes', seccion: 'pagos' }],
	actualizado_hace_min: 6,
}
const plazas = [plazaUno, plazaDos]
const suma = (f) => plazas.reduce((s, p) => s + f(p), 0)

const MES = (mes, pagos, reportado, validos, monto) => ({ mes, pagos, reportado, validos, monto_valido: monto, comision: Math.round(monto * 0.15) })

export const respuestas = {
	...comunes(['tablero_direccion.read', 'tablero_direccion.export', 'tablero_gerente.read', 'tablero_comision.read', 'plazas.read']),
	'GET /tablero/direccion/dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /tablero/direccion': {
		hoy: HOY, periodo: PERIODO, dias: 60, dias_habiles_ventana: 42, ve_comision: true, iva: 16, comision_falla: false,
		pagos: { periodo: PERIODO, otro_mes: false, contra: 'diciembre de 2026 al mismo día' },
		plazas, sin_conectar: [],
		total: {
			plazas: 2, pagos: suma((p) => p.pagos.pagos), validos: suma((p) => p.pagos.validos), monto: suma((p) => p.pagos.monto), reportado: suma((p) => p.pagos.reportado), pct_valido: 45.3,
			anterior: { validos: suma((p) => p.pagos.anterior.validos), monto: suma((p) => p.pagos.anterior.monto) },
			comision: { comision: 312810, iva: 50049.6 }, sin_porcentaje: [plazaDos.nombre], con_meses_sin_porcentaje: [],
			cartera: { cuentas: suma((p) => p.cartera.cuentas), vigentes: suma((p) => p.cartera.vigentes), pct: 63.4 },
			adeudo: { ...ADEUDO, total: suma((p) => p.adeudo.total), sin: [] },
			gestores: { al_dia: 27, en_campo: 29, asignados: 30 }, visitas: suma((p) => p.visitas),
			semaforo: Object.fromEntries(COLORES.map((k) => [k, suma((p) => p.semaforo[k].cuentas)])),
		},
		por_mes: [MES('2026-10', 1490, 5590000, 602, 2540000), MES('2026-11', 1560, 5820000, 631, 2690000), MES('2026-12', 1557, 5760000, 613, 2635100), MES('2027-01', 1616, 5958000, 634, 2697700)],
		puede_capturar_comision: true,
	},
}

const AL = (marca) => `[data-ayuda="${marca}"]`

export const tomas = [
	{
		nombre: 'direccion-cifras', ruta: '/tablero/direccion', listo: { marca: 'direccion-cifras' }, arriba: true,
		recorte: [{ marca: 'direccion-cifras' }],
		// Una tarjeta por paso (la segunda es la de la comisión, que tiene su propia tarea).
		marcas: [1, 3, 4, 5].map((hijo, i) => ({ n: i + 1, en: { css: `${AL('direccion-cifras')} > div > div:nth-child(${hijo})` } })),
	},
	{
		nombre: 'direccion-comision', ruta: '/tablero/direccion', listo: { marca: 'direccion-comision' },
		recorte: [{ marca: 'direccion-comision' }],
		marcas: [{ n: 2, en: { boton: 'Ver por plaza ›' }, lado: 'costado' }],
	},
	{
		nombre: 'direccion-capturar', ruta: '/tablero/direccion', listo: { boton: 'Capturar ›' }, arriba: true,
		recorte: [{ css: `${AL('direccion-plazas')} li:nth-child(2)` }], alto: 260,
		marcas: [{ n: 4, en: { boton: 'Capturar ›' }, lado: 'costado' }],
	},
	{
		nombre: 'direccion-mas-gente', ruta: '/tablero/direccion', listo: { marca: 'direccion-mas-gente' }, arriba: true,
		antes: [{ clic: { boton: '¿Cómo se calcula?' } }],
		recorte: [{ marca: 'direccion-mas-gente' }], orilla: 0, alto: 560,
		marcas: [
			{ n: 1, en: { texto: 'Con 60 días faltan' } },
			{ n: 2, en: { boton: '¿Cómo se calcula?' } },
			{ n: 3, en: { css: `${AL('direccion-mas-gente')} ol li:nth-child(1)` } },
			{ n: 4, en: { css: `${AL('direccion-mas-gente')} ol li:nth-child(2)` } },
			{ n: 5, en: { css: `${AL('direccion-mas-gente')} ol li:nth-child(3)` } },
		],
	},
	{
		nombre: 'direccion-detalle', ruta: '/tablero/direccion', listo: { marca: 'direccion-plazas' }, arriba: true,
		antes: [{ clic: { boton: 'Ver detalle' } }],
		recorte: [{ css: `${AL('direccion-plazas')} li:nth-child(1)` }], alto: 620,
		marcas: [{ n: 3, en: { boton: 'Ocultar detalle' }, lado: 'costado' }],
	},
	{
		nombre: 'direccion-plaza', ruta: '/tablero/direccion', listo: { marca: 'direccion-focos' }, arriba: true,
		recorte: [{ marca: 'direccion-focos' }], orilla: 0,
		marcas: [{ n: 1, en: { css: `${AL('direccion-focos')} button` } }],
	},
	{
		nombre: 'direccion-plaza-nombre', ruta: '/tablero/direccion', listo: { marca: 'direccion-plazas' }, arriba: true,
		recorte: [{ marca: 'direccion-plazas' }], orilla: 0, alto: 420,
		marcas: [{ n: 1, en: { css: `${AL('direccion-plazas')} li:nth-child(1) > button` } }],
	},
]

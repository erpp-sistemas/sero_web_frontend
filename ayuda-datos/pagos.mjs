// S21: imágenes de la ayuda de Pagos válidos (beta). Datos INVENTADOS (ver comun.mjs y operacion.mjs): cuentas, montos y nombres que no existen.
import { comunes } from './comun.mjs'
import { EVIDENCIA, EVIDENCIA2, FACHADA, FACHADA2 } from './fotos-ejemplo.mjs'
import { GESTORES, PUEDE_FOTOS, hora } from './operacion.mjs'

const DIA = '2026-12-02'
const QUE = 'plaza=99&servicio=1&desde=2026-12-01&hasta=2026-12-31&dias=60&procesos=1'

const pago = (id, monto, dia = '2026-12-09') => ({ id, fecha: hora('00:00', dia), recibo: `R-${9000 + id}`, periodo: '2026', monto })
const fila = (cuenta, n, foco, monto, extra = {}) => ({
	clave: `${cuenta}|${hora('10:24', DIA)}`, foco, cuenta, propietario: 'Persona de ejemplo', domicilio: `Calle Muestra ${n * 4}`, colonia: 'Colonia Ejemplo', gestor: GESTORES.alma[1], tarea: 'Entrega de carta invitación', proceso: '1ra carta',
	fecha_gestion: hora('10:24', DIA), estatus_predio: 'Predio localizado', estatus: 'Gestión válida', id_gestion: 70000 + n, fachada: true, evidencia: true, ubicacion: true, falta: [], pagos: [pago(n, monto)], monto,
	dias_gestion_pago: 7, entraria_con: null, fotos: { fachada: { mini: 'fachada', revisada: foco === 'listos' && n === 1 }, evidencia: { mini: 'evidencia', revisada: false } }, revision: null, ...extra,
})
const grupos = [
	fila('990011', 1, 'listos', 4250),
	fila('990012', 2, 'incompletos', 3180.5, { fachada: false, falta: ['fachada'], fotos: { fachada: { mini: null, revisada: false }, evidencia: { mini: 'evidencia', revisada: false } } }),
	fila('990013', 3, 'listos', 1920),
	fila('990014', 4, 'fuera_de_rango', 2740, { estatus: 'Gestión fuera de rango' }),
	fila('990015', 5, 'posterior', 1310, { estatus: 'Gestión posterior' }),
	fila('990016', 6, 'sin_gestion', 5890, { fecha_gestion: null, gestor: null }),
	fila('990017', 7, 'no_cartera', 860, { fecha_gestion: null, gestor: null }),
]
const foco = (clave, texto, explica, n, monto) => ({ clave, texto, explica, n, monto })
const focos = [
	foco('todos', 'Todos los pagos', 'Todos los pagos del periodo.', 214, 812340.5),
	foco('listos', 'Válidos listos para ficha', 'Hubo visita antes del pago y está completa.', 121, 468120),
	foco('incompletos', 'Válidos incompletos', 'Hubo visita a tiempo, pero le falta una foto o la ubicación.', 18, 64210.5),
	foco('fuera_de_rango', 'Gestión fuera de rango', 'La visita fue antes del pago, pero hace más días de los elegidos.', 22, 71300),
	foco('posterior', 'Gestión posterior', 'Solo hay visitas después del pago.', 9, 30150),
	foco('sin_gestion', 'Nunca gestionados', 'No hay visitas.', 41, 168900),
	foco('no_cartera', 'No existe en cartera', 'La cuenta del pago no está en el padrón.', 3, 9660),
]

const foto = (n, clase, url, extra = {}) => ({
	id: `f${n}`, id_foto: n, clase, tipo: clase === 'fachada' ? 'Foto de fachada predio' : 'Foto de evidencia predio', url, mini: clase, dia: DIA, hora: hora(n % 2 ? '10:24' : '10:25', DIA), fecha: hora('10:24', DIA), fecha_captura: hora('10:24', DIA),
	hora_fuente: 'campo', subida_web: false, origen: 'app', principal: true, oculta: false, tipo_cambiado: false, revision: null, ...extra,
})
const revision = {
	visita: {
		id: 70001, cuenta: '990011', dia: DIA, cuando: hora('10:24', DIA), por: GESTORES.alma[1], id_gestor: GESTORES.alma[0], fotos: [foto(1, 'fachada', FACHADA), foto(2, 'evidencia', EVIDENCIA), foto(3, 'fachada', FACHADA2, { principal: false }), foto(4, 'evidencia', EVIDENCIA2, { principal: false })],
		cambios: [], puede_fecha: { ok: true, pide_comentario: false }, comparten_fotos: 0,
	},
	gestion: { id_proceso: 1 }, puede: { marcar: true, copiar_fachada: true }, puede_fotos: PUEDE_FOTOS, motivos: { foto: [], deshacer: [] },
	ubicacion_visita: { latitud: 19.4114, longitud: -99.1102 }, predio: { cuenta: '990011', posicion: { latitud: 19.4115, longitud: -99.1103 }, sugerencia: null, id_cambio_deshacible: null }, fachadas_pasadas: [], meses_fachada: 12, visita_fuera_de_alcance: false,
}

export const respuestas = {
	...comunes(['operacion.read', 'pagos_validos_beta.read', 'pagos_validos_beta.export', 'pagos_validos_beta.update', 'pagos_validos_fachada.create', 'operacion_fotos.read', 'operacion_fotos.create', 'operacion_fotos.update', 'operacion_fotos.deactivate', 'operacion_ubicacion.read', 'operacion_ubicacion.create']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /pagos-validos-beta': { parametros: { place_id: 99, service_id: 1, procesos: [1], dias: 60, desde: '2026-12-01', hasta: '2026-12-31' }, focos, grupos, ms: 1400 },
	'GET /pagos-validos-beta/miniatura/fachada': FACHADA,
	'GET /pagos-validos-beta/miniatura/evidencia': EVIDENCIA,
	'GET /pagos-validos-beta/revision': revision,
}

const LISTA = `/pagos-validos-beta?${QUE}&foco=todos`
const UNA = `/pagos-validos-beta?${QUE}&foco=listos&cuenta=990011&g=${encodeURIComponent(hora('10:24', DIA))}`
export const tomas = [
	{
		nombre: 'pagos-calcular', ruta: LISTA, ancho: 1140, listo: { marca: 'pagos-focos' },
		recorte: [{ marca: 'pagos-calcular' }], arriba: true,
		marcas: [{ n: 1, en: { css: '[data-ayuda="pagos-calcular"] > div:first-of-type > div:first-of-type' } }, { n: 2, en: { css: '[data-ayuda="pagos-calcular"] [role="group"]' } }, { n: 3, en: { css: '[aria-labelledby="pv-procesos-titulo"]' } }, { n: 4, en: { boton: 'Calcular' } }],
	},
	{
		nombre: 'pagos-focos', ruta: LISTA, ancho: 1140, listo: { marca: 'pagos-focos' },
		recorte: [{ marca: 'pagos-focos' }], arriba: true,
		marcas: [{ n: 1, en: { texto: 'Válidos listos para ficha' } }, { n: 2, en: { texto: 'Válidos incompletos' } }, { n: 3, en: { texto: 'Gestión fuera de rango' } }],
	},
	{
		nombre: 'pagos-revision', ruta: UNA, ancho: 1140, listo: { marca: 'pagos-revision' },
		antes: [{ esperar: { boton: 'Revisada, sirve (S)' } }],
		recorte: [{ marca: 'pagos-revision' }], arriba: true, alto: 1000,
		marcas: [{ n: 2, en: { css: 'section[aria-label="Fachada principal"]' } }, { n: 2, en: { css: 'section[aria-label="Evidencia principal"]' } }, { n: 5, en: { boton: 'Siguiente' } }],
	},
	{
		nombre: 'pagos-revisar', ruta: UNA, ancho: 1140, listo: { marca: 'pagos-revision' },
		antes: [{ esperar: { boton: 'Revisada, sirve (S)' } }],
		recorte: [{ css: 'section[aria-label="Fachada principal"]' }], alto: 800, arriba: true,
		marcas: [{ n: 1, en: { boton: 'Revisada, sirve (S)' } }, { n: 2, en: { boton: 'No sirve (N)' } }],
	},
]

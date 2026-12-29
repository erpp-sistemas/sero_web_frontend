// S21: imágenes de la ayuda de Información de la cuenta. Datos INVENTADOS (ver comun.mjs y operacion.mjs): cuentas, montos y nombres que no existen.
import { comunes } from './comun.mjs'
import { EVIDENCIA, FACHADA } from './fotos-ejemplo.mjs'
import { GESTORES, hora } from './operacion.mjs'

const DIA = '2026-12-02'
const punto = { latitud: 19.4114, longitud: -99.1102 }
const foto = (id, tipo, url) => ({ id, tipo, nombre: tipo === 'fachada' ? 'Foto de fachada' : 'Foto de evidencia', hora: hora('10:24', DIA), hora_fuente: 'campo', principal: true, url, subida_web: false, origen: 'app' })
const visita = { id: 70001, dia: DIA, hora: hora('10:24', DIA), id_gestor: GESTORES.alma[0], gestor: GESTORES.alma[1], id_proceso: 1, proceso: '1ra carta', tarea: 'Entrega de carta invitación', estatus_predio: 'Predio localizado', completa: true, falta: null, ubicacion: punto, total_fotos: 2, fotos: [foto('a', 'fachada', FACHADA), foto('b', 'evidencia', EVIDENCIA)] }

export const respuestas = {
	...comunes(['operacion.read', 'cuenta_beta.read', 'operacion_fotos.read', 'operacion_fotos.create', 'predio_posicion.read', 'predio_posicion.update', 'pagos_validos_beta.read']),
	'GET /pagos-dias': { dias: 60, recordado: true, opciones: [60, 90, 120], minimo: 1, maximo: 730 },
	'GET /cuenta-beta/buscar': { cuentas: [1, 2, 3].map((n) => ({ cuenta: `99001${n}`, direccion: `Calle Muestra ${n * 4}, Colonia Ejemplo` })), hay_mas: false },
	'GET /cuenta-beta/990011': {
		cuenta: '990011', direccion: 'Calle Muestra 4, Colonia Ejemplo', domicilio: { calle: 'Calle Muestra', num_ext: '4', num_int: '', colonia: 'Colonia Ejemplo', manzana: '1', lote: '4', entre_calles: null, referencia: '', poblacion: 'Ejemplo', codigo_postal: '00000' },
		padron: { clave_catastral: '000-000', tipo_servicio: 'Predial', tipo_tarifa: 'Habitacional', giro: '', serie_medidor: '' }, con_propietario: true,
		semaforo: { color: 'verde', quedan: 20, texto: 'Quedan 20 días', nombre: 'Visitada' }, asignacion: null, posicion: { estado: 'ok', cuentas_en_el_punto: 1 }, total_visitas: 1, ultima_visita: visita, dias: 60,
		permisos: { dinero: true, personales: true, pdf: true, fotos: true, posicion: true, pagos: true, observaciones: false },
	},
	'GET /cuenta-beta/990011/visitas': { total: 1, mas: 0, visitas: [visita] },
	'GET /cuenta-beta/990011/pagos': {
		desde: '2026-01-01', hasta: '2027-01-13', dias: 60, total: 1, validos: 1, monto: 4250, monto_valido: 4250,
		pagos: [{ id: 1, fecha: hora('00:00', '2026-12-09'), recibo: 'R-9001', periodo: '2026', monto: 4250, valido: true, estado: 'listos', motivo: 'Pagó 7 días después de una visita completa', fecha_visita: hora('10:24', DIA), gestor: GESTORES.alma[1] }],
	},
	'GET /cuenta-beta/990011/historial': { total: 0, cambios: [] },
	'GET /cuenta-beta/990011/adeudo': { vigente: { mes: '2027-01-01', pedido: '2027-01-01', corte: '2027-01-05', total: 6400, conceptos: [] }, meses: [{ mes: '2027-01-01', total: 6400, corte: '2027-01-05' }] },
}

export const tomas = [
	{
		nombre: 'cuenta-buscar', ruta: '/cuenta?q=9900', ancho: 900, listo: { css: 'a[href="/cuenta/990012"]' },
		recorte: [{ marca: 'cuenta-buscar' }], arriba: true,
		marcas: [{ n: 1, en: { css: 'input[aria-label="Cuenta o dirección"]' } }, { n: 2, en: { css: 'a[href="/cuenta/990012"]' } }],
	},
	{
		nombre: 'cuenta-pago', ruta: '/cuenta/990011?ver=pagos&panel=pago&id=1', ancho: 1140, listo: { boton: 'Revisar en Pagos válidos (beta)' },
		recorte: [{ css: '.MuiDrawer-paper' }], alto: 700,
		marcas: [{ n: 2, en: { texto: 'Pagó 7 días después de una visita completa' } }, { n: 3, en: { texto: 'Lo que se revisa' } }, { n: 4, en: { boton: 'Revisar en Pagos válidos (beta)' } }],
	},
	{
		nombre: 'cuenta-fotos', ruta: '/cuenta/990011?ver=visitas', ancho: 900, listo: { boton: 'Agregar o corregir fotos' },
		recorte: [{ seccion: '02/12/2026 a las 10:24' }], arriba: true,
		marcas: [{ n: 2, en: { boton: 'Agregar o corregir fotos' } }],
	},
]

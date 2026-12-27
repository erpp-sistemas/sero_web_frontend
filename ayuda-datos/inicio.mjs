// S21-d: imágenes de la ayuda del Inicio. Datos INVENTADOS (ver comun.mjs).
// La forma de cada respuesta es la del servidor; se compara con `npm run ayuda:imagenes -- inicio --forma`.
import { PERSONA, PLAZA, comunes } from './comun.mjs'

const PENDIENTE = (clave, grupo, gravedad, titulo, detalle, datos = {}) => ({
	clave, grupo, gravedad, de_todo: false, marca: null, caso: null, titulo, detalle, ruta: '/inicio', numero: null, enlaces: [], ...datos,
})
const ENLACES = [{ texto: 'Asígnales cuentas', ruta: '/asignacion' }, { texto: 'dales de baja', ruta: '/usuarios' }]

const filas = [
	PENDIENTE('fotos_ayer', 'resolver', 'campo', 'gestor no ha subido las fotos del 12/01/2027', '14 visitas esperan sus fotos para saber si están completas.', { numero: 1 }),
	PENDIENTE('sin_cuentas', 'resolver', 'campo', 'gestores activos sin cuentas asignadas', 'Asígnales cuentas o, si ya no trabajan, dales de baja.', { numero: 2, enlaces: ENLACES }),
	PENDIENTE('pagos_faltan', 'resolver', 'cobros', 'Pagos de diciembre de 2026 sin cargar', 'Hay que pedirlos al municipio y cargarlos. El último pago cargado es del 30/11/2026.', { marca: 'Falta' }),
	PENDIENTE('incompletos', 'resolver', 'cobros', 'pagos válidos de enero sin evidencia completa', '$18,450.00 detenidos: así no sale su ficha.', { numero: 8 }),
	PENDIENTE('bajas_sin_fecha', 'resolver', 'datos', 'personas dadas de baja sin fecha', 'Captura la fecha o, si nadie la sabe, "Fecha desconocida" con su motivo.', { numero: 3, de_todo: true }),
	PENDIENTE('posiciones_fuera', 'resolver', 'datos', 'posiciones cambiaron fuera de la web', 'Revisa si están bien y regístralas.', { numero: 2 }),
	PENDIENTE('carga_fotos', 'resolver', 'datos', 'carga de fotos tuya quedó a medias', 'Faltan 6 fotos por subir. Termínala o cancélala.', { numero: 1 }),
	PENDIENTE('vencidas', 'planear', null, 'cuentas asignadas con gestión vencida', 'De 622 asignadas. Pasaron más de 60 días desde su última visita.', { numero: 61 }),
	PENDIENTE('posiciones_sugeridas', 'planear', null, 'predios con una posición sugerida', '6 sin posición y 30 en un punto compartido con otras cuentas.', { numero: 36 }),
]

export const respuestas = {
	...comunes(['inicio_beta.read', 'operacion.read', 'tablero_gerente.read', 'tablero_direccion.read', 'sistema_salud.read', 'usuarios.read', 'usuarios.deactivate']),
	'GET /inicio/pendientes': { plaza: 'ok', dias: 60, filas, sin_revisar: [], revisados: 9, revisado_hace_min: 3 },
	'GET /inicio/tu-dia': {
		plaza: 'ok',
		datos: {
			estado: 'ok', dias: 60,
			focos: [
				{ clave: 'tarde', titulo: '14 pagos llegaron tarde', detalle: 'Más de 60 días después de la última visita: no cuentan.', seccion: 'pagos', monto: 38200, monto_de: 'pagado que no cuenta' },
				{ clave: 'colonias', titulo: '1 colonia grande casi sin visitar', detalle: '130 cuentas sin gestión. La mayor: Colonia Prueba.', seccion: 'territorio', monto: 279500, monto_de: 'adeudan' },
			],
		},
	},
}

export const persona = PERSONA
export const plaza = PLAZA

// Las tomas. Cada marca lleva el número del paso de la ayuda al que corresponde (ver asignacion.mjs). Con ?dia=gerente porque los datos
// de "Tu día" son los de ese bloque.
export const tomas = [
	{
		nombre: 'inicio-pendientes', ruta: '/inicio?dia=gerente', listo: { boton: 'Ver 1 más' },
		recorte: [{ marca: 'inicio-pendientes' }], orilla: 0,
		marcas: [
			{ n: 1, en: { css: '[data-ayuda="inicio-resolver"] li:nth-child(1) div > div:first-child' } },
			{ n: 3, en: { css: '[data-ayuda="inicio-resolver"] li:nth-child(2) a' } },
			{ n: 5, en: { boton: 'Ver 1 más' } },
		],
	},
	{
		nombre: 'inicio-gravedad', ruta: '/inicio?dia=gerente', listo: { boton: 'Ver 1 más' },
		recorte: [{ marca: 'inicio-resolver' }], orilla: 0,
		marcas: [{ n: 1, en: { texto: 'Detiene campo' } }, { n: 2, en: { texto: 'Detiene cobros' } }, { n: 3, en: { texto: 'Datos' } }],
	},
	{
		nombre: 'inicio-planear', ruta: '/inicio?dia=gerente', listo: { boton: 'Ver 2 temas para planear' },
		antes: [{ clic: { boton: 'Ver 2 temas para planear' } }, { esperar: { boton: 'Ocultar los temas para planear' } }],
		recorte: [{ marca: 'inicio-planear' }],
		marcas: [{ n: 1, en: { boton: 'Ocultar los temas para planear' } }, { n: 2, en: { css: '[data-ayuda="inicio-planear"] li:nth-child(1) a' } }],
	},
	{
		nombre: 'inicio-dia', ruta: '/inicio?dia=gerente', listo: { boton: 'Ver Tablero de Gerente', prefijo: true },
		recorte: [{ marca: 'inicio-dia' }], orilla: 0,
		marcas: [{ n: 2, en: { marca: 'inicio-bloques' } }, { n: 3, en: { boton: 'Ver Tablero de Gerente', prefijo: true } }],
	},
]

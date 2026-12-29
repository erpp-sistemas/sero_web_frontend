// S21: imágenes de la ayuda de Gestiones por completar. Datos INVENTADOS (ver comun.mjs y operacion.mjs).
import { comunes } from './comun.mjs'
import { GESTORES, HOY, hora } from './operacion.mjs'

const FECHA = '2027-01-12'
const V = (h, cuenta, falta, n, datos = {}) => ({ hora: hora(h, FECHA), cuenta, estatus: 'Predio localizado', tarea: 'Entrega de carta invitación', llegando: false, falta, domicilio: `Calle Muestra ${n}, Colonia Ejemplo`, ...datos })

export const respuestas = {
	...comunes(['operacion.read', 'operacion_completar.read', 'operacion_fotos.read', 'operacion_fotos.create', 'operacion_ubicacion.read', 'operacion_ubicacion.create', 'asignacion_beta.read', 'asignacion_beta.create']),
	'GET /operacion/completar': {
		fecha: FECHA, hoy: HOY, ultimo_dia: FECHA, desde_minimo: '2026-10-15', generado_en: hora('10:15'), dias: [{ fecha: FECHA, pendientes: 3 }],
		gestores: [
			{ id_usuario: GESTORES.alma[0], nombre: GESTORES.alma[1], visitas: [V('10:24', '990012', ['fachada'], 8), V('11:52', '990014', ['ubicacion'], 16)] },
			{ id_usuario: GESTORES.carla[0], nombre: GESTORES.carla[1], visitas: [V('12:05', '990031', ['evidencia'], 24, { estatus: 'Lote baldío' })] },
		],
	},
}

export const tomas = [
	{
		nombre: 'completar-foto', ruta: `/operacion/completar?dia=${FECHA}`, ancho: 1140, listo: { marca: 'completar-lista' },
		recorte: [{ marca: 'completar-dia' }, { marca: 'completar-lista' }], arriba: true, orilla: 20,
		marcas: [{ n: 1, en: { css: '[data-ayuda="completar-dia"] .MuiTextField-root' } }, { n: 2, en: { boton: 'Agregar foto' } }],
	},
]

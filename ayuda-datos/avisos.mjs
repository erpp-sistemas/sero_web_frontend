// S21: imagen de la ayuda de Avisos enviados. Datos INVENTADOS: personas y avisos que no existen.
import { comunes } from './comun.mjs'
import { GESTORES, hora } from './operacion.mjs'

const aviso = (id, persona, mio, leido, cuando) => ({ id, persona, mio, cuando, tipo: 'resumen', asuntos: 3, prueba: false, leido, titulo: 'Tu resumen de hoy', contenido: null, envios: [{ dispositivo: 'Teléfono', estado: 'entregado', intentos: 1 }] })

export const respuestas = {
	...comunes(['avisos_envios.read']),
	'GET /admin/avisos': {
		modo: 'enviar', piloto: null, navegador: 'listo', reciben: 4, siguiente: null,
		avisos: [aviso(1, 'Persona de ejemplo', true, false, hora('08:00')), aviso(2, GESTORES.alma[1], false, true, hora('08:00'))],
	},
}

export const tomas = [
	{
		nombre: 'avisos-revisar', ruta: '/configuracion/avisos', ancho: 1140, listo: { boton: 'Ver qué dice' },
		recorte: [{ marca: 'avisos-estado' }, { marca: 'avisos-lista' }], arriba: true,
		marcas: [{ n: 1, en: { texto: 'Encendidos' } }, { n: 2, en: { texto: 'Leído' } }, { n: 3, en: { boton: 'Ver qué dice' } }],
	},
]

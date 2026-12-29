// S21: imagen de la ayuda de Mi asistencia. Datos INVENTADOS: horas y días que no existen.
import { comunes } from './comun.mjs'
import { respuestas as deAsistencia } from './asistencia.mjs'
import { GESTORES } from './operacion.mjs'

const persona = deAsistencia[`GET /asistencia-beta/persona/${GESTORES.alma[0]}`]

export const respuestas = {
	...comunes(['mi_asistencia.read']),
	'GET /mi-asistencia': { ...persona, quien_decide: 'Las correcciones las decide tu jefe directo' },
}

export const tomas = [
	{
		nombre: 'mi-asistencia-dias', ruta: '/mi-asistencia?desde=2027-01-01&hasta=2027-01-15', ancho: 1140, listo: { marca: 'asistencia-dias' },
		recorte: [{ marca: 'asistencia-periodo' }, { marca: 'asistencia-dias' }], arriba: true,
		marcas: [{ n: 1, en: { marca: 'asistencia-periodo' } }, { n: 2, en: { texto: '08:58' } }, { n: 3, en: { texto: 'Sin registro' } }],
	},
]

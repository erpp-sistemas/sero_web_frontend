// S21-g: ayuda de Mi asistencia. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- mi-asistencia (tomas en ayuda-datos/mi-asistencia.mjs).
import manifiesto from '../imagenes/mi-asistencia.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Tus entradas y salidas, como se registraron, y las correcciones que pidas.',
	paraQue: [
		'Ver tus días y tus horas.',
		'Pedir que se corrija un día que está mal.',
		'Saber en qué va lo que pediste.',
	],
	recorrido: [
		{ marca: 'asistencia-periodo', titulo: 'El periodo', texto: 'Esta quincena u otro periodo.' },
		{ marca: 'asistencia-cifras', titulo: 'En resumen', texto: 'Días con registro, horas y lo que quedó sin registro.' },
		{ marca: 'asistencia-dias', titulo: 'Tus días', texto: 'Entrada, salida y horas. Si uno está mal, ábrelo.' },
	],
	tareas: [
		{
			clave: 'ver',
			titulo: 'Ver tus días y tus horas',
			donde: [{ marca: 'asistencia-dias', texto: 'Aquí están tus días.' }],
			preguntas: ['cómo veo mi asistencia', 'cuántas horas llevo', 'ver mis checadas'],
			pasos: [
				'Elige el periodo.',
				'Cada día muestra tu entrada, tu salida y las horas.',
				'Lo que no se checó sale como “Sin registro”: nada se rellena.',
			],
			cuidado: 'Un día sin entrada o sin salida no suma horas.',
			imagenes: [{ nombre: 'mi-asistencia-dias', alt: 'Tus días del periodo. Están señalados el periodo, un día completo y uno sin registro.' }],
		},
		{
			clave: 'pedir',
			titulo: 'Pedir que se corrija un día',
			donde: [{ marca: 'asistencia-dias', texto: 'Abre el día que está mal.' }],
			preguntas: ['se me olvidó checar', 'mi hora de entrada está mal', 'cómo corrijo mi asistencia', 'pedir una corrección'],
			pasos: [
				'Abre el día y toca “Pedir corrección”.',
				'Contesta qué te pasó y escribe la hora correcta.',
				'Toca “Pedir corrección”. La decide otra persona.',
				'Mientras está en espera puedes cancelarla.',
			],
			cuidado: 'Lo que registró la app no se borra: la corrección queda aparte.',
		},
	],
}

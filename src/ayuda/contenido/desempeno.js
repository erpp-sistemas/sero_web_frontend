// S21-f: ayuda de Operación › Desempeño. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- desempeno (tomas en ayuda-datos/desempeno.mjs).
import manifiesto from '../imagenes/desempeno.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Cómo le fue a cada gestor en un periodo y con quién conviene hablar.',
	paraQue: [
		'Comparar las visitas del periodo con las del periodo anterior.',
		'Ver a quién le faltan fotos o ubicación, o no checó.',
		'Encontrar las esperas largas entre visitas.',
	],
	recorrido: [
		{ marca: 'desempeno-periodo', titulo: 'Elige el periodo', texto: 'La semana, este mes, el anterior o las fechas que quieras, hasta 92 días.' },
		{ marca: 'desempeno-cifras', titulo: 'Las cifras del equipo', texto: 'Visitas, gestores que trabajaron, visitas completas y predios encontrados.' },
		{ marca: 'desempeno-hablar', titulo: 'Con quién hablar', texto: 'Quien tiene muchas visitas incompletas o no checó varios días que le tocaba.' },
		{ marca: 'desempeno-gestores', titulo: 'Cada gestor', texto: 'Toca un nombre para ver más y abrir su periodo.' },
	],
	tareas: [
		{
			clave: 'periodo',
			titulo: 'Ver el desempeño de un periodo',
			donde: [{ marca: 'desempeno-periodo', texto: 'El periodo se elige aquí.' }],
			preguntas: ['cómo le fue al equipo este mes', 'ver el desempeño de la semana', 'comparar con el mes anterior', 'cuántas visitas hicieron en un periodo'],
			pasos: [
				'Toca “Últimos 7 días”, “Este mes” o “Mes anterior”.',
				'Para otras fechas, llena “Desde” y “Hasta” y toca “Ver periodo”.',
				'Las cifras se comparan con el periodo anterior del mismo tamaño.',
				'Los días (60, 90, 120 u “Otro”) dicen cuánto después de la visita cuenta un pago. Solo cambian los pagos.',
			],
			cuidado: 'Si el periodo no tiene pagos cargados, la pantalla lo dice: no quiere decir que no se cobró.',
			imagenes: [{ nombre: 'desempeno-periodo', alt: 'La parte de arriba de Desempeño. Están señalados los periodos, las fechas y las cifras del equipo.' }],
		},
		{
			clave: 'esperas',
			titulo: 'Encontrar las esperas largas',
			donde: [{ marca: 'desempeno-gestores', texto: 'Las esperas están en la columna “Ritmo”.' }],
			preguntas: ['cómo encuentro las esperas largas', 'quién deja mucho tiempo sin visitar', 'tiempos muertos', 'cuánto tardan entre visitas'],
			pasos: [
				'En “¿Cómo le fue a cada gestor?”, mira la columna “Ritmo”.',
				'Toca las esperas de una persona: se abren en un panel.',
				'Cada espera dice la visita de antes y la de después.',
				'“Ver su día ›” abre ese día con la ruta y las fotos.',
			],
			cuidado: 'Una espera no quiere decir que no trabajó: puede ser un traslado, la comida o falta de señal.',
			imagenes: [{ nombre: 'desempeno-esperas', alt: 'El panel de esperas de una persona, con la visita de antes, la de después y el enlace a ese día señalados.' }],
		},
		{
			clave: 'gestor',
			titulo: 'Ver el periodo de un gestor',
			donde: [{ marca: 'desempeno-gestores', texto: 'Toca su nombre.' }],
			preguntas: ['cómo veo el desempeño de una persona', 'ver el mes de un gestor', 'qué hizo cada día un gestor'],
			pasos: [
				'En la tabla, toca el nombre: se abre su renglón con más datos.',
				'Toca “Ver su periodo ›”.',
				'Arriba están sus cifras; abajo, lo que hizo cada día.',
				'Toca un día para verlo con su ruta y sus fotos.',
			],
			imagenes: [{ nombre: 'desempeno-gestor', alt: 'Un renglón abierto de la tabla, con el enlace para ver su periodo señalado.' }],
		},
	],
}

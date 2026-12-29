// S21-g: ayuda de Configuración › Avisos. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- avisos (tomas en ayuda-datos/avisos.mjs).
import manifiesto from '../imagenes/avisos.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'A quién se le mandó cada aviso de SERO y si le llegó.',
	paraQue: [
		'Saber si los avisos están apagados, en prueba o encendidos.',
		'Ver a cuántas personas se les preparan hoy.',
		'Revisar los últimos avisos y cómo le fue a cada uno.',
	],
	recorrido: [
		{ marca: 'avisos-estado', titulo: 'Cómo están', texto: 'Apagados, en prueba o encendidos, y a cuántas personas les tocan.' },
		{ marca: 'avisos-lista', titulo: 'Los últimos avisos', texto: 'De los demás solo se ve cuántos asuntos llevaba cada aviso.' },
		{ marca: 'avisos-actualizar', titulo: 'Actualizar', texto: 'Vuelve a leer la lista.' },
	],
	tareas: [
		{
			clave: 'revisar',
			titulo: 'Saber si un aviso llegó',
			donde: [{ marca: 'avisos-lista', texto: 'Cada renglón dice cómo le fue.' }],
			preguntas: ['le llegó el aviso', 'por qué no llegan los avisos', 'están encendidos los avisos', 'ver los avisos enviados'],
			pasos: [
				'Arriba ves si están apagados, en prueba o encendidos.',
				'En “Últimos avisos”, cada renglón dice si se leyó o no.',
				'En los tuyos puedes tocar “Ver qué dice”.',
				'Se conservan 30 días.',
			],
			cuidado: 'En prueba se preparan y se ven aquí, pero no le llegan a nadie. Cada quien elige los suyos en Mi cuenta.',
			imagenes: [{ nombre: 'avisos-revisar', alt: 'Los avisos enviados. Están señalados cómo están, si se leyó un aviso y el botón para ver qué dice.' }],
		},
	],
}

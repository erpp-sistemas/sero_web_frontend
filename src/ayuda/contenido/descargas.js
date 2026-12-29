// S21-f: ayuda de Operación › Descargar gestiones. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- descargas (tomas en ayuda-datos/descargas.mjs).
import manifiesto from '../imagenes/descargas.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Las gestiones de un periodo en Excel o CSV, con las columnas que elijas.',
	paraQue: [
		'Bajar las gestiones con los datos del formulario y el estado de sus fotos.',
		'Elegir las columnas y su orden, y guardarlas como plantilla.',
		'Preparar archivos grandes mientras sigues trabajando.',
	],
	recorrido: [
		{ marca: 'descargas-periodo', titulo: 'Periodo y formato', texto: 'Un periodo rápido o las fechas que quieras, hasta 366 días.' },
		{ marca: 'descargas-columnas', titulo: 'Las columnas', texto: 'Marca las que necesitas y ordénalas. Puedes guardarlas como plantilla.' },
		{ marca: 'descargas-lista', titulo: 'Tus descargas', texto: 'Aquí aparecen cuando están listas. Se borran solas después de un tiempo.' },
	],
	tareas: [
		{
			clave: 'descargar',
			titulo: 'Descargar gestiones con las columnas que elijas',
			donde: [{ marca: 'descargas-periodo', texto: 'Empieza por el periodo.' }],
			preguntas: ['cómo descargo las gestiones', 'bajar las gestiones a excel', 'sacar un archivo con las visitas', 'elegir las columnas del excel'],
			pasos: [
				'Elige el periodo y el formato.',
				'En “Columnas”, marca las que necesitas o elige una plantilla.',
				'Ordénalas con las flechas de la lista de orden, junto a las casillas.',
				'Toca “Preparar descarga”.',
				'Cuando esté lista, toca “Descargar” en “Tus descargas”.',
			],
			cuidado: 'Solo se prepara una descarga tuya a la vez. Las columnas de adeudo necesitan su propio permiso.',
			imagenes: [{ nombre: 'descargas-columnas', alt: 'Las columnas elegidas. Están señalados las casillas, el orden en el archivo y el botón para preparar.' }],
		},
		{
			clave: 'plantilla',
			titulo: 'Guardar tus columnas como plantilla',
			donde: [{ marca: 'descargas-columnas', texto: 'El botón está junto a la plantilla.' }],
			preguntas: ['guardar las columnas que uso', 'cómo hago una plantilla de descarga', 'compartir una plantilla'],
			pasos: [
				'Marca y ordena las columnas.',
				'Toca “Guardar como plantilla…” y ponle un nombre.',
				'Si quieres, compártela con todos los que pueden descargar.',
				'La próxima vez elígela en “Plantilla”.',
			],
		},
	],
}

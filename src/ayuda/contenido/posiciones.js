// S21-f: ayuda de Operación › Posiciones de predios. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- posiciones (tomas en ayuda-datos/posiciones.mjs).
import manifiesto from '../imagenes/posiciones.js'

const CORREGIR = 'predio_posicion.update'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'La posición de cada predio: la que ve la app de los gestores para llegar.',
	paraQue: [
		'Ver dónde está un predio y su historial de cambios.',
		'Encontrar las cuentas sin posición, con un punto compartido o fuera de la plaza.',
		{ permiso: [CORREGIR, 'predio_posicion.create'], texto: 'Corregir posiciones, una por una o desde un archivo.' },
	],
	recorrido: [
		{ marca: 'posiciones-titulo', titulo: 'La posición oficial', texto: 'Es la que ve la app de los gestores. Cada predio conserva su historial.', conPermiso: { permiso: 'predio_posicion.update', texto: 'Es la que ve la app de los gestores. Cada corrección pide motivo y queda en el historial.' } },
		{ marca: 'posiciones-vistas', titulo: 'Las vistas', texto: 'Buscar una cuenta y las listas por revisar, cada una con su número de cuentas.', conPermiso: { permiso: 'predio_posicion.create', texto: 'Buscar una cuenta, las listas por revisar y la carga desde un archivo, que no cambia nada hasta aplicar.' } },
		{ marca: 'posiciones-buscar', titulo: 'Busca una cuenta', texto: 'Verás su punto en el mapa, la posición sugerida y su historial.' },
	],
	tareas: [
		{
			clave: 'corregir',
			permiso: CORREGIR,
			en: { vista: 'buscar' },
			titulo: 'Corregir la posición de un predio',
			donde: [{ marca: 'posiciones-buscar', texto: 'Escribe la cuenta aquí.' }],
			preguntas: ['cómo corrijo la posición de un predio', 'el predio está mal ubicado', 'la app manda al gestor a otro lado', 'mover el punto de una cuenta'],
			pasos: [
				'En “Buscar cuenta”, escribe la cuenta y toca “Buscar”.',
				'Haz clic en el mapa o arrastra N hasta el lugar correcto.',
				'Si hay posición sugerida, puedes tocar “Usar sugerencia”.',
				'Elige el motivo y toca “Guardar posición”.',
				'El gestor la ve la próxima vez que la app descargue sus cuentas.',
			],
			cuidado: 'Esto cambia la posición del predio. La ubicación de una visita se corrige desde el día del gestor.',
			imagenes: [{ nombre: 'posiciones-corregir', alt: 'Una cuenta con su mapa. Están señalados la posición sugerida, el motivo y el botón para guardar.' }],
		},
		{
			clave: 'sugerencias',
			permiso: CORREGIR,
			en: { vista: 'sin_posicion' },
			tambienEn: [{ vista: 'aproximadas' }, { vista: 'fuera_del_area' }],
			titulo: 'Usar la posición sugerida en varias cuentas',
			donde: [{ marca: 'posiciones-lista', texto: 'Marca las cuentas en esta lista.' }],
			preguntas: ['usar la sugerencia en muchas cuentas', 'corregir las cuentas sin posición', 'arreglar los puntos compartidos', 'qué es una posición confiable'],
			pasos: [
				'Abre “Sin posición” o “Punto compartido”.',
				'Marca las cuentas. Las “Confiable” son las más seguras.',
				'Toca el botón de usar la sugerencia y elige el motivo.',
				'Confirma: se aplica al guardar y se puede deshacer.',
			],
			cuidado: 'Revisa en el mapa las que dicen “De una visita” antes de usarlas.',
			imagenes: [{ nombre: 'posiciones-sugerencias', alt: 'La lista de cuentas sin posición con dos marcadas. Están señaladas la sugerencia y el botón para usarla.' }],
		},
		{
			clave: 'deshacer',
			permiso: CORREGIR,
			titulo: 'Deshacer un cambio o una carga de posiciones',
			donde: [{ marca: 'posiciones-buscar', texto: 'Busca la cuenta para ver su historial.' }, { marca: 'posiciones-archivo', texto: 'Las cargas están debajo.' }],
			preguntas: ['deshacer una corrección de posición', 'me equivoqué al mover un predio', 'deshacer una carga de posiciones'],
			pasos: [
				'De una cuenta: búscala y, en su historial, toca “Deshacer”.',
				'De una carga: abre “Carga masiva”, toca “Ver ›” y luego “Deshacer carga”.',
				'El cambio original se queda en el historial.',
			],
		},
		{
			clave: 'archivo',
			permiso: 'predio_posicion.create',
			en: { vista: 'carga' },
			titulo: 'Cargar posiciones desde un archivo',
			donde: [{ marca: 'posiciones-archivo', texto: 'Primero la plantilla, luego el archivo.' }],
			preguntas: ['cargar posiciones desde excel', 'subir coordenadas en bloque', 'plantilla de posiciones', 'cómo cambio muchas posiciones'],
			pasos: [
				'En “Carga masiva”, toca “Descargar plantilla completa”.',
				'Llena solo las columnas verdes: la latitud y longitud nuevas, o Sí en usar sugerencia.',
				'Elige el archivo y toca “Revisar archivo”: todavía no cambia nada.',
				'Revisa la vista previa y toca el botón de aplicar.',
			],
			cuidado: 'La vista previa vence a las 24 horas. Al aplicar, la app usará las posiciones nuevas.',
			imagenes: [{ nombre: 'posiciones-archivo', alt: 'La carga desde un archivo. Están señalados la plantilla, la elección del archivo y el botón para revisarlo.' }],
		},
	],
}

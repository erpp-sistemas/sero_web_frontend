// S21-e: ayuda de Información de la cuenta (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- cuenta (tomas en ayuda-datos/cuenta.mjs).
import manifiesto from '../imagenes/cuenta.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Todo lo de una cuenta en un solo lugar: datos, adeudo, visitas y fotos, pagos, posición e historial.',
	paraQue: [
		'Buscar una cuenta por su número o por la calle.',
		'Saber por qué un pago cuenta o no cuenta.',
		'Revisar sus visitas, fotos y ubicación sin ir a otra pantalla.',
	],
	recorrido: [
		{ marca: 'cuenta-resumen', titulo: 'Lo importante arriba', texto: 'Adeudo, pagos, semáforo, asignación, posición y última visita.' },
		{ marca: 'cuenta-secciones', titulo: 'El detalle', texto: 'Visitas y fotos, pagos con su motivo, posición e historial.' },
		{ marca: 'cuenta-pdf', permiso: 'cuenta_beta.export', titulo: 'La ficha en PDF', texto: 'La descarga queda registrada. Para abrir otra cuenta, presiona Ctrl + K.' },
	],
	tareas: [
		{
			clave: 'buscar',
			titulo: 'Buscar una cuenta',
			donde: [{ marca: 'cuenta-buscar', texto: 'Escribe aquí la cuenta o la calle.' }],
			preguntas: ['cómo busco una cuenta', 'buscar por dirección', 'buscar una cuenta con ctrl k', 'ver la información de una cuenta'],
			pasos: [
				'Escribe el inicio de la cuenta o la calle y el número.',
				'Toca la cuenta en la lista.',
				'Desde cualquier pantalla, presiona Ctrl + K y escribe el inicio de la cuenta.',
				'El nombre del propietario está oculto: se ve con “Mostrar”, si tienes permiso.',
			],
			cuidado: 'Cada vez que se muestra un nombre queda registrado quién lo vio.',
			imagenes: [{ nombre: 'cuenta-buscar', alt: 'El buscador de cuentas con sus resultados. Están señalados el campo y una cuenta de la lista.' }],
		},
		{
			clave: 'pago',
			titulo: 'Saber por qué un pago es o no válido',
			donde: [{ marca: 'cuenta-secciones', texto: 'Abre la sección de pagos.' }],
			preguntas: ['por qué un pago no es válido', 'por qué no cuenta este pago', 'ver los pagos de una cuenta', 'cuándo pagó la cuenta'],
			pasos: [
				'Abre la sección de pagos.',
				'Cada pago dice si cuenta y por qué.',
				'Toca “Ver por qué” para revisar: padrón, visita, fechas, días y periodo.',
				'Desde ahí puedes ir a revisar sus fotos en Pagos válidos.',
			],
			cuidado: 'Si a la visita le falta evidencia, el pago cuenta igual; la falta importa para su ficha.',
			imagenes: [{ nombre: 'cuenta-pago', alt: 'El detalle de un pago. Están señalados si cuenta, lo que se revisa y el enlace a Pagos válidos.' }],
		},
		{
			clave: 'posicion',
			permiso: 'predio_posicion.update',
			titulo: 'Corregir la posición desde la ficha',
			donde: [{ marca: 'cuenta-resumen', texto: 'Está en “Posición del predio”.' }],
			preguntas: ['corregir la posición desde la cuenta', 'el mapa de la cuenta está mal', 'ver dónde está una cuenta'],
			pasos: [
				'En “Posición del predio”, toca “Corregir posición”.',
				'Se abre al lado, sin salir de la ficha.',
				'Marca el punto en el mapa o usa la sugerida, elige el motivo y guarda.',
				'El gestor la ve la próxima vez que la app descargue sus cuentas.',
			],
		},
		{
			clave: 'fotos',
			permiso: ['operacion_fotos.create', 'operacion_fotos.update'],
			titulo: 'Subir o corregir fotos desde la ficha',
			donde: [{ marca: 'cuenta-secciones', texto: 'Abre la sección de visitas y fotos.' }],
			preguntas: ['subir fotos desde la cuenta', 'agregar la fachada a una cuenta', 'ver las fotos de las visitas de una cuenta'],
			pasos: [
				'Abre la sección de visitas y fotos.',
				'En la visita, toca “Agregar o corregir fotos”.',
				'En el panel agrega la que falta o cambia la principal.',
				'Al cerrarlo sigues en la ficha.',
			],
			cuidado: '“Hacer principal” se aplica con un solo toque. Todo cambio de fotos se puede deshacer.',
			imagenes: [{ nombre: 'cuenta-fotos', alt: 'Una visita de la ficha con sus fotos. Está señalado el botón para agregar o corregir fotos.' }],
		},
		{
			clave: 'observaciones',
			permiso: 'cuenta_observaciones.read',
			titulo: 'Ver las observaciones del gestor',
			donde: [{ marca: 'cuenta-secciones', texto: 'Están en cada visita.' }],
			preguntas: ['dónde veo las observaciones', 'qué anotó el gestor', 'ver el motivo de no pago'],
			pasos: [
				'Abre la sección de visitas y fotos.',
				'Cada visita muestra su motivo de no pago y sus observaciones.',
				'Solo las ve quien tiene ese permiso.',
			],
		},
		{
			clave: 'pdf',
			permiso: 'cuenta_beta.export',
			titulo: 'Descargar el PDF de la cuenta',
			donde: [{ marca: 'cuenta-resumen', texto: 'El botón está arriba de la ficha.' }],
			preguntas: ['descargar el pdf de una cuenta', 'imprimir la información de la cuenta', 'sacar un reporte de la cuenta'],
			pasos: [
				'Abre la cuenta.',
				'Toca “Descargar PDF”.',
				'Trae solo lo que tienes permiso de ver. La descarga queda registrada.',
			],
		},
	],
}

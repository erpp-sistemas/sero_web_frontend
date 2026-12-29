// S21-g: ayuda de Configuración › Menú. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- menu (tomas en ayuda-datos/menu.mjs).
import manifiesto from '../imagenes/menu.js'

const EDITAR = 'menus.update'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Cómo se ve el menú lateral: secciones, opciones, nombres, íconos y orden.',
	paraQue: [
		'Ver el menú como lo ve cada rol.',
		{ permiso: EDITAR, texto: 'Cambiar nombres, íconos y orden, o mover y ocultar opciones.' },
		'Revisar quién cambió qué en el historial.',
	],
	recorrido: [
		{ marca: 'menu-partes', titulo: 'Secciones e historial', texto: 'El menú y todos sus cambios.' },
		{ marca: 'menu-secciones', titulo: 'Las secciones', texto: 'Cada una con sus opciones y quién las ve.' },
		{ marca: 'menu-vista', titulo: 'Vista por rol', texto: 'Así ve el menú cada rol.' },
	],
	tareas: [
		{
			clave: 'ordenar',
			permiso: EDITAR,
			titulo: 'Ordenar el menú',
			donde: [{ marca: 'menu-secciones', texto: 'Las flechas están en cada renglón.' }],
			preguntas: ['cómo ordeno el menú', 'subir una opción del menú', 'mover una pantalla a otra sección', 'cambiar el orden de las secciones'],
			pasos: [
				'Usa las flechas para subir o bajar una sección o una opción.',
				'Para pasarla a otra sección, toca “Editar” y luego “Mover a otra sección”.',
				'Para una pantalla que no se ve, toca “Agregar opción”.',
				'Cada cambio se guarda al momento.',
			],
			cuidado: 'Las flechas guardan con un solo toque, para todos. Se puede deshacer desde el historial.',
			imagenes: [{ nombre: 'menu-ordenar', alt: 'Dos secciones del menú. Están señaladas las flechas para subir y bajar y el botón para agregar una opción.' }],
		},
		{
			clave: 'renombrar',
			permiso: EDITAR,
			titulo: 'Cambiar el nombre u ocultar',
			donde: [{ marca: 'menu-secciones', texto: 'Toca “Editar” en el renglón.' }],
			preguntas: ['cambiar el nombre de una opción', 'ocultar una pantalla del menú', 'cambiar el ícono'],
			pasos: [
				'Toca “Editar” en la sección u opción.',
				'Toca “Renombrar”, “Cambiar ícono” o “Ocultar del menú”.',
				'Ocultar no quita permisos: quien los tenga puede abrirla con su dirección.',
				'Quién ve cada pantalla se cambia en Roles y permisos.',
			],
		},
		{
			clave: 'deshacer',
			permiso: EDITAR,
			titulo: 'Deshacer un cambio del menú',
			donde: [{ marca: 'menu-partes', texto: 'Abre el historial.' }],
			preguntas: ['deshacer un cambio del menú', 'regresar el menú como estaba', 'quién movió el menú'],
			pasos: [
				'Abre “Historial”.',
				'Busca el cambio y toca “Deshacer”.',
				'El menú vuelve a como estaba y queda anotado.',
			],
		},
	],
}

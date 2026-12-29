// S21-g: ayuda de Configuración › Roles y permisos. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- roles (tomas en ayuda-datos/roles.mjs).
import manifiesto from '../imagenes/roles.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Lo que puede ver y hacer cada rol en la web.',
	paraQue: [
		'Ver los permisos de cada rol.',
		{ permiso: 'roles.update', texto: 'Cambiarlos y ver antes a cuántas personas afecta.' },
		{ permiso: 'roles.create', texto: 'Crear roles personalizados a partir de uno de siempre.' },
	],
	recorrido: [
		{ marca: 'roles-lista', titulo: 'Los roles', texto: 'Elige uno para ver sus permisos.' },
		{ marca: 'roles-permisos', titulo: 'Sus permisos', texto: 'Por pantalla: ver, crear, cambiar y más.' },
		{ marca: 'roles-guardar', permiso: 'roles.update', titulo: 'Guardar con vista previa', texto: 'Nada cambia hasta que revisas y guardas.' },
		{ marca: 'roles-nuevo', permiso: 'roles.create', titulo: 'Rol nuevo', texto: 'Parte de un rol de siempre y cambia solo lo de la web.' },
	],
	tareas: [
		{
			clave: 'cambiar',
			permiso: 'roles.update',
			titulo: 'Cambiar los permisos de un rol',
			donde: [{ marca: 'roles-permisos', texto: 'Marca o quita aquí.' }],
			preguntas: ['cómo cambio los permisos', 'dar acceso a una pantalla a un rol', 'quitar un permiso al coordinador', 'qué puede ver un gerente'],
			pasos: [
				'Elige el rol.',
				'Marca o quita permisos. Todavía no cambia nada.',
				'Toca “Revisar y guardar”.',
				'La vista previa dice a cuántas personas afecta.',
				'Confirma para guardar.',
			],
			cuidado: 'El cambio aplica a todas las personas con ese rol, salvo sus excepciones. No puedes dar lo que tú no tienes.',
			imagenes: [{ nombre: 'roles-cambiar', alt: 'Los permisos de un rol. Están señalados el rol elegido, una casilla y el botón para revisar y guardar.' }],
		},
		{
			clave: 'nuevo',
			permiso: 'roles.create',
			titulo: 'Crear un rol personalizado',
			donde: [{ marca: 'roles-nuevo', texto: 'Se crea aquí.' }],
			preguntas: ['cómo creo un rol', 'un rol con menos permisos', 'rol personalizado'],
			pasos: [
				'Toca “Nuevo rol”.',
				'Elige el rol del que parte: para reportes y la app se comporta como ese.',
				'Ajusta sus permisos y guarda.',
				'Asígnalo desde Usuarios.',
			],
		},
	],
}

// S21-g: ayuda de Mi cuenta. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- mi-cuenta (tomas en ayuda-datos/mi-cuenta.mjs).
import manifiesto from '../imagenes/mi-cuenta.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Tus datos, cómo quieres ver SERO, tus sesiones y tus avisos.',
	paraQue: [
		'Elegir tema, plaza al entrar y días para contar un pago.',
		'Cambiar tu contraseña y cerrar sesiones que no reconozcas.',
		'Decidir cuándo y dónde te llegan los avisos.',
	],
	recorrido: [
		{ marca: 'mi-cuenta-secciones', titulo: 'Las secciones', texto: 'Datos, preferencias, avisos, seguridad y tu actividad.' },
		{ marca: 'mi-cuenta-contenido', titulo: 'Lo de cada sección', texto: 'Lo que cambies se guarda en tu cuenta y vale en cualquier equipo.' },
		{ marca: 'mi-cuenta-titulo', titulo: 'Solo tuyo', texto: 'Aquí solo cambias lo tuyo; tus accesos los cambia quien administra Usuarios.' },
	],
	tareas: [
		{
			clave: 'preferencias',
			en: { ver: 'preferencias' },
			titulo: 'Cambiar el tema, la plaza o los días',
			donde: [{ marca: 'mi-cuenta-secciones', texto: 'Abre “Preferencias”.' }],
			preguntas: ['cómo pongo el modo oscuro', 'cambiar la plaza al entrar', 'cambiar los días de los pagos válidos', 'quitar los recorridos de ayuda'],
			pasos: [
				'Abre “Preferencias”.',
				'Elige el tema: claro, oscuro o el de tu computadora.',
				'Elige la plaza con la que entras y los días para contar un pago.',
				'Se guarda al elegir.',
			],
			imagenes: [{ nombre: 'mi-cuenta-preferencias', alt: 'Las preferencias. Están señalados el tema, la plaza al entrar y los días.' }],
		},
		{
			clave: 'contrasena',
			en: { ver: 'seguridad' },
			titulo: 'Cambiar tu contraseña',
			donde: [{ marca: 'mi-cuenta-secciones', texto: 'Abre “Seguridad”.' }],
			preguntas: ['cómo cambio mi contraseña', 'cambiar clave', 'olvidé si cambié mi contraseña'],
			pasos: [
				'Abre “Seguridad”.',
				'Escribe tu contraseña actual y dos veces la nueva, de al menos 8 caracteres.',
				'Toca “Cambiar contraseña”.',
				'Se cierran tus demás sesiones de la web.',
			],
			cuidado: 'La app del teléfono usa la misma contraseña. Pide el cambio a quien administra Usuarios para que sigan iguales.',
		},
		{
			clave: 'sesiones',
			en: { ver: 'seguridad' },
			titulo: 'Cerrar sesiones abiertas',
			donde: [{ marca: 'mi-cuenta-contenido', texto: 'Están al principio de Seguridad.' }],
			preguntas: ['cerrar mi sesión en otra computadora', 'dónde está abierta mi cuenta', 'cerrar todas las sesiones'],
			pasos: [
				'Abre “Seguridad”.',
				'En “Dónde está abierta tu cuenta” revisa los equipos.',
				'Toca “Cerrar” en el que no reconozcas, o “Cerrar las demás”.',
			],
			cuidado: 'Si no reconoces un equipo, ciérralo y cambia tu contraseña.',
			imagenes: [{ nombre: 'mi-cuenta-sesiones', alt: 'Las sesiones abiertas. Están señalados un equipo, su botón para cerrar y el de cerrar las demás.' }],
		},
		{
			clave: 'avisos',
			en: { ver: 'avisos' },
			titulo: 'Activar los avisos en este equipo',
			donde: [{ marca: 'mi-cuenta-secciones', texto: 'Abre “Avisos”.' }],
			preguntas: ['cómo activo las notificaciones', 'avisos en el teléfono', 'a qué hora llega el resumen'],
			pasos: [
				'Abre “Avisos”.',
				'Elige si quieres el resumen diario y a qué hora.',
				'Toca “Activar en este equipo” y acepta el permiso del navegador.',
				'Prueba con “Mandar una de prueba”.',
			],
			cuidado: 'En iPhone primero hay que agregar SERO a la pantalla de inicio. Las notificaciones nunca llevan montos ni nombres.',
		},
	],
}

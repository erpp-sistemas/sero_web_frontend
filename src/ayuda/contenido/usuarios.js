// S21-g: ayuda de Configuración › Usuarios. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- usuarios (tomas en ayuda-datos/usuarios.mjs).
import manifiesto from '../imagenes/usuarios.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Quién entra a la web y a la app, con qué rol, en qué plazas y qué puede hacer.',
	paraQue: [
		'Encontrar a una persona y revisar sus accesos.',
		{ permiso: 'usuarios.create', texto: 'Dar de alta a personas nuevas.' },
		{ permiso: ['usuarios.deactivate', 'tipo_cuenta.update'], texto: 'Llevar sus altas, bajas, tipo de cuenta y registro de jornada.' },
	],
	recorrido: [
		{ marca: 'usuarios-filtros', titulo: 'Buscar y filtrar', texto: 'Por nombre, correo, rol, plaza o tipo de cuenta.' },
		{ marca: 'usuarios-lista', titulo: 'Cada persona', texto: 'Su rol, plazas, acceso y último ingreso. Toca una para abrir su ficha.' },
		{ marca: 'usuarios-nuevo', permiso: 'usuarios.create', titulo: 'Dar de alta', texto: 'Se llena en cuatro secciones; el rol propone los permisos.' },
	],
	tareas: [
		{
			clave: 'alta',
			permiso: 'usuarios.create',
			titulo: 'Dar de alta a una persona',
			donde: [{ marca: 'usuarios-nuevo', texto: 'Empieza aquí.' }, { marca: 'usuarios-guardar', texto: 'Llena las secciones y crea el usuario.' }],
			preguntas: ['cómo doy de alta a un usuario', 'crear un gestor nuevo', 'registrar a una persona', 'agregar un usuario'],
			pasos: [
				'Toca “Nuevo usuario”.',
				'En los datos, escribe nombre y correo para entrar; “Generar una” te propone la contraseña.',
				'Elige el rol y, si aplica, el jefe directo.',
				'Marca dónde trabaja: plazas, servicios y procesos.',
				'Revisa si entra a la web y a la app, y toca “Crear usuario”.',
			],
			cuidado: 'Si se parece a alguien que ya existe, usa “Copiar de otra persona”: copia rol, plazas y accesos.',
			imagenes: [{ nombre: 'usuarios-alta', alt: 'El alta de una persona. Están señalados el botón para generar una contraseña y los roles.' }],
		},
		{
			clave: 'baja',
			permiso: 'usuarios.deactivate',
			titulo: 'Dar de baja o volver a activar',
			donde: [{ marca: 'usuarios-lista', texto: 'Abre la ficha de la persona.' }, { marca: 'usuarios-activar', texto: 'Se hace aquí.' }],
			preguntas: ['cómo doy de baja a una persona', 'ya no trabaja aquí', 'desactivar un usuario', 'reactivar a alguien', 'fecha de baja desconocida'],
			pasos: [
				'Abre la ficha de la persona.',
				'Toca “Desactivar cuenta…”.',
				'Escribe su último día, o marca “Fecha desconocida” y di por qué.',
				'Confirma con “Desactivar”. No se borra nada.',
				'Para regresarla, toca “Activar” y escribe su primer día de regreso.',
			],
			cuidado: 'Al desactivar deja de entrar a la web y a la app, y se cierran sus sesiones.',
			imagenes: [{ nombre: 'usuarios-baja', alt: 'La ventana para desactivar. Están señalados la fecha, la opción de fecha desconocida y el botón para confirmar.' }],
		},
		{
			clave: 'tipo',
			permiso: 'tipo_cuenta.update',
			titulo: 'Tipo de cuenta y registro de jornada',
			donde: [{ marca: 'usuarios-asistencia', texto: 'En la sección de asistencia de la ficha.' }],
			preguntas: ['marcar una cuenta de prueba', 'esta persona no checa', 'no lleva registro de jornada', 'cuenta de sistema'],
			pasos: [
				'Abre la ficha y ve a “Asistencia”.',
				'En “¿Esta cuenta es de una persona de la nómina?” toca “Cambiar…”.',
				'Elige si es de una persona, de prueba o de un sistema, y guarda.',
				'En “¿Debe registrar su entrada y salida?” puedes decir que no, desde una fecha y con motivo.',
			],
			cuidado: 'Las cuentas de prueba o de sistema no salen en Asistencia. Antes de la fecha que pongas, se le revisa como a cualquier otra persona.',
			imagenes: [{ nombre: 'usuarios-tipo', alt: 'La sección de asistencia de la ficha. Están señaladas las dos preguntas y sus botones para cambiar.' }],
		},
	],
}

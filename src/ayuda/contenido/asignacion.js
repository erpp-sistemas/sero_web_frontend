// S21-a: ayuda de Asignación (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- asignacion (tomas en ayuda-datos/asignacion.mjs).
import manifiesto from '../imagenes/asignacion.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Aquí se ve y se decide qué cuentas visita cada gestor.',
	paraQue: [
		'Ver cuántas cuentas tiene cada gestor y a quién le caben más.',
		{ permiso: 'asignacion_beta.create', texto: 'Dar cuentas a uno o repartirlas entre varios: por colonia, en el mapa o con una lista.' },
		{ permiso: ['asignacion_beta.create', 'asignacion_beta.update'], texto: 'Ver qué va a cambiar antes de guardar, y deshacerlo si hace falta.' },
	],
	recorrido: [
		{ marca: 'asignacion-carga', titulo: 'Cómo va la carga', texto: 'Cuántas cuentas hay asignadas, cuáles ya vencieron y cuáles nadie ha tocado. Toca un número para ver las cuentas.' },
		{ marca: 'asignacion-gestores', titulo: 'Cada gestor', texto: 'Toca un nombre para ver sus cuentas.', conPermiso: { permiso: 'asignacion_beta.update', texto: 'Toca un nombre para ver sus cuentas, reasignarlas o dejarlas sin gestor.' } },
		{ marca: 'asignacion-asignar', permiso: 'asignacion_beta.create', titulo: 'Asignar', texto: 'Por colonia, en el mapa, con una lista o con un Excel. Antes de guardar ves qué va a cambiar.' },
		{ marca: 'asignacion-movimientos', titulo: 'Lo que se ha hecho', texto: 'Aquí queda cada asignación y quién la hizo.', conPermiso: { permiso: ['asignacion_beta.create', 'asignacion_beta.update'], texto: 'Aquí queda cada asignación. Si te equivocas, desde aquí la deshaces.' } },
	],
	tareas: [
		{
			clave: 'asignar',
			titulo: 'Asignar cuentas con una lista o un Excel',
			permiso: 'asignacion_beta.create',
			en: { vista: 'asignar', modo: 'lista' },
			tambienEn: [{ vista: 'asignar', modo: 'excel' }],
			donde: [
				{ marca: 'asignacion-elegir', texto: 'Elige aquí “Lista” o “Excel”.' },
				{ marca: 'asignacion-asignar', texto: 'Empieza con este botón.' },
				{ marca: 'asignacion-vista-asignar', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['asignar cuentas', 'darle cuentas a un gestor', 'subir un excel de asignación', 'mandar cuentas al celular'],
			pasos: [
				'Toca “Asignar cuentas”.',
				'Con pocas cuentas, elige “Lista”: pégalas y elige a quién y la tarea.',
				'Con muchas, elige “Excel” y usa la plantilla de “Descargar plantilla”: trae la columna de cuenta como texto, para que Excel no la cambie por una fecha.',
				'Toca “Ver qué va a cambiar”. Todavía no se guarda nada.',
				'Revisa las que “No se asignan”: dice el motivo de cada una.',
				'Confirma con el botón “Asignar…”, que dice cuántas cuentas son.',
			],
			cuidado: 'El gestor las ve la próxima vez que actualice la app. Si te equivocas, se deshace en “Movimientos”.',
			imagenes: [
				{ nombre: 'asignar-lista', alt: 'Las cuentas pegadas en la lista, con el gestor y la tarea elegidos. Están señalados “Lista”, “Excel” y “Ver qué va a cambiar”.' },
				{ nombre: 'asignar-cambio', alt: 'El resumen de lo que va a cambiar, con el botón para asignar 4 cuentas y la que no se asigna.' },
			],
		},
		{
			clave: 'repartir',
			titulo: 'Repartir una colonia o una zona',
			permiso: 'asignacion_beta.create',
			en: { vista: 'asignar' },
			donde: [
				{ marca: 'asignacion-reparto', texto: 'Revisa aquí cuántas le tocan a cada quien.' },
				{ marca: 'asignacion-repartir', texto: 'Di aquí cómo se reparten.' },
				{ marca: 'asignacion-colonias', texto: 'Marca aquí las colonias.' },
				{ marca: 'asignacion-mapa', texto: 'Dibuja aquí un área o toca una colonia.' },
				{ marca: 'asignacion-elegir', texto: 'Cambia aquí a “Colonia” o “Mapa”.' },
				{ marca: 'asignacion-asignar', texto: 'Empieza con este botón.' },
				{ marca: 'asignacion-vista-asignar', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['repartir cuentas', 'asignar por colonia', 'asignar en el mapa', 'dibujar un área', 'dividir cuentas entre varios gestores'],
			pasos: [
				'Toca “Asignar cuentas” y elige “Colonia” o “Mapa”.',
				'En “Colonia”, marca una o varias. En “Mapa”, toca colonias o usa “Dibujar un área”.',
				'En “Lo que llevas elegido”, deja prendidos los colores que quieras tomar.',
				'En “¿A quién?”, elige a una o varias personas. Luego elige la tarea.',
				'Si son varias, di cuántas a cada quien y qué no se separa. Toca “Ver cómo se reparte”.',
				'Mira cuántas le tocan a cada quien y por dónde andaría. Toca “Ver qué va a cambiar” y confirma.',
			],
			cuidado: 'Las que ya tienen gestor no se toman, a menos que marques su casilla. Entonces cambian de manos.',
			imagenes: [
				{ nombre: 'repartir-colonias', alt: 'Dos colonias marcadas en la tabla y, debajo, los colores que se toman.' },
				{ nombre: 'repartir-entre', alt: 'Dos personas elegidas, la tarea, cómo se reparten y el botón “Ver cómo se reparte”.' },
				{ nombre: 'repartir-propuesta', alt: 'La tabla con cuántas le tocan a cada persona, para cuántos días le alcanzarían, y el mapa de una de ellas.' },
			],
		},
		{
			clave: 'reasignar',
			titulo: 'Pasar cuentas a otro gestor',
			permiso: 'asignacion_beta.update',
			donde: [
				{ marca: 'asignacion-gestores', texto: 'Toca el nombre de quien tiene las cuentas ahora.' },
				{ marca: 'asignacion-vista-gestores', texto: 'Primero entra a esta pestaña y toca el nombre del gestor.' },
			],
			preguntas: ['reasignar', 'cambiar de gestor', 'mover cuentas a otra persona', 'el gestor renunció'],
			pasos: [
				'En “Gestores”, toca el nombre de quien tiene las cuentas.',
				'Marca las cuentas. Los botones de arriba, como “Vencidas” o “Asignadas hoy”, te ayudan a encontrarlas.',
				'En “Reasignar a…”, elige quién las recibe.',
				'Toca “Reasignar”, revisa qué va a cambiar y confirma.',
			],
			cuidado: 'Si son de hoy, el gestor anterior puede traerlas ya en el teléfono: avísale que actualice la app.',
			imagenes: [{ nombre: 'reasignar', alt: 'Las cuentas de un gestor con dos marcadas, el nombre de quien las recibe y el botón “Reasignar”.' }],
		},
		{
			clave: 'quitar',
			titulo: 'Dejar cuentas sin gestor',
			permiso: 'asignacion_beta.update',
			donde: [
				{ marca: 'asignacion-gestores', texto: 'Toca el nombre de quien tiene las cuentas.' },
				{ marca: 'asignacion-vista-gestores', texto: 'Primero entra a esta pestaña y toca el nombre del gestor.' },
			],
			preguntas: ['quitar cuentas', 'desasignar', 'liberar cuentas', 'borrar asignación'],
			pasos: [
				'En “Gestores”, toca el nombre de quien tiene las cuentas.',
				'Marca las que quieres quitarle.',
				'Toca “Dejar sin gestor”, revisa qué va a cambiar y confirma.',
			],
			cuidado: 'La cuenta no se borra: solo deja de tener gestor.',
			imagenes: [{ nombre: 'quitar', alt: 'Las cuentas de un gestor con dos marcadas y el botón “Dejar sin gestor”.' }],
		},
		{
			clave: 'quien-tiene-lugar',
			titulo: 'Ver a quién le caben más cuentas',
			donde: [
				{ marca: 'asignacion-gestores', texto: 'Compara aquí “Asignadas” y “Le alcanza para”.' },
				{ marca: 'asignacion-vista-gestores', texto: 'Está en esta pestaña.' },
			],
			preguntas: ['quién tiene menos cuentas', 'carga de trabajo', 'para cuántos días tiene un gestor', 'quién se está quedando sin cuentas'],
			pasos: [
				'En “Gestores”, toca el encabezado “Le alcanza para” hasta que los menores queden arriba.',
				'Quien tiene pocos días es a quien le caben más.',
				'Revisa “Vencidas” y “Sin tocar”: si tiene muchas, quizá conviene moverlas antes de darle más.',
			],
			cuidado: 'Con “Sin visitas” dice “No se puede calcular”; al ordenar, esas personas salen primero.',
			imagenes: [{ nombre: 'quien-tiene-lugar', alt: 'La tabla de gestores ordenada por “Le alcanza para”, con los de menos días arriba.' }],
		},
		{
			clave: 'deshacer',
			titulo: 'Deshacer una asignación',
			permiso: ['asignacion_beta.create', 'asignacion_beta.update'],
			en: { vista: 'movimientos' },
			donde: [
				{ marca: 'asignacion-lista-movimientos', texto: 'Toca el movimiento que quieres deshacer.' },
				{ marca: 'asignacion-movimientos', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['me equivoqué al asignar', 'cancelar una asignación', 'regresar cuentas', 'ver quién asignó'],
			pasos: [
				'Entra a “Movimientos” y toca el que quieres deshacer.',
				'Toca “Deshacer…”. Primero te dice cuántas cuentas regresan.',
				'Confirma.',
			],
			cuidado: 'Las que ya se visitaron o cambiaron otra vez se quedan como están. Solo puede deshacer quien hizo el movimiento o un Superadmin.',
			imagenes: [
				{ nombre: 'deshacer-lista', alt: 'La lista de movimientos, con el primero señalado.' },
				{ nombre: 'deshacer-confirmar', alt: 'El movimiento abierto, con el botón “Deshacer…”.' },
				{ nombre: 'deshacer-dialogo', alt: 'La confirmación: dice cuántas cuentas regresan y cuáles se quedan igual.' },
			],
		},
	],
}

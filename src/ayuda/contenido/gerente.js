// S21-d: ayuda del Tablero de Gerente (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- gerente (tomas en ayuda-datos/gerente.mjs).
import manifiesto from '../imagenes/gerente.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Cómo va el servicio, quién necesita apoyo y a dónde mandar a la gente.',
	paraQue: [
		'Ver pagos válidos, visitas y gente del periodo que elijas.',
		'Ver qué hay que resolver esta semana.',
		{ permiso: 'tablero_gerente.export', texto: 'Descargar las cuentas de un color o de una colonia para asignarlas.' },
	],
	recorrido: [
		{ marca: 'gerente-filtros', titulo: 'Elige qué ver', texto: 'El periodo y los días válidos. Todo el tablero se calcula con lo que elijas aquí.' },
		{ marca: 'gerente-cifras', titulo: 'Cómo va el periodo', texto: 'Pagos válidos, cuentas visitadas, visitas completas y gestores en campo.' },
		{ marca: 'gerente-que-hacer', titulo: 'Qué hay que resolver', texto: 'Lo de esta semana, lo más urgente primero. Cuando se puede, trae el botón que lleva a resolverlo.' },
		{ marca: 'gerente-gente', titulo: 'La gente', texto: 'Quién necesita atención o apoyo, y por qué.' },
		{ marca: 'gerente-semaforo', titulo: 'El semáforo', texto: 'Cada cuenta según su última visita. Toca un color para ver solo esas.' },
	],
	tareas: [
		{
			clave: 'semaforo',
			titulo: 'Leer el semáforo de cuentas',
			donde: [
				{ marca: 'gerente-semaforo', texto: 'Estos son los ocho colores.' },
				{ marca: 'gerente-territorio', texto: 'Está en “Territorio: semáforo de cuentas”.' },
			],
			preguntas: ['qué significan los colores', 'semáforo de cuentas', 'cuentas por vencer', 'qué es el color negro', 'cuentas vencidas'],
			pasos: [
				'Cada cuenta toma un color según su última visita y los días válidos elegidos.',
				'“Sin gestión”: nunca se ha visitado. “Vencidas”: ya pasaron los días y, si pagan, el pago no cuenta.',
				'Rojo, naranja, amarillo, verde y azul dicen cuánto le queda, de menos a más. Blanco: visitada ese día.',
				'Toca una tarjeta para ver solo ese color en el mapa y en la tabla.',
				'“Ver cuentas” abre la lista de ese color.',
				'Con “Fecha de referencia” ves cómo estaba otro día.',
			],
			imagenes: [{ nombre: 'gerente-semaforo', alt: 'La fecha de referencia y las tarjetas del semáforo. Están señalados un color, “Ver cuentas” y la fecha.' }],
		},
		{
			clave: 'foco-rojo',
			titulo: 'Saber qué hay que resolver en la plaza',
			donde: [{ marca: 'gerente-que-hacer', texto: 'Lo de esta plaza está aquí.' }],
			preguntas: ['qué hay que resolver', 'qué urge en mi plaza', 'alertas de la plaza', 'qué es un foco rojo', 'focos rojos'],
			pasos: [
				'Está en “Qué hay que resolver”, con lo más urgente arriba.',
				'Es lo que hoy cuesta dinero. También se ve en el Inicio y en Dirección, si tienes acceso.',
				'Puede ser: faltan pagos por cargar, bajaron los pagos válidos o llegaron pagos tarde.',
				'También: pagos válidos sin evidencia completa, colonias grandes casi sin visitar o pocos gestores con visitas.',
				'Al tocar uno llegas a la sección de este tablero que lo explica.',
			],
			imagenes: [{ nombre: 'gerente-que-hacer', alt: 'La lista “Qué hay que resolver”, con lo más urgente señalado.' }],
		},
		{
			clave: 'descargar-cuentas',
			titulo: 'Descargar cuentas para asignar',
			permiso: 'tablero_gerente.export',
			donde: [
				{ marca: 'gerente-semaforo', texto: 'En cada color, “Descargar” baja sus cuentas.' },
				{ marca: 'gerente-colonias', texto: 'O toca una colonia y usa “Descargar para asignar”.' },
			],
			preguntas: ['descargar cuentas', 'excel para asignar', 'bajar las cuentas de una colonia', 'lista de cuentas vencidas'],
			pasos: [
				'En el semáforo, toca “Descargar” en el color que quieres.',
				'Para una sola colonia, tócala en la tabla y usa “Descargar para asignar”.',
				'En el Excel, elige en cada cuenta el gestor y la tarea de la lista.',
				'Súbelo en Asignación (beta).',
				'Si son muchas, se prepara aparte y el tablero te avisa cuando esté.',
			],
			cuidado: 'El archivo trae datos de contribuyentes: compártelo solo con quien lo necesite.',
			imagenes: [
				{ nombre: 'gerente-descargar', alt: 'Las tarjetas del semáforo con “Descargar” señalado.' },
				{ nombre: 'gerente-descargar-colonia', alt: 'El detalle de una colonia con el botón “Descargar para asignar” señalado.' },
			],
		},
		{
			clave: 'colonia',
			titulo: 'Ver el detalle de una colonia',
			donde: [
				{ marca: 'gerente-colonias', texto: 'Toca el nombre de la colonia.' },
				{ marca: 'gerente-territorio', texto: 'Las colonias están abajo, en esta sección.' },
			],
			preguntas: ['detalle de una colonia', 'ver el mapa de una colonia', 'cuentas de una colonia', 'qué colonia está sin visitar'],
			pasos: [
				'La tabla junta los colores en “Sin visitar o vencidas” y “Vencen en 14 días”. Los ocho salen al abrir la colonia.',
				'En la tabla de colonias, toca su nombre. También puedes tocar su círculo en el mapa.',
				'Ves su mapa y sus cuentas, las más urgentes primero.',
				'Con los botones de color dejas solo las de un color.',
				'Para encontrarla en la tabla, usa “Buscar colonia” u “Ordenar por”.',
			],
			imagenes: [
				{ nombre: 'gerente-colonias-tabla', alt: 'La tabla de colonias. Están señalados el nombre de una colonia, “Buscar colonia” y “Ordenar por”.' },
				{ nombre: 'gerente-colonia', alt: 'El detalle de una colonia. Están señalados su mapa y los botones de color.' },
			],
		},
		{
			clave: 'dias-validos',
			titulo: 'Cambiar los días válidos (60, 90 o 120)',
			donde: [{ marca: 'gerente-dias', texto: 'Aquí eliges los días.' }],
			preguntas: ['días válidos', 'cambiar a 90 días', 'poner 120 días', 'con cuántos días se calcula', 'periodo de validez'],
			pasos: [
				'Son los días que cuenta una visita: si la cuenta paga dentro de ellos, el pago es válido.',
				'Toca 60, 90 o 120.',
				'Para otro número, toca “Otro”, escríbelo y toca “Usar”.',
				'Todo el tablero se vuelve a calcular. Se recuerda para ti en esta plaza.',
			],
			cuidado: 'Cambiarlos solo cambia lo que ves: no modifica pagos ni fichas.',
			imagenes: [{ nombre: 'gerente-dias', alt: 'Los filtros del tablero, con los días válidos y “Otro” señalados.' }],
		},
	],
}

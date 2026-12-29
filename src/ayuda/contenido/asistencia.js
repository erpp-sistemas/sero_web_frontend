// S21-g: ayuda de Asistencia (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda). Los nombres de las incidencias los manda
// Plataforma y van sin comillas. Imágenes: npm run ayuda:imagenes -- asistencia (tomas en ayuda-datos/asistencia.mjs).
import manifiesto from '../imagenes/asistencia.js'

const INCIDENCIAS = 'asistencia_incidencia.read'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Las entradas y salidas del equipo. Lo que no se checó sale como “Sin registro”: nada se rellena.',
	paraQue: [
		'Ver los días de cada persona tal como se registraron.',
		{ permiso: ['asistencia_incidencia.update', 'asistencia_correccion.create'], texto: 'Aclarar lo que falta: justificar o pedir una corrección.' },
		{ permiso: 'asistencia_beta.export', texto: 'Sacar el reporte para la autoridad.' },
	],
	recorrido: [
		{ marca: 'asistencia-vistas', titulo: 'Las vistas', texto: 'Las personas, lo que falta aclarar, lo que espera aprobación y el reporte.' },
		{ marca: 'asistencia-periodo', titulo: 'El periodo', texto: 'Esta quincena u otro periodo. Todo lo de abajo cambia con él.' },
		{ marca: 'asistencia-personas', titulo: 'Persona por persona', texto: 'Los días con checada de cada quien. Abre a una persona para ver sus entradas, salidas y lo que quedó sin registro.' },
	],
	tareas: [
		{
			clave: 'leer',
			titulo: 'Leer el registro de una persona',
			donde: [{ marca: 'asistencia-personas', texto: 'Abre a la persona desde su renglón.' }, { marca: 'asistencia-cifras', texto: 'Arriba está su resumen; abajo, sus días.' }, { marca: 'asistencia-dias', texto: 'Aquí están sus días.' }],
			preguntas: ['cómo veo la asistencia de una persona', 'a qué hora entró', 'ver las checadas', 'cuántas horas trabajó'],
			pasos: [
				'En “Personas”, toca “Ver sus días ›”.',
				'Cada día muestra la entrada, la salida y las horas que se registraron.',
				'Un día sin entrada o sin salida no suma horas.',
				'Toca un día para ver su detalle: registro original, visitas y correcciones.',
			],
			cuidado: 'Antes de la fecha desde la que es obligatorio checar no hay faltas: solo se muestra lo registrado.',
			imagenes: [{ nombre: 'asistencia-leer', alt: 'Los días de una persona. Están señalados un día completo, uno sin salida y dónde abrir un día.' }],
		},
		{
			clave: 'incidencias',
			permiso: INCIDENCIAS,
			titulo: 'Qué significa cada incidencia',
			donde: [{ marca: 'asistencia-vistas', texto: 'Están en “Incidencias”.' }],
			preguntas: ['qué es una incidencia', 'qué significa trabajó sin checar entrada', 'qué quiere decir no checó salida', 'por qué aparece como no trabajó'],
			pasos: [
				'Trabajó sin checar entrada: hay visitas o salida ese día, pero no su entrada.',
				'No checó salida: hay entrada y no salida. Ese día no suma horas.',
				'Checó y no hizo visitas: hay entrada, pero ninguna visita suya.',
				'No trabajó: le tocaba, y no hay checadas ni visitas.',
				'Si le pasó a casi todo el equipo, sale un solo aviso del día.',
			],
			cuidado: 'Sin fecha capturada para checar, no hay incidencias. Antes de esa fecha tampoco hay faltas.',
			imagenes: [{ nombre: 'asistencia-incidencias', alt: 'La lista de incidencias. Están señaladas una sin salida y otra de un día que no se trabajó.' }],
		},
		{
			clave: 'justificar',
			permiso: 'asistencia_incidencia.update',
			titulo: 'Justificar una incidencia',
			donde: [{ marca: 'asistencia-vistas', texto: 'Desde “Incidencias”.' }],
			preguntas: ['cómo justifico una falta', 'estaba de vacaciones', 'tenía permiso o incapacidad', 'falló la app al checar'],
			pasos: [
				'En “Incidencias”, toca “Justificar…” en el renglón.',
				'Elige por qué: vacaciones, permiso, incapacidad, falló la app u otra razón.',
				'Elige cómo lo reportó y escribe un comentario.',
				'Toca “Justificar”. No agrega horas y se puede deshacer.',
			],
		},
		{
			clave: 'corregir',
			permiso: 'asistencia_correccion.create',
			titulo: 'Registrar una corrección en nombre de alguien',
			donde: [{ marca: 'asistencia-vistas', texto: 'Desde la incidencia o el día.' }, { marca: 'asistencia-dias', texto: 'Abre el día que está mal.' }],
			preguntas: ['cómo corrijo una checada', 'se le olvidó checar la salida', 'poner la hora de entrada', 'corregir en nombre de un gestor'],
			pasos: [
				'En la incidencia, toca “Corregir…”; o abre el día y toca “Pedir corrección”.',
				'Contesta qué le pasó: qué faltó o cuál hora está mal.',
				'Escribe la hora correcta y cómo lo reportó.',
				'Toca “Pedir corrección”. Queda esperando aprobación.',
			],
			cuidado: 'La registras en su nombre y la aprueba otra persona. Lo que registró la app no se borra.',
			imagenes: [{ nombre: 'asistencia-corregir', alt: 'La ventana para registrar una corrección. Están señaladas qué pasó, la hora y cómo lo reportó.' }],
		},
		{
			clave: 'aprobar',
			permiso: 'asistencia_correccion.approve',
			titulo: 'Aprobar o rechazar una corrección',
			donde: [{ marca: 'asistencia-vistas', texto: 'Están en “Por aprobar”.' }],
			preguntas: ['cómo apruebo una corrección', 'quién aprueba las correcciones', 'rechazar una corrección'],
			pasos: [
				'Abre “Por aprobar”: primero salen las que te toca decidir.',
				'Compara lo registrado con lo que se pide.',
				'Toca “Aprobar” o “Rechazar”. Al rechazar, escribe por qué.',
				'Al aprobar, el día se ve corregido; el registro original no cambia.',
			],
			cuidado: 'Nadie aprueba sus propias correcciones.',
		},
		{
			clave: 'reporte',
			permiso: 'asistencia_beta.export',
			titulo: 'Sacar el reporte para la autoridad',
			donde: [{ marca: 'asistencia-vistas', texto: 'Está en “Reporte”.' }],
			preguntas: ['cómo saco el reporte de asistencia', 'reporte para la autoridad', 'descargar asistencia en excel o pdf'],
			pasos: [
				'Abre “Reporte”.',
				'Elige las personas, el periodo y el formato.',
				'Revisa lo que falta: CURP, puesto, datos de la empresa o días sin salida.',
				'Toca “Descargar reporte”. Cada archivo queda con folio y huella.',
			],
			cuidado: 'Lo que no se checó sale como Sin registro. Las correcciones sin aprobar salen como pendientes.',
			imagenes: [{ nombre: 'asistencia-reporte', alt: 'El reporte. Están señaladas las personas, lo que falta, el formato y el botón para descargar.' }],
		},
	],
}

// S21-f: ayuda de Pagos válidos (beta). Textos: los corrige y aprueba el usuario antes de publicar, siempre.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda). Los nombres de los focos los manda
// Plataforma y van sin comillas. Imágenes: npm run ayuda:imagenes -- pagos (tomas en ayuda-datos/pagos.mjs).
import manifiesto from '../imagenes/pagos.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Los pagos del municipio contra las visitas: cuáles son válidos y qué les falta para salir en ficha.',
	paraQue: [
		'Calcular un periodo con los días que elijas.',
		'Ver cuánto hay en cada estado y revisar las fotos de cada pago.',
		{ permiso: ['pagos_validos_beta.update', 'operacion_fotos.update'], texto: 'Completar lo que les falta antes de descargar el Excel para Fichas.' },
	],
	recorrido: [
		{ marca: 'pagos-calcular', titulo: 'Qué calcular', texto: 'Periodo de pagos, días válidos y procesos. Luego toca “Calcular”.' },
		{ marca: 'pagos-focos', titulo: 'Los estados', texto: 'Cada tarjeta dice cuántos pagos hay y cuánto suman. Tócala para ver su lista.' },
		{ marca: 'pagos-lista', titulo: 'Pago por pago', texto: 'Las fotos que irán a la ficha y lo que falta. Abre una para revisarla.' },
		{ marca: 'pagos-excel', permiso: 'pagos_validos_beta.export', titulo: 'El Excel para Fichas', texto: 'Se descarga de aquí. Antes avisa si quedan válidos incompletos.' },
	],
	tareas: [
		{
			clave: 'calcular',
			titulo: 'Calcular un periodo y cambiar los días',
			donde: [{ marca: 'pagos-calcular', texto: 'Aquí eliges qué calcular.' }],
			preguntas: ['cómo calculo los pagos válidos', 'cambiar los días válidos', 'calcular con 90 días', 'ver los pagos de otro mes'],
			pasos: [
				'Elige “Pagos desde” y “hasta”, dentro de un mismo mes.',
				'Elige cuántos días después de la visita cuenta un pago: 60, 90, 120 u “Otro”.',
				'Marca los procesos que cuentan.',
				'Toca “Calcular”. Si cambias algo, vuelve a tocarlo.',
			],
			cuidado: 'Cambiar los días no cambia ningún pago ni ninguna visita: solo cuáles cuentan como válidos.',
			imagenes: [{ nombre: 'pagos-calcular', alt: 'Qué calcular. Están señalados las fechas, los días válidos, los procesos y el botón para calcular.' }],
		},
		{
			clave: 'focos',
			titulo: 'Entender los estados de los pagos',
			donde: [{ marca: 'pagos-focos', texto: 'Las tarjetas con cuántos y cuánto.' }],
			preguntas: ['qué es gestión fuera de rango', 'qué significa válido incompleto', 'qué son los nunca gestionados', 'qué significan los focos', 'qué es gestión posterior', 'qué es un pago válido'],
			pasos: [
				'Válidos listos para ficha: hubo visita antes del pago y está completa.',
				'Válidos incompletos: hubo visita a tiempo, pero le falta una foto o la ubicación.',
				'Fuera de rango: la visita fue antes del pago, pero hace más días de los elegidos.',
				'Posterior al pago: solo hay visitas después. Nunca gestionados: no hay visitas.',
				'No existe en cartera: la cuenta del pago no está en el padrón.',
				'Toca una tarjeta para ver su lista.',
			],
			imagenes: [{ nombre: 'pagos-focos', alt: 'Las tarjetas de estados. Están señaladas las de válidos listos, incompletos y fuera de rango.' }],
		},
		{
			clave: 'ver-fotos',
			titulo: 'Ver las fotos de un pago',
			donde: [{ marca: 'pagos-lista', texto: 'Cada renglón abre su revisión.' }, { marca: 'pagos-revision', texto: 'Las fotos que usará la ficha.' }],
			preguntas: ['ver las fotos de un pago', 'revisar las fotos de una cuenta', 'qué foto sale en la ficha'],
			pasos: [
				'En la lista, toca “Revisar ›” o “Ver fotos ›”.',
				'Arriba están la fachada y la evidencia que usará la ficha.',
				'Toca “Ampliar” para ver una foto grande.',
				'Abajo están las otras fotos de ese día y la ubicación en el mapa.',
				'“Anterior” y “Siguiente” pasan a la cuenta de junto en la misma lista.',
			],
			imagenes: [{ nombre: 'pagos-revision', alt: 'La revisión de una cuenta. Están señaladas la fachada, la evidencia y las flechas para cambiar de cuenta.' }],
		},
		{
			clave: 'revisar',
			permiso: 'pagos_validos_beta.update',
			titulo: 'Marcar una foto como revisada o quitarla',
			donde: [{ marca: 'pagos-revision', texto: 'Los botones están debajo de cada foto.' }],
			preguntas: ['cómo marco una foto como revisada', 'la foto no sirve', 'quitar una foto de la ficha', 'revisar fotos con el teclado', 'quitar la marca de revisada'],
			pasos: [
				'Si la foto sirve, toca “Revisada, sirve (S)”. No cambia nada: solo queda revisada.',
				'Si no sirve, toca “No sirve (N)” y elige por qué.',
				'Al confirmar se quita de la visita.',
				'Con el teclado: S, sirve; N y un número del 1 al 4, no sirve. Las flechas cambian de foto.',
				'Si la marcaste por error, toca “Quitar la revisión”. Queda registrado quién la puso y quién la quitó.',
			],
			cuidado: 'La tecla S guarda al instante, sin preguntar. Quitar una foto se puede regresar desde los cambios de la visita.',
			imagenes: [{ nombre: 'pagos-revisar', alt: 'Una foto de la revisión. Están señalados el botón de revisada, sirve y el de no sirve.' }],
		},
		{
			clave: 'principal',
			permiso: 'operacion_fotos.update',
			titulo: 'Poner otra foto como principal',
			donde: [{ marca: 'pagos-revision', texto: 'Las otras fotos están debajo.' }],
			preguntas: ['cambiar la foto principal', 'usar otra foto en la ficha', 'hacer principal una foto'],
			pasos: [
				'Busca la foto en las otras fotos de ese día.',
				'Toca “Hacer principal”, o arrástrala al lugar de la principal.',
				'Si el botón dice “Usar como principal”, verás qué foto se quitará antes de confirmar.',
				'La ficha y los pagos válidos usan la principal.',
			],
			cuidado: '“Hacer principal” se aplica con un solo toque, sin preguntar. Se puede deshacer.',
		},
		{
			clave: 'fachada',
			permiso: 'pagos_validos_fachada.create',
			titulo: 'Usar la fachada de una visita pasada',
			donde: [{ marca: 'pagos-revision', texto: 'Las fachadas pasadas están debajo.' }],
			preguntas: ['usar una fachada anterior', 'le falta la fachada y ya la teníamos', 'reutilizar la foto de fachada'],
			pasos: [
				'Si falta la fachada, mira las de visitas pasadas de esa cuenta.',
				'Toca “Usar como fachada ›” en la que corresponda.',
				'Revisa la fecha y toca “Usar esta fachada”.',
				'Queda registrada como copiada y se puede deshacer.',
			],
			cuidado: 'Solo la fachada se reutiliza. La evidencia nunca, porque prueba lo que se hizo ese día.',
		},
		{
			clave: 'ficha',
			titulo: 'Qué le falta a un pago para salir en ficha',
			donde: [{ marca: 'pagos-lista', texto: 'La columna de estado dice qué le falta.' }],
			preguntas: ['qué falta para que salga en ficha', 'por qué no sale en la ficha', 'qué es una visita completa', 'por qué está incompleta'],
			pasos: [
				'Toca Válidos incompletos para ver solo los que les falta algo.',
				'Filtra por lo que falta: fachada, evidencia o ubicación.',
				'Si el predio se localizó, hacen falta fachada, evidencia y ubicación.',
				'Si no se localizó, bastan evidencia y ubicación.',
				'Abre la revisión para completarlos; al quedar completo dice que ya está listo.',
			],
			cuidado: 'En el Excel salen aunque estén incompletos, sin lo que les falta. Complétalos antes de descargar.',
		},
	],
}

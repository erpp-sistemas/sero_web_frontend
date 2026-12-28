// S21-d: ayuda del Tablero de Dirección (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- direccion (tomas en ayuda-datos/direccion.mjs).
// Lo de la comisión solo sale a quien tiene tablero_comision.read.
import manifiesto from '../imagenes/direccion.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Todas las plazas juntas: cómo van, qué urge y si conviene más gente.',
	paraQue: [
		'Ver las cifras de todas las plazas y compararlas.',
		'Ver lo que urge en cada plaza, lo más urgente primero.',
		'Saber si conviene contratar más gestores.',
	],
	recorrido: [
		{ marca: 'direccion-cifras', titulo: 'Las cifras principales', texto: 'La cartera es la de hoy; el adeudo, el del último corte.' },
		{ marca: 'direccion-comision', permiso: 'tablero_comision.read', titulo: 'Comisión estimada', texto: 'Sale del porcentaje capturado en cada plaza. Sin captura no hay cifra.' },
		{ marca: 'direccion-focos', titulo: 'Qué hay que resolver', texto: 'Lo que hoy cuesta dinero en cada plaza, lo más urgente primero.' },
		{ marca: 'direccion-plazas', titulo: 'Comparar plazas', texto: 'Cada plaza en su renglón. En “Ver detalle” sale su semáforo.', conPermiso: { permiso: 'tablero_gerente.read', texto: 'Toca el nombre de una plaza para abrir su Tablero de Gerente. En “Ver detalle” sale su semáforo.' } },
		{ marca: 'direccion-mas-gente', titulo: '¿Conviene más gente?', texto: 'La respuesta en una frase. La cuenta está en “¿Cómo se calcula?”.' },
	],
	tareas: [
		{
			clave: 'cifras',
			titulo: 'Leer las cifras principales',
			donde: [{ marca: 'direccion-cifras', texto: 'Son estas tarjetas.' }],
			preguntas: ['cifras principales', 'recaudación reportada', 'cartera con gestión válida', 'pagos válidos de todas las plazas', 'adeudo de la cartera'],
			pasos: [
				'“Pagos válidos”: lo pagado después de una visita, dentro de los días elegidos.',
				'La recaudación reportada es todo lo cobrado; debajo dice qué parte es válida.',
				'La cartera con gestión válida vigente son las cuentas cuyo pago, si pagan hoy, sería válido. “Ver por color ›” las separa.',
				'“Adeudo de la cartera” es el del mes que dice abajo. No descuenta pagos.',
				'Si el periodo aún no tiene pagos, se muestran los del último mes que sí, y lo dice.',
			],
			imagenes: [{ nombre: 'direccion-cifras', alt: 'Las cifras principales: pagos válidos, recaudación reportada, cartera vigente y adeudo.' }],
		},
		{
			clave: 'comision',
			titulo: 'Ver la comisión estimada',
			permiso: 'tablero_comision.read',
			donde: [{ marca: 'direccion-comision', texto: 'Es esta tarjeta.' }],
			preguntas: ['comisión', 'cuánto vamos a cobrar', 'capturar el porcentaje', 'iva de la comisión'],
			pasos: [
				'Es el porcentaje del contrato sobre los pagos válidos. Va sin IVA; el IVA se muestra aparte.',
				'“Ver por plaza ›” dice cuánto es de cada una y con qué porcentaje.',
				'A una plaza sin porcentaje capturado no se le calcula comisión.',
				'Para capturarlo, toca “Capturar ›”: abre la plaza en Plazas y servicios. Solo lo ve quien puede capturar.',
				'Ahí eliges desde qué mes vale, revisas qué va a cambiar y guardas.',
			],
			cuidado: 'El porcentaje vale desde el mes que elijas hasta el siguiente que se capture, y cambia la comisión de esos meses.',
			imagenes: [
				{ nombre: 'direccion-comision', alt: 'La tarjeta de la comisión estimada, con el IVA aparte y “Ver por plaza ›” señalado.' },
				{ nombre: 'direccion-capturar', alt: 'Una plaza sin porcentaje capturado, con “Capturar ›” señalado.' },
			],
		},
		{
			clave: 'mas-gente',
			titulo: 'Entender “¿Conviene más gente?”',
			donde: [{ marca: 'direccion-mas-gente', texto: 'La respuesta está aquí.' }],
			preguntas: ['conviene contratar gestores', 'cuántos gestores hacen falta', 'falta gente', 'más gestores'],
			pasos: [
				'Primero está la respuesta: cuántos gestores faltan, o que no falta gente. Debajo, lo mismo con las otras opciones de días.',
				'Para ver la cuenta, toca “¿Cómo se calcula?”.',
				'Calcula cuántas visitas al día hacen falta para que ninguna cuenta pase los días elegidos sin visita.',
				'Las divide entre las que hace un gestor al día: esos son los gestores que hacen falta.',
				'Los compara con los que salieron, en promedio, por día hábil.',
			],
			cuidado: 'Se calcula con lo del periodo: con pocos días de visitas, tómala con reserva.',
			imagenes: [{ nombre: 'direccion-mas-gente', alt: 'La respuesta de una plaza y la cuenta abierta en “¿Cómo se calcula?”, que está señalado.' }],
		},
		{
			clave: 'detalle-plaza',
			titulo: 'Comparar las plazas',
			donde: [{ marca: 'direccion-plazas', texto: 'Las plazas están aquí.' }],
			preguntas: ['comparar plazas', 'detalle de una plaza', 'semáforo de una plaza', 'qué tan al día está'],
			pasos: [
				'Cada plaza tiene sus pagos válidos, qué tan al día está y cuántos asuntos tiene por resolver.',
				'“Qué tan al día está” dice cuántas cuentas, si pagan hoy, tendrían un pago válido.',
				'Toca “Ver detalle” para ver sus gestores, su semáforo y cómo le fue contra el periodo anterior.',
			],
			imagenes: [{ nombre: 'direccion-detalle', alt: 'La comparación de plazas con el detalle de una abierto. Está señalado “Ocultar detalle”.' }],
		},
		{
			clave: 'ir-plaza',
			titulo: 'Ir al tablero de una plaza y volver',
			permiso: 'tablero_gerente.read',
			donde: [
				{ marca: 'direccion-plazas', texto: 'Toca el nombre de la plaza.' },
				{ marca: 'direccion-focos', texto: 'O toca uno de sus asuntos por resolver.' },
			],
			preguntas: ['ver el tablero de una plaza', 'abrir el tablero de gerente', 'volver a dirección', 'abrir una plaza'],
			pasos: [
				'Toca el nombre de la plaza, o uno de sus asuntos en “Qué hay que resolver” para ir directo a esa sección.',
				'Se abre su Tablero de Gerente con el mismo periodo y los mismos días.',
				'Para volver, toca ‹ Volver al Tablero de Dirección, arriba, o Atrás del navegador.',
			],
			cuidado: 'Solo se abren las plazas que tienes asignadas.',
			imagenes: [{ nombre: 'direccion-plaza', alt: 'La lista “Qué hay que resolver” de una plaza, con un asunto señalado.' }, { nombre: 'direccion-plaza-nombre', alt: 'La comparación de plazas, con el nombre de una plaza señalado.' }],
		},
	],
}

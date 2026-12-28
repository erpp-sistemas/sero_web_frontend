// S21-d: ayuda del Inicio (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- inicio (tomas en ayuda-datos/inicio.mjs).
import manifiesto from '../imagenes/inicio.js'

const CON_DIA = ['operacion.read', 'tablero_gerente.read', 'tablero_direccion.read', 'sistema_salud.read']

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Tu punto de partida: lo que espera de ti, cómo va el día y a dónde volver.',
	paraQue: [
		'Ver lo que tienes por resolver y qué detiene cada cosa.',
		'Ir directo a la pantalla donde se resuelve.',
		{ permiso: CON_DIA, texto: 'Ver en corto cómo va el día, según tus permisos.' },
	],
	recorrido: [
		{ marca: 'inicio-pendientes', titulo: 'Lo que espera de ti', texto: 'Lo que hay por resolver. Toca un renglón para ir a la pantalla donde se arregla.' },
		{ marca: 'inicio-resolver', titulo: 'Qué detiene cada uno', texto: '“Detiene campo”, “Detiene cobros” o “Datos”: así sabes qué atender primero.' },
		{ marca: 'inicio-dia', permiso: CON_DIA, titulo: 'Tu día', texto: 'Lo de hoy en corto. El detalle está en cada pantalla, con el enlace de abajo.' },
		{ marca: 'inicio-accesos', titulo: 'Vuelve a lo tuyo', texto: 'Las pantallas que abriste hace poco. Con Ctrl + K buscas una pantalla o una cuenta.' },
	],
	tareas: [
		{
			clave: 'pendientes',
			titulo: 'Entender “Lo que espera de ti”',
			donde: [{ marca: 'inicio-pendientes', texto: 'Está en esta tarjeta.' }],
			preguntas: ['qué tengo pendiente', 'qué me toca hacer', 'asuntos por resolver', 'cómo resolver un pendiente', 'qué me falta por resolver'],
			pasos: [
				'Cada renglón es un asunto por resolver: el número dice cuántos son y el texto, de qué.',
				'Van en orden de urgencia: primero lo que más detiene.',
				'Toca el renglón: se abre la pantalla donde se resuelve.',
				'Al volver se cuenta otra vez. Si ya quedó, te lo dice arriba de la lista.',
				'Si son muchos, el botón de abajo muestra el resto.',
			],
			cuidado: 'El total de arriba cuenta asuntos, no cuentas ni pagos.',
			imagenes: [{ nombre: 'inicio-pendientes', alt: 'La lista de pendientes. Están señalados el número de un renglón, su texto, que lo abre, y el botón para ver los demás.' }],
		},
		{
			clave: 'gravedad',
			titulo: 'Qué significan “Detiene campo”, “Detiene cobros” y “Datos”',
			donde: [{ marca: 'inicio-resolver', texto: 'Cada renglón lleva su etiqueta.' }],
			preguntas: ['qué es detiene cobros', 'qué es detiene campo', 'qué quiere decir datos', 'qué atiendo primero'],
			pasos: [
				'“Detiene campo”: la gente no tiene a dónde ir o su trabajo no se puede dar por bueno.',
				'“Detiene cobros”: mientras siga así, no se puede cobrar. Por ejemplo, faltan pagos o evidencia.',
				'“Datos”: hoy no detiene a nadie, pero conviene corregirlo.',
				'Atiende primero lo que detiene campo o cobros.',
			],
			imagenes: [{ nombre: 'inicio-gravedad', alt: 'Tres renglones con sus etiquetas señaladas: “Detiene campo”, “Detiene cobros” y “Datos”.' }],
		},
		{
			clave: 'planear',
			titulo: 'Qué son los temas para planear',
			donde: [{ marca: 'inicio-planear', texto: 'Se abren con este botón.' }],
			preguntas: ['qué es para planear', 'ver los temas para planear', 'trabajo grande que no es pendiente'],
			pasos: [
				'Debajo de los pendientes, toca el botón que dice cuántos temas hay para planear.',
				'Es trabajo grande que se avanza por partes, como las cuentas vencidas.',
				'No cuenta como pendiente. Si lo dejas abierto, se recuerda en este navegador.',
			],
			imagenes: [{ nombre: 'inicio-planear', alt: 'Los temas para planear abiertos, con el botón que los muestra y uno de los temas señalados.' }],
		},
		{
			clave: 'tu-dia',
			titulo: 'Cambiar lo que muestra “Tu día”',
			permiso: CON_DIA,
			donde: [
				{ marca: 'inicio-bloques', texto: 'Con estos botones cambias de bloque.' },
				{ marca: 'inicio-dia', texto: 'Es esta tarjeta.' },
			],
			preguntas: ['cambiar tu día', 'ver mi gente hoy', 'ver el resumen de hoy', 'qué hay que resolver en el inicio', 'focos rojos en el inicio'],
			pasos: [
				'“Tu día” resume lo de hoy. Solo trae los bloques que alcanzan tus permisos.',
				'Si tienes más de uno, cámbialo con los botones de arriba, como “Dirección” o “Gerente”.',
				'Abajo, un enlace abre la pantalla completa, como “Ver Tablero de Gerente”.',
			],
			imagenes: [{ nombre: 'inicio-dia', alt: 'La tarjeta “Tu día”. Están señalados los botones de bloque y el enlace a la pantalla completa.' }],
		},
	],
}

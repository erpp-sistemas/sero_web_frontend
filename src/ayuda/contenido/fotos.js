// S21-f: ayuda de Operación › Fotos de las visitas (sus formas de subir). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- fotos (tomas en ayuda-datos/fotos.mjs).
import manifiesto from '../imagenes/fotos.js'

const SUBIR = 'operacion_fotos.create'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Subir y corregir las fotos de las visitas. Cada foto cuenta al subirla, también en los pagos válidos.',
	paraQue: [
		{ permiso: 'operacion_fotos.create', texto: 'Completar visitas a las que les falta fachada o evidencia.' },
		'Ver las visitas y fotos de una cuenta.',
		{ permiso: SUBIR, texto: 'Subir muchas fotos de una vez y deshacer la carga si algo salió mal.' },
	],
	recorrido: [
		{ marca: 'fotos-instrucciones', titulo: 'Cómo te las deben mandar', texto: 'Trae el mensaje listo para copiar al grupo de los gestores.' },
		{ marca: 'fotos-formas', titulo: 'Formas de trabajar', texto: 'Aquí buscas una cuenta y ves sus visitas y fotos.', conPermiso: { permiso: SUBIR, texto: 'Por nombre de archivo, captura rápida con teclado, una por una, y “Mis cargas” para deshacer.' } },
		{ marca: 'fotos-fecha', permiso: SUBIR, titulo: 'La fecha de las visitas', texto: 'Si la eliges, los nombres de archivo pueden llevar solo la cuenta y F o E.' },
		{ marca: 'fotos-elegir', permiso: SUBIR, titulo: 'Elige las fotos', texto: 'Arrastra fotos, una carpeta o un ZIP. Nada se sube hasta que lo confirmes.' },
	],
	tareas: [
		{
			clave: 'nombre',
			permiso: SUBIR,
			en: { pestana: 'archivos' },
			titulo: 'Subir fotos por nombre de archivo',
			donde: [{ marca: 'fotos-elegir', texto: 'Arrastra aquí o elige los archivos.' }],
			preguntas: ['cómo subo muchas fotos', 'subir fotos por nombre', 'subir un zip de fotos', 'subir las fotos del grupo de whatsapp', 'cómo deben llamarse las fotos'],
			pasos: [
				'Nombra cada foto con la cuenta, F o E y el día y mes, como en el ejemplo de la tarjeta.',
				'Arrastra las fotos, una carpeta o un ZIP, o toca “Elegir fotos o ZIP”.',
				'Revisa el resumen: “Listas”, “Por revisar” y “No se pueden subir”.',
				'En las que están por revisar, toca “Corregir ›” y completa el dato.',
				'Sube las listas con el botón de subir: se aplican al momento.',
			],
			cuidado: 'La fecha es la de la visita, no la del día en que te mandaron la foto.',
			imagenes: [{ nombre: 'fotos-nombre', alt: 'Las fotos elegidas con su resumen. Están señalados el resumen, el estado de una foto y el botón para subir.' }],
		},
		{
			clave: 'captura',
			permiso: SUBIR,
			en: { pestana: 'captura' },
			titulo: 'Subir fotos con captura rápida',
			donde: [{ marca: 'fotos-captura', texto: 'Elige aquí las fotos sin nombre.' }],
			preguntas: ['cómo subo fotos sin nombre', 'captura rápida', 'capturar fotos con el teclado', 'atajos para subir fotos'],
			pasos: [
				'Elige las fotos: verás cada una en grande.',
				'Escribe la cuenta y elígela de la lista.',
				'Presiona F (fachada) o E (evidencia) y luego Enter.',
				'Esc salta la foto, la flecha izquierda regresa, R la gira y Ctrl+Z quita la última.',
				'Al terminar, toca el botón de subir o presiona Ctrl+Enter.',
			],
			cuidado: 'Enter guarda la foto en tu lista al momento. Nada se sube hasta el botón de subir o Ctrl+Enter.',
			imagenes: [{ nombre: 'fotos-captura', alt: 'La captura rápida con una foto. Están señalados la cuenta, el tipo de foto y el botón para guardar y seguir.' }],
		},
		{
			clave: 'una',
			permiso: SUBIR,
			en: { pestana: 'una' },
			titulo: 'Agregar fotos a una cuenta, una por una',
			donde: [{ marca: 'fotos-buscar', texto: 'Empieza buscando la cuenta.' }],
			preguntas: ['subir una foto a una cuenta', 'cómo agrego la fachada de una cuenta', 'ver las fotos de una cuenta', 'buscar una cuenta para subirle una foto'],
			pasos: [
				'Escribe al menos 4 caracteres de la cuenta y toca “Buscar”.',
				'En la visita, toca “Agregar” en la foto que quieras sumar.',
				'Puedes buscar otra cuenta y agregar más antes de subir.',
				'Toca el botón de subir: se aplican al momento.',
			],
			cuidado: '“Hacer principal”, en los tres puntos de una foto, se aplica con un solo toque. Se puede deshacer.',
			imagenes: [{ nombre: 'fotos-una', alt: 'Las visitas de una cuenta. Están señalados el buscador, una visita y el botón para agregar una foto.' }],
		},
		{
			clave: 'deshacer',
			permiso: SUBIR,
			en: { pestana: 'cargas' },
			titulo: 'Deshacer una carga',
			donde: [{ marca: 'fotos-cargas', texto: 'Aquí están tus últimas cargas.' }],
			preguntas: ['cómo deshago una carga de fotos', 'subí las fotos equivocadas', 'quitar lo que subí'],
			pasos: [
				'Abre “Mis cargas”: están tus últimas 10 de este servicio.',
				'Toca “Deshacer carga” en la que quieres regresar.',
				'Antes de confirmar ves cuáles se deshacen y cuáles no, y por qué.',
				'Confirma. Todo queda en el historial.',
			],
			imagenes: [{ nombre: 'fotos-cargas', alt: 'La lista de tus cargas, con el botón para deshacer una señalado.' }],
		},
	],
}

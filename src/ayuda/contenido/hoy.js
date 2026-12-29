// S21-f: ayuda de Operación › Hoy en campo y del día de un gestor. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- hoy (tomas en ayuda-datos/hoy.mjs).
import manifiesto from '../imagenes/hoy.js'

const CORREGIR = ['operacion_fotos.create', 'operacion_ubicacion.create']

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Cómo va el día en campo: quién necesita apoyo ahora y qué quedó pendiente.',
	paraQue: [
		'Ver qué hay que atender y a quién afecta.',
		'Seguir a cada gestor: última visita, visitas de hoy y lo que le falta.',
		'Abrir el día de un gestor: su ruta, sus visitas y sus fotos.',
	],
	recorrido: [
		{ marca: 'hoy-atender', titulo: 'Lo que hay que atender', texto: 'Los avisos del día. Cada uno abre quiénes son o la pantalla donde se arregla.' },
		{ marca: 'hoy-cifras', titulo: 'Cómo va el día', texto: 'Gestores que ya hicieron visitas, visitas contra lo normal a esta hora y visitas incompletas.' },
		{ marca: 'hoy-gestores', titulo: 'Quién necesita apoyo', texto: 'Primero sale quien necesita atención. Toca un nombre para ver su día.' },
		{ marca: 'hoy-mapa', titulo: 'Dónde andan', texto: 'Cada punto del mapa es la última visita de un gestor.' },
	],
	tareas: [
		{
			clave: 'apoyo',
			titulo: 'Ver quién necesita apoyo ahora',
			donde: [{ marca: 'hoy-gestores', texto: 'Quien necesita atención sale primero.' }],
			preguntas: ['quién necesita apoyo ahora', 'quién va mal hoy', 'quién no ha hecho visitas', 'cómo va el equipo hoy', 'quién no subió sus fotos'],
			pasos: [
				'Empieza en “¿Qué hay que atender?”: cada aviso dice cuántos gestores o visitas son.',
				'“Ver quiénes ›” abre la lista de personas del aviso.',
				'En la tabla, mira la columna “Qué pasa ahora”.',
				'La columna “Qué le falta” dice lo pendiente, como subir fotos.',
				'Toca el nombre para abrir su día.',
			],
			cuidado: 'Una visita de hoy sin fotos todavía no cuenta como incompleta: puede que el gestor aún no las suba.',
			imagenes: [{ nombre: 'hoy-apoyo', alt: 'La tabla de gestores. Están señalados un nombre, la columna de lo que pasa ahora y la de lo que le falta.' }],
		},
		{
			clave: 'dia',
			titulo: 'Revisar el día de un gestor',
			donde: [{ marca: 'hoy-gestores', texto: 'Toca el nombre del gestor.' }, { marca: 'gestor-linea', texto: 'Aquí están sus visitas en orden.' }],
			preguntas: ['cómo veo el día de un gestor', 'dónde anduvo un gestor', 'ver la ruta de un gestor', 'ver las visitas de una persona hoy'],
			pasos: [
				'En “¿Quién necesita apoyo?” toca el nombre del gestor.',
				'Arriba ves sus visitas, cuánto duró su recorrido y las cuentas que le quedan sin visitar.',
				'“Visitas para revisar” junta las muy rápidas, las lejanas y las que siguieron a una espera larga.',
				'En la línea de tiempo, cada visita trae sus fotos y lo que le falta.',
				'El mapa une sus visitas en orden. La distancia es en línea recta, no por calle.',
			],
			cuidado: 'Una visita lejana o muy rápida no quiere decir que esté mal: revísala antes de decidir.',
			imagenes: [{ nombre: 'hoy-dia', alt: 'La línea de tiempo del día de un gestor. Está señalado lo que le falta a una visita.' }],
		},
		{
			clave: 'corregir',
			permiso: CORREGIR,
			titulo: 'Agregar una foto o corregir una ubicación desde su día',
			donde: [{ marca: 'gestor-linea', texto: 'Cada visita tiene sus botones.' }],
			preguntas: ['cómo agrego una foto a una visita', 'corregir la ubicación de una visita', 'cambiar la foto principal', 'quitar una foto de una visita'],
			pasos: [
				'En la línea de tiempo, busca la visita.',
				'Si le falta una foto, toca “Agregar la foto que falta”.',
				'Para mover el punto, toca “Corregir ubicación de la visita”, márcalo y elige el motivo.',
				'Para cambiar una foto, toca los tres puntos de la foto.',
				'Guarda: el cambio se aplica al momento.',
			],
			cuidado: '“Hacer principal” se aplica con un solo toque, sin preguntar. Todo cambio queda registrado y se puede deshacer.',
			imagenes: [{ nombre: 'hoy-corregir', alt: 'Una visita de la línea de tiempo. Están señalados el botón de la foto que falta y el de corregir la ubicación.' }],
		},
		{
			clave: 'deshacer',
			permiso: CORREGIR,
			titulo: 'Deshacer un cambio de foto o de ubicación',
			donde: [{ marca: 'gestor-linea', texto: 'El historial está dentro de cada visita.' }],
			preguntas: ['cómo deshago una corrección', 'deshacer una foto que agregué', 'me equivoqué al corregir', 'regresar la ubicación anterior'],
			pasos: [
				'Abre el día del gestor y busca la visita.',
				'Abre su historial de cambios.',
				'Toca “Deshacer” en el cambio que quieres quitar.',
				'Antes de confirmar ves qué va a pasar. Confirma con “Deshacer”.',
				'El cambio original se queda en el historial.',
			],
		},
	],
}

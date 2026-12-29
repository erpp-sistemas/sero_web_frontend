// S21-f: ayuda de Operación › Gestiones por completar. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- completar (tomas en ayuda-datos/completar.mjs).
import manifiesto from '../imagenes/completar.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Las visitas a las que les falta foto o ubicación, y cómo arreglarlas.',
	paraQue: [
		'Ver qué le falta a cada visita de un día.',
		{ permiso: ['operacion_fotos.create', 'operacion_ubicacion.create'], texto: 'Agregar la foto o poner la ubicación ahí mismo.' },
		{ permiso: ['operacion_fotos.create', 'operacion_ubicacion.create'], texto: 'No capturar a mano lo que aún puede llegar del teléfono.' },
	],
	recorrido: [
		{ marca: 'completar-dia', titulo: 'El día y el gestor', texto: 'Empieza en el último día con pendientes. Cambia de día o quédate con un gestor.' },
		{ marca: 'completar-falta', titulo: 'Qué falta', texto: 'Cuántas visitas necesitan fachada, evidencia o ubicación. Toca una para ver solo esas.' },
		{ marca: 'completar-lista', titulo: 'Visita por visita', texto: 'Cada renglón dice qué le falta.', conPermiso: { permiso: ['operacion_fotos.create', 'operacion_ubicacion.create', 'asignacion_beta.create'], texto: 'Cada renglón dice qué le falta y trae su botón para arreglarlo.' } },
		{ marca: 'completar-llegando', titulo: 'Lo que aún puede llegar', texto: 'Son fotos que el gestor todavía no sube. No las captures a mano.' },
	],
	tareas: [
		{
			clave: 'foto',
			permiso: 'operacion_fotos.create',
			titulo: 'Agregar la foto que falta',
			donde: [{ marca: 'completar-lista', texto: 'El botón está en el renglón de la visita.' }],
			preguntas: ['cómo completo una visita', 'le falta la foto de fachada', 'subir la evidencia que falta', 'arreglar una visita incompleta'],
			pasos: [
				'Elige el día y, si quieres, el gestor.',
				'En el renglón donde falta la foto, toca “Agregar foto”.',
				'Elige fachada o evidencia y el archivo: JPEG, PNG o WEBP de hasta 8 MB.',
				'Elige el motivo y toca “Guardar cambio”.',
				'Si ya no le falta nada, la visita queda marcada como lista.',
			],
			cuidado: 'Si el gestor todavía no sube sus fotos, espera: no las captures a mano.',
			imagenes: [{ nombre: 'completar-foto', alt: 'Las visitas por completar de un día. Están señalados el día y el botón para agregar la foto.' }],
		},
		{
			clave: 'ubicacion',
			permiso: 'operacion_ubicacion.create',
			titulo: 'Poner la ubicación de una visita',
			donde: [{ marca: 'completar-lista', texto: 'El botón está en el renglón de la visita.' }],
			preguntas: ['la visita no tiene ubicación', 'cómo pongo la ubicación', 'completar una visita sin ubicación', 'falta el punto en el mapa'],
			pasos: [
				'En el renglón donde falta la ubicación, toca “Poner ubicación”.',
				'Márcala en el mapa o usa el domicilio de la cuenta.',
				'Elige el motivo y escribe qué revisaste.',
				'Toca “Guardar ubicación”.',
			],
		},
		{
			clave: 'deshacer',
			permiso: ['operacion_fotos.create', 'operacion_ubicacion.create'],
			titulo: 'Deshacer lo que acabas de arreglar',
			donde: [{ marca: 'completar-lista', texto: 'Queda junto al renglón que arreglaste.' }],
			preguntas: ['me equivoqué al agregar una foto', 'deshacer lo que acabo de hacer', 'quitar la ubicación que puse'],
			pasos: [
				'Junto al renglón que arreglaste queda “Deshacer”.',
				'Tócalo, revisa lo que va a pasar y confirma.',
				'La visita vuelve a la lista y todo queda en su historial.',
			],
		},
		{
			clave: 'volver',
			permiso: 'asignacion_beta.create',
			titulo: 'Mandar a visitar otra vez',
			donde: [{ marca: 'completar-lista', texto: 'El enlace está en el renglón de la visita.' }],
			preguntas: ['volver a visitar una cuenta', 'reasignar una visita incompleta', 'no se puede arreglar desde aquí'],
			pasos: [
				'En el renglón de la visita, toca “Volver a visitar ›”.',
				'Se abre Asignación con esa cuenta.',
				'Elige al gestor, revisa el resumen de cambios y confirma.',
			],
		},
	],
}

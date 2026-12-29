// S21-g: ayuda de Configuración › Plazas y servicios. Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// La comisión y la fecha de checada solo las captura un Superadmin: es lo que exige el servidor al guardar cada tarjeta.
// No es el permiso de ver la comisión (tablero_comision.read).
// Las imágenes de cada tarea se generan con npm run ayuda:imagenes -- plazas (tomas en ayuda-datos/plazas.mjs).
import manifiesto from '../imagenes/plazas.js'

const SUPER = 'rol.superadmin'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Las plazas, sus servicios y procesos, y las tareas de cada proceso.',
	paraQue: [
		'Ver dónde se usa cada servicio y proceso.',
		{ permiso: ['plazas.update', 'plazas.deactivate', 'servicios.update', 'procesos.update'], texto: 'Cambiar sus datos o desactivar lo que ya no se usa. Nada se borra.' },
		{ permiso: SUPER, texto: 'Capturar la comisión y desde cuándo es obligatorio checar.' },
	],
	recorrido: [
		{ marca: 'plazas-catalogo', titulo: 'El catálogo', texto: 'Plazas, servicios y procesos. Toca uno para ver su detalle.' },
		{ marca: 'plazas-detalle', titulo: 'El detalle', texto: 'Sus datos, dónde se usa y lo que puedes cambiar.' },
		{ marca: 'plazas-agregar', titulo: 'Agregar', texto: 'Desde aquí se crean plazas, servicios o procesos.' },
	],
	tareas: [
		{
			clave: 'comision',
			permiso: SUPER,
			titulo: 'Capturar el porcentaje de comisión',
			donde: [{ marca: 'plazas-catalogo', texto: 'Abre la plaza.' }, { marca: 'plazas-comision', texto: 'Está en esta tarjeta.' }],
			preguntas: ['cómo capturo la comisión', 'cambiar el porcentaje del contrato', 'cuánto cobramos por pago válido'],
			pasos: [
				'Abre la plaza en el catálogo.',
				'En “Porcentaje de comisión”, toca “Capturar” o “Cambiar” en el servicio.',
				'Escribe el porcentaje sin IVA y desde qué mes aplica.',
				'Revisa qué va a cambiar y toca “Guardar”.',
			],
			cuidado: 'Cada mes usa el porcentaje que tenía vigente: cambiarlo no mueve los meses anteriores.',
			imagenes: [{ nombre: 'plazas-comision', alt: 'La tarjeta de comisión. Están señalados el porcentaje vigente y el botón para cambiarlo.' }],
		},
		{
			clave: 'checada',
			permiso: SUPER,
			titulo: 'Capturar desde cuándo es obligatorio checar',
			donde: [{ marca: 'plazas-catalogo', texto: 'Abre una plaza.' }, { marca: 'plazas-checada', texto: 'Está en esta tarjeta.' }],
			preguntas: ['fecha de checada obligatoria', 'desde cuándo marcar faltas', 'por qué no salen faltas', 'activar la asistencia obligatoria'],
			pasos: [
				'Abre una plaza.',
				'En “¿Desde cuándo es obligatorio checar?”, toca “Capturar”.',
				'Elige la fecha y qué días se trabajan.',
				'Revisa qué va a cambiar y toca “Guardar”.',
			],
			cuidado: 'Antes de esa fecha no hay faltas. Desde ese día, lo que falte se marca en Operación, los tableros y Asistencia.',
			imagenes: [{ nombre: 'plazas-checada', alt: 'La tarjeta de checada obligatoria. Están señaladas la fecha vigente y el botón para capturar.' }],
		},
		{
			clave: 'agregar',
			permiso: 'plazas.update',
			titulo: 'Agregar un servicio y proceso a una plaza',
			donde: [{ marca: 'plazas-catalogo', texto: 'Abre la plaza.' }, { marca: 'plazas-detalle', texto: 'El botón está en su detalle.' }],
			preguntas: ['agregar un proceso a una plaza', 'dar de alta un servicio en una plaza', 'nueva carta en la plaza'],
			pasos: [
				'Abre la plaza.',
				'Toca “Agregar servicio y proceso”.',
				'Elige el servicio y el proceso, y toca “Agregar”.',
			],
			cuidado: 'Por ahora solo se agregan: quitar uno de una plaza llegará después.',
		},
	],
}

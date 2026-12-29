// S18: ayuda de Fichas (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes se generan con npm run ayuda:imagenes -- fichas (tomas en ayuda-datos/fichas.mjs).
import manifiesto from '../imagenes/fichas.js'

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Aquí se hacen las fichas técnicas de los pagos válidos de un mes, sin pasar por Excel.',
	paraQue: [
		'Ver cuántas fichas están listas y a cuáles les falta algo.',
		'Hacer una prueba y compararla, ficha por ficha, con lo que ya se entregó.',
		{ permiso: 'fichas_beta.create', texto: 'Generar las fichas con folio y descargarlas para entregarlas.' },
	],
	recorrido: [
		{ marca: 'fichas-mes', titulo: 'Qué mes', texto: 'El mes de los pagos, los días válidos después de la visita y los procesos. Son los mismos de Pagos válidos.' },
		{ marca: 'fichas-cifras', titulo: 'Qué hay', texto: 'Cuántas fichas están listas, a cuántas les falta algo y cuántas ya se entregaron.' },
		{ marca: 'fichas-porcentaje', titulo: 'El porcentaje', texto: 'Se propone el último que se usó, pero siempre lo confirmas tú. Al ponerlo ves cuánto suman honorarios e IVA.' },
		{ marca: 'fichas-hacer', titulo: 'Probar o generar', texto: 'La prueba no guarda nada ni gasta folios. Generar de verdad sí: antes ves el resumen.' },
		{ marca: 'fichas-vista-entregas', titulo: 'Lo entregado', texto: 'Aquí queda cada entrega, con sus folios, sus fichas y quién la hizo.' },
	],
	tareas: [
		{
			clave: 'probar',
			titulo: 'Hacer una prueba y compararla',
			donde: [
				{ marca: 'fichas-resultado', texto: 'Aquí está el resultado de la prueba.' },
				{ marca: 'fichas-hacer', texto: 'La prueba se hace aquí, en “Probar”.' },
				{ marca: 'fichas-vista-mes', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['probar las fichas', 'comparar fichas con lo entregado', 'hacer fichas sin folio', 'fichas de prueba', 'revisar fichas de un mes pasado'],
			pasos: [
				'En “Mes”, elige el mes de los pagos y los días válidos.',
				'Escribe el porcentaje de honorarios, o toca “Usar” para tomar la propuesta.',
				'Si quieres ver las fichas, marca la casilla para hacer también los PDF. Salen con la marca PRUEBA.',
				'Toca “Probar y comparar”.',
				'Mira cuántas salen iguales. En “Por qué cambian” está el motivo de las demás.',
				'Toca una cuenta para ver qué se entregó, qué saldría ahora y por qué.',
			],
			cuidado: 'Una prueba no guarda nada ni gasta folios. Solo la ves tú y se borra a las 24 horas.',
			imagenes: [
				{ nombre: 'fichas-comparacion', alt: 'El resultado de una prueba. Están señalados los totales, los motivos de las diferencias y el Excel.' },
				{ nombre: 'fichas-diferencia', alt: 'Una cuenta abierta, con lo que se entregó, lo que saldría ahora y el motivo.' },
			],
		},
		{
			clave: 'generar',
			permiso: 'fichas_beta.create',
			titulo: 'Generar las fichas de un mes',
			donde: [
				{ marca: 'fichas-generar', texto: 'Se generan aquí. Si está apagado, dice por qué.' },
				{ marca: 'fichas-vista-mes', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['generar fichas', 'hacer las fichas del mes', 'cómo saco las fichas', 'poner el folio a las fichas', 'porcentaje de honorarios'],
			pasos: [
				'Elige el mes. Si a alguna ficha le falta algo, complétala antes en Pagos válidos.',
				'Pon el porcentaje de honorarios y revisa cuánto suma con el IVA.',
				'Toca “Generar fichas…”.',
				'Si quedan incompletas, elige si se quedan fuera o salen así.',
				'Revisa el resumen: fichas, folios, monto, honorarios e IVA. Luego confirma.',
				'Espera a que terminen los PDF. Puedes salir: siguen solos.',
			],
			cuidado: 'Los folios usados no se repiten, aunque canceles la entrega. Un mes hecho en Fichas actual no se puede volver a generar aquí.',
			imagenes: [
				{ nombre: 'fichas-mes', alt: 'El porcentaje con cuánto suman honorarios e IVA, y los botones para probar y para generar.' },
				{ nombre: 'fichas-resumen', alt: 'El resumen antes de generar. Está señalado qué hacer con las incompletas, los folios y el total.' },
			],
		},
		{
			clave: 'descargar',
			permiso: 'fichas_beta.export',
			titulo: 'Descargar las fichas de una entrega',
			donde: [
				{ marca: 'fichas-descargar', texto: 'Los botones para descargar están aquí.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['descargar fichas', 'bajar las fichas en pdf', 'zip de fichas', 'relación de fichas en excel', 'fichas que ya entregué'],
			pasos: [
				'En “Entregas”, toca el mes.',
				'Toca “Descargar fichas (ZIP)”. Si son muchas, sale un botón por cada parte.',
				'“Descargar la relación (Excel)” trae la lista con folios y montos.',
				'Para una sola ficha, toca la cuenta y luego “Ver la ficha”.',
			],
			cuidado: 'Lo que se hizo en Fichas actual no sale aquí: sigue en Fichas técnicas, en Registro.',
			imagenes: [{ nombre: 'fichas-entrega', alt: 'Una entrega con sus folios y montos. Están señalados el ZIP, el Excel y la lista de cuentas.' }],
		},
		{
			clave: 'regenerar',
			permiso: 'fichas_beta.update',
			titulo: 'Volver a hacer una ficha con el mismo folio',
			donde: [
				{ marca: 'fichas-descargar', texto: 'Con “Buscar cambios” sabes cuáles hay que volver a hacer.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['corregir una ficha', 'regenerar una ficha', 'la foto de la ficha está mal', 'cambiar una ficha ya entregada', 'conservar el folio'],
			pasos: [
				'Corrige primero el dato: la foto, la ubicación o la posición del predio.',
				'Abre la entrega y toca “Buscar cambios”: dice cuáles ya no son iguales.',
				'Toca la cuenta para ver qué cambió.',
				'Toca “Volver a hacerla…”, escribe el motivo y confirma.',
				'La versión anterior se queda guardada en “Versiones”.',
			],
			cuidado: 'Conserva su folio, sus pagos y el porcentaje. Si ya se envió, avisa que hay una nueva.',
			imagenes: [{ nombre: 'fichas-versiones', alt: 'Una ficha abierta con lo que cambió, el botón para volver a hacerla y sus versiones.' }],
		},
		{
			clave: 'cancelar',
			permiso: 'fichas_beta.deactivate',
			titulo: 'Cancelar una entrega',
			donde: [
				{ marca: 'fichas-descargar', texto: 'Está al final de estos botones.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['cancelar fichas', 'borrar una entrega de fichas', 'me equivoqué de porcentaje', 'volver a generar el mes'],
			pasos: [
				'Abre la entrega en “Entregas”.',
				'Toca “Cancelar la entrega…” y escribe el motivo.',
				'Sus pagos quedan libres: en “Mes” se pueden volver a generar.',
			],
			cuidado: 'No se puede deshacer. Las fichas nuevas llevan folios nuevos: los cancelados no se repiten.',
		},
	],
}

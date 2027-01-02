// S18: ayuda de Fichas (beta). Textos: los corrige y aprueba el usuario antes de publicar.
// Lo que va entre “ ” debe existir igual en la pantalla (lo revisa npm run check:ayuda).
// Las imágenes se generan con npm run ayuda:imagenes -- fichas (tomas en ayuda-datos/fichas.mjs).
import manifiesto from '../imagenes/fichas.js'

// Completar abre la revisión de Pagos válidos (hay que poder verla) y exige poder guardar algo ahí: subir una foto, usar como fachada una de otra
// visita, corregir la ubicación o corregir la posición. Son los permisos que piden esas acciones en el servidor.
const VER_REVISION = 'pagos_validos_beta.read'
const COMPLETA = ['operacion_fotos.create', 'pagos_validos_fachada.create', 'operacion_ubicacion.create', 'predio_posicion.update']

export default {
	fotos: manifiesto.imagenes,
	queEs: 'Aquí se hacen las fichas técnicas de los pagos válidos de un mes, sin pasar por Excel.',
	paraQue: [
		'Hacer una prueba y compararla, ficha por ficha, con lo que ya se entregó.',
		{ permiso: COMPLETA, ademas: [VER_REVISION], texto: 'Completar lo que les falta a las fichas sin salir de aquí.' },
		{ permiso: 'fichas_beta.create', ademas: ['fichas_beta.export'], texto: 'Generar la entrega oficial del mes, con folios, y descargarla.' },
	],
	recorrido: [
		{ marca: 'fichas-mes', titulo: 'Qué mes', texto: 'El mes de los pagos, los días válidos después de la visita y los procesos. Es el mismo cálculo de Pagos válidos.' },
		{ marca: 'fichas-cifras', titulo: 'Qué hay', texto: 'Cuántas fichas están listas, a cuántas les falta algo y cuántas ya se entregaron.', conPermiso: { permiso: COMPLETA, ademas: [VER_REVISION], texto: 'Cuántas fichas están listas, a cuántas les falta algo y cuántas ya se entregaron. Lo que falta se completa aquí mismo.' } },
		{ marca: 'fichas-porcentaje', titulo: 'El porcentaje', texto: 'Se propone el último que se usó, pero siempre lo confirmas tú. Al ponerlo ves cuánto suman honorarios e IVA.' },
		{ marca: 'fichas-hacer', titulo: 'Probar o generar', texto: 'La prueba no guarda nada ni gasta folios. Generar de verdad sí, y la entrega queda cerrada.' },
		{ marca: 'fichas-vista-entregas', titulo: 'Lo entregado', texto: 'Aquí queda cada entrega, en qué va y todo lo que ha pasado con ella.' },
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
				'En “Mes”, elige el mes de los pagos, los días válidos y los procesos.',
				'Escribe el porcentaje de honorarios, o toca “Usar” para tomar la propuesta.',
				'Si quieres ver las fichas, marca la casilla para hacer también los PDF. Salen con la marca PRUEBA.',
				'Toca “Probar y comparar”.',
				'Mira cuántas salen iguales. En “Por qué cambian” está el motivo de las demás. Toca una cuenta para ver el detalle.',
				'Si una ficha no salió, dice qué pasó y qué hacer. Corrígelo y toca “Volver a intentar”.',
			],
			cuidado: 'Una prueba no guarda nada ni gasta folios. Solo la ves tú y se borra a las 24 horas.',
			imagenes: [
				{ nombre: 'fichas-comparacion', alt: 'El resultado de una prueba: cuántas salen iguales y los totales. Está señalado el motivo de las diferencias.' },
				{ nombre: 'fichas-diferencia', alt: 'Una cuenta abierta, con lo que se entregó, lo que saldría ahora y el motivo.' },
			],
		},
		{
			clave: 'completar',
			permiso: COMPLETA,
			ademas: [VER_REVISION],
			titulo: 'Completar lo que le falta a una ficha',
			donde: [
				{ marca: 'fichas-completar', texto: 'Aquí se completa la cuenta.' },
				{ marca: 'fichas-cifras', texto: 'Toca “Completarlas aquí” en la segunda cifra.' },
				{ marca: 'fichas-vista-mes', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['a la ficha le falta una foto', 'agregar foto a una ficha', 'ficha sin ubicación', 'la ficha no sale', 'corregir la posición del predio en la ficha'],
			pasos: [
				'En “Mes”, toca “Completarlas aquí”. También puedes tocar “Completar” en una sola cuenta.',
				'Mira arriba qué necesita esa visita y qué le falta.',
				'Agrega la foto, o corrige la ubicación de la visita o la posición del predio.',
				'La cuenta se revisa sola. Cuando tiene todo, dice que ya está lista para ficha.',
				'Toca “Volver a la lista”: las cifras ya están al día.',
			],
			cuidado: 'Es lo mismo que hacerlo en Pagos válidos: queda registrado quién lo cambió y se puede deshacer.',
			imagenes: [{ nombre: 'fichas-faltan', alt: 'Las cifras del mes. Está señalado el enlace para completar las fichas a las que les falta algo.' }],
		},
		{
			clave: 'generar',
			permiso: 'fichas_beta.create',
			titulo: 'Generar las fichas de un mes',
			donde: [
				{ marca: 'fichas-pdf', texto: 'Aquí dice cuántos PDF ya están.' },
				{ marca: 'fichas-generar', texto: 'Se generan aquí. Si está apagado, dice por qué.' },
				{ marca: 'fichas-vista-mes', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['generar fichas', 'hacer las fichas del mes', 'cómo saco las fichas', 'poner el folio a las fichas', 'porcentaje de honorarios'],
			pasos: [
				'Elige el mes y los procesos. Si a alguna ficha le falta algo, complétala antes aquí mismo.',
				'Pon el porcentaje de honorarios y revisa cuánto suma con el IVA.',
				'Toca “Generar fichas…”.',
				'Si quedan incompletas, elige si se quedan fuera o salen así.',
				'Revisa el resumen: días, procesos, folios, monto, honorarios e IVA. Luego confirma.',
				'Se comprueba que las fotos existan y la entrega se cierra sola, casi siempre en pocos minutos. Los PDF se hacen después: puedes salir de la pantalla.',
			],
			cuidado: 'Una entrega cerrada ya no se cambia: para corregirla, otra persona tiene que aprobarlo. Un mes entregado con el sistema anterior solo se puede probar.',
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
				'Toca “Descargar fichas (ZIP)”. Si son muchas, sale en partes: cada una dice cuánto pesa y se baja y se abre por su cuenta.',
				'Si todavía se están haciendo los PDF, puedes bajar las partes que ya están.',
				'“Descargar la relación (Excel)” trae la lista con folios y montos.',
				'Para una sola ficha, toca la cuenta y luego “Ver la ficha”.',
			],
			cuidado: 'Lo que se entregó con el sistema anterior no sale aquí: sigue en Fichas técnicas, en Registro.',
			imagenes: [{ nombre: 'fichas-entrega', alt: 'Una entrega cerrada, con quién la cerró y cuándo. Están señalados el ZIP y el Excel.' }],
		},
		{
			clave: 'impresora',
			permiso: 'fichas_beta.export',
			titulo: 'Revisar la impresora antes de generar',
			donde: [
				{ marca: 'fichas-impresora', texto: 'La hoja se descarga aquí.' },
				{ marca: 'fichas-vista-mes', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['prueba de impresión', 'revisar la impresora', 'la ficha sale de otro tamaño', 'cómo se verán las fotos impresas'],
			pasos: [
				'En “Mes”, baja a “Revisar la impresora”.',
				'Toca “Descargar la prueba de impresión (PDF)”.',
				'Imprímela al 100 %, en tamaño carta y por un solo lado.',
				'Mide su línea con una regla. Si mide 10 cm, la impresora respeta el tamaño.',
				'Mira la foto de la hoja: así de claras saldrán las de las fichas.',
			],
			cuidado: 'No necesitas tener una entrega. La hoja no lleva datos de ninguna cuenta.',
			imagenes: [{ nombre: 'fichas-impresora', alt: 'La parte “Revisar la impresora” de la pestaña Mes, con el botón para descargar la hoja señalado.' }],
		},
		{
			clave: 'imprimir',
			permiso: 'fichas_beta.export',
			titulo: 'Imprimir las fichas para entregarlas',
			donde: [
				{ marca: 'fichas-imprimir', texto: 'Los botones para imprimir están aquí.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de una entrega cerrada.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['imprimir fichas', 'fichas en un solo pdf', 'hoja de control', 'lista de folios para firmar', 'entregar fichas al municipio'],
			pasos: [
				'En “Entregas”, toca el mes. La entrega debe estar cerrada.',
				'Si son muchas fichas, elige la parte.',
				'Toca “Descargar para imprimir (PDF)”. Trae las fichas en orden de folio, una por hoja. La primera vez baja también la prueba de impresión.',
				'Imprime primero la prueba de impresión y mide su línea con una regla. Si mide 10 cm, sigue con las fichas.',
				'Imprímelas al 100 %, en tamaño carta y por un solo lado.',
				'Toca “Descargar la hoja de control (PDF)” e imprímela. Ahí se marca cada ficha entregada y firmada.',
			],
			cuidado: 'Si a una ficha no le salió su PDF, no viene en lo impreso. La hoja de control dice cuál es.',
			imagenes: [{ nombre: 'fichas-imprimir', alt: 'La parte “Para entregar impreso” de una entrega cerrada. Están señalados el PDF para imprimir, la hoja de control y la prueba de impresión.' }],
		},
		{
			clave: 'pedir-reabrir',
			permiso: 'fichas_beta_cierre.create',
			titulo: 'Pedir que se reabra una entrega para corregirla',
			donde: [
				{ marca: 'fichas-solicitud', texto: 'Aquí se ve lo que se pidió y quién lo decide.' },
				{ marca: 'fichas-pedir', texto: 'Se pide aquí.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['reabrir una entrega de fichas', 'corregir una ficha ya entregada', 'la entrega está cerrada', 'cambiar una foto de una ficha entregada', 'no me deja cambiar la entrega'],
			pasos: [
				'En “Entregas”, toca el mes.',
				'Toca “Pedir reabrirla para corregirla…”.',
				'Escribe qué hay que corregir y confirma.',
				'Espera a que otra persona lo apruebe. Te avisa la campana cuando decida.',
			],
			cuidado: 'Mientras nadie la apruebe, la entrega sigue igual. Si ya no hace falta, toca “Ya no lo necesito”.',
		},
		{
			clave: 'decidir',
			permiso: 'fichas_beta_cierre.approve',
			titulo: 'Aprobar o no lo que otra persona pidió',
			donde: [
				{ marca: 'fichas-solicitud', texto: 'Aquí se decide.' },
				{ marca: 'fichas-entregas', texto: 'Toca la entrega que dice quién pidió algo.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['aprobar reabrir fichas', 'aprobar cancelar fichas', 'quién aprueba las fichas', 'rechazar una reapertura', 'me llegó un aviso de fichas'],
			pasos: [
				'Abre el aviso de la campana, o toca la entrega en “Entregas”.',
				'Lee arriba quién lo pidió, qué pidió y su motivo.',
				'Toca “Aprobar…”. Si no estás de acuerdo, toca “No aprobar…” y escribe por qué.',
				'A quien lo pidió le llega tu respuesta.',
			],
			cuidado: 'Nadie aprueba lo que pidió. Cancelar una entrega no se puede deshacer.',
			imagenes: [{ nombre: 'fichas-solicitud', alt: 'Una entrega cerrada con una solicitud para reabrirla. Están señalados el motivo y los botones para decidir.' }],
		},
		{
			clave: 'corregir',
			permiso: 'fichas_beta.update',
			ademas: [VER_REVISION, COMPLETA],
			titulo: 'Corregir una entrega reabierta y volver a cerrarla',
			donde: [
				{ marca: 'fichas-corregir', texto: 'Aquí dice cuántas fichas cambiaron y se cierra otra vez.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['volver a hacer una ficha', 'regenerar una ficha con el mismo folio', 'cerrar otra vez la entrega', 'ver la versión anterior de una ficha', 'conservar el folio'],
			pasos: [
				'Abre la entrega. Debe decir “Reabierta para corregirla”.',
				'Toca la cuenta y luego “Corregir fotos o ubicación”. Corrige y regresa a la entrega.',
				'La entrega revisa sola qué cambió. Toca “Volver a hacer la que cambió”.',
				'Espera a que se compruebe. En “Versiones” sigue la ficha anterior.',
				'Toca “Cerrar la entrega otra vez” y confirma.',
			],
			cuidado: 'La ficha conserva su folio, sus pagos y el porcentaje. Si la anterior ya se entregó al municipio, avísale que hay una versión nueva.',
			imagenes: [
				{ nombre: 'fichas-corregir', alt: 'Una entrega reabierta. Están señalados el botón para volver a hacer la ficha que cambió y el botón para cerrarla.' },
				{ nombre: 'fichas-versiones', alt: 'Una ficha abierta con lo que cambió. Están señalados el botón para corregirla y sus versiones.' },
			],
		},
		{
			clave: 'formato',
			permiso: 'fichas_beta_formato.create',
			titulo: 'Cambiar cómo se ve la ficha',
			donde: [
				{ marca: 'fichas-formato-opciones', texto: 'Aquí se elige qué cambia.' },
				{ marca: 'fichas-formato-cambiar', texto: 'Se cambia con este botón.' },
				{ marca: 'fichas-vista-formato', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['cambiar el formato de la ficha', 'agregar firmas a la ficha', 'quién firma la ficha', 'juntar los pagos en un renglón', 'quitar la descripción del pago', 'poner el total pagado'],
			pasos: [
				'En “Formato”, toca “Cambiar el formato”.',
				'Elige qué cambia: las firmas, los renglones de pago, la descripción o los textos.',
				'Toca “Ver con mis cambios”. Verás la ficha de una cuenta real.',
				'Elige desde qué mes aplica y escribe por qué cambia.',
				'Guarda la versión nueva con el botón de abajo y confirma.',
			],
			cuidado: 'Lo ya entregado no cambia. Si guardaste una versión por error y ninguna ficha la ha usado, anúlala en “Versiones”.',
			imagenes: [{ nombre: 'fichas-formato', alt: 'El formulario para cambiar el formato. Están señaladas las firmas, la primera de las opciones.' }],
		},
		{
			clave: 'historial',
			titulo: 'Ver qué ha pasado con una entrega',
			donde: [
				{ marca: 'fichas-historial', texto: 'Aquí está todo, con quién y cuándo.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['quién cerró las fichas', 'quién reabrió la entrega', 'historial de fichas', 'cuándo se corrigió una ficha'],
			pasos: [
				'En “Entregas”, toca el mes.',
				'Baja a “Qué ha pasado con esta entrega”. Lo más reciente está primero.',
				'Si hay más de tres movimientos, toca el enlace de abajo para verlos todos.',
			],
			cuidado: 'No se puede borrar ni cambiar.',
		},
		{
			clave: 'cancelar',
			permiso: 'fichas_beta_cierre.create',
			titulo: 'Pedir que se cancele una entrega',
			donde: [
				{ marca: 'fichas-solicitud', texto: 'Aquí se ve lo que se pidió y quién lo decide.' },
				{ marca: 'fichas-pedir', texto: 'Se pide aquí.' },
				{ marca: 'fichas-entregas', texto: 'Toca el mes de la entrega.' },
				{ marca: 'fichas-vista-entregas', texto: 'Empieza en esta pestaña.' },
			],
			preguntas: ['cancelar fichas', 'borrar una entrega de fichas', 'me equivoqué de porcentaje', 'volver a generar el mes'],
			pasos: [
				'En “Entregas”, toca el mes.',
				'Toca “Pedir cancelarla…”, escribe por qué y confirma.',
				'Otra persona lo aprueba o no. Mientras, la entrega sigue igual.',
				'Si se aprueba, sus pagos quedan libres: en “Mes” se pueden volver a generar.',
			],
			cuidado: 'Ya cancelada, no se puede recuperar. Las fichas nuevas llevan folios nuevos: los cancelados no se repiten.',
		},
	],
}

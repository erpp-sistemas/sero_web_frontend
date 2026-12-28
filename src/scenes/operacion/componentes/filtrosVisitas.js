// S05 Operación (beta), detalle del gestor: filtros de la línea de tiempo y del mapa, con una línea en lenguaje sencillo
// que explica qué significa cada uno. Regla de visita completa (corregida el 2026-12-01): "Predio localizado" =
// fachada + evidencia + ubicación; cualquier otro estatus = evidencia + ubicación.
export const FILTROS_VISITAS = [
	{
		clave: 'todas',
		texto: 'Todas',
		aplica: () => true,
		explica: 'Todas las visitas del día, en el orden en que el gestor las registró.',
	},
	{
		clave: 'completas',
		texto: 'Completas',
		aplica: (v) => v.estado === 'completa',
		explica: 'Completas: tienen foto de evidencia y ubicación. Si el gestor encontró el predio, también foto de fachada.',
	},
	{
		clave: 'incompletas',
		texto: 'Incompletas',
		aplica: (v) => v.estado === 'incompleta',
		explica: 'Incompletas: les falta una foto o la ubicación, y ya no se espera que llegue: el gestor ya subió sus fotos después de esa visita, o el día ya terminó. Sin ubicación siempre es incompleta.',
	},
	{
		clave: 'por_sincronizar',
		texto: 'Esperan sus fotos',
		aplica: (v) => v.estado === 'por_sincronizar',
		explica: 'Esperan sus fotos: el gestor todavía no sube las fotos de estas visitas. Normalmente las sube todas juntas al terminar el día, con el wifi de la oficina; al día siguiente quedan como completas o incompletas.',
	},
	{
		clave: 'sin_fachada',
		texto: 'Sin foto de fachada',
		aplica: (v) => v.sin_fachada,
		explica: 'Sin foto de fachada: predios localizados sin foto de fachada ese día. A los no localizados no se les pide, porque no se encontró el predio.',
	},
	{
		clave: 'sin_evidencia',
		texto: 'Sin foto de evidencia',
		aplica: (v) => v.sin_evidencia,
		explica: 'Sin foto de evidencia: no hay foto de evidencia de la cuenta ese día. Se pide en todas las visitas, sin importar el estatus del predio.',
	},
	{
		clave: 'sin_ubicacion',
		texto: 'Sin ubicación',
		aplica: (v) => v.sin_ubicacion,
		explica: 'Sin ubicación: la visita se guardó sin latitud y longitud (vacías o en 0), así que no aparece en el mapa.',
	},
	{
		clave: 'lejos',
		texto: 'Lejos de la posición del predio',
		aplica: (v) => v.lejos_domicilio,
		explica: 'Lejos de la posición del predio: la visita quedó a más de 500 metros de la posición del predio. Solo se marca si conocemos bien dónde está el predio: si comparte su punto con otras 4 cuentas o más, está fuera de la plaza o no tiene punto, no se marca.',
	},
	{
		clave: 'rapidas',
		texto: 'Muy rápido y lejos de la anterior',
		aplica: (v) => v.rapida,
		explica: 'Muy rápido y lejos de la anterior: la visita se registró menos de 2 minutos después de la anterior y a más de 300 metros de ella; es difícil recorrer esa distancia en ese tiempo.',
	},
	{
		clave: 'huecos',
		texto: 'Tras más de 45 minutos sin visitas',
		aplica: (v) => v.hueco_previo_minutos !== null,
		explica: 'Tras más de 45 minutos sin visitas: antes de esta visita pasaron más de 45 minutos sin registrar ninguna. No quiere decir que no trabajó: puede ser un traslado, la comida o falta de señal.',
	},
]

export const filtroVisitas = (clave) => FILTROS_VISITAS.find((f) => f.clave === clave) ?? FILTROS_VISITAS[0]

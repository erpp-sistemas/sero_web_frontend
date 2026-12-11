// S05 Operación (beta), detalle del gestor: filtros de la línea de tiempo y del mapa, con una línea en lenguaje sencillo
// que explica qué significa cada uno. Regla de visita completa (corregida el 2026-12-01): "Predio localizado" =
// fachada + evidencia + ubicación; cualquier otro estatus = evidencia + ubicación.
export const FILTROS_VISITAS = [
	{
		clave: 'todas',
		texto: 'Todas',
		aplica: () => true,
		explica: null,
	},
	{
		clave: 'completas',
		texto: 'Completas',
		aplica: (v) => v.estado === 'completa',
		explica: 'Completas: predio localizado con foto de fachada, foto de evidencia y ubicación; cualquier otro estatus con foto de evidencia y ubicación.',
	},
	{
		clave: 'incompletas',
		texto: 'Incompletas',
		aplica: (v) => v.estado === 'incompleta',
		explica: 'Incompletas: les falta una foto o la ubicación que pide la regla y el gestor ya subió sus fotos después de esa visita (o el día ya cerró). Sin ubicación siempre es incompleta.',
	},
	{
		clave: 'por_sincronizar',
		texto: 'Fotos por sincronizar',
		aplica: (v) => v.estado === 'por_sincronizar',
		explica: 'Fotos por sincronizar: el gestor todavía no sube las fotos de estas visitas. Normalmente las sube todas juntas al terminar el día, con el wifi de la oficina; al día siguiente se evalúan como completas o incompletas.',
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
		explica: 'Lejos de la posición del predio: la visita quedó a más de 500 m de la posición del predio. Solo se marca cuando esa posición es confiable (no aproximada, no fuera del área y con punto).',
	},
	{
		clave: 'rapidas',
		texto: 'Muy seguidas y lejos de la anterior',
		aplica: (v) => v.rapida,
		explica: 'Muy seguidas y lejos de la anterior: la visita se registró menos de 2 min después de la anterior y a más de 300 m de ella; es difícil recorrer esa distancia en ese tiempo.',
	},
	{
		clave: 'huecos',
		texto: 'Después de mucho tiempo sin visitas',
		aplica: (v) => v.hueco_previo_minutos !== null,
		explica: 'Después de mucho tiempo sin visitas: antes de esta visita pasaron más de 45 min sin registrar ninguna (no se descuenta la comida).',
	},
]

export const filtroVisitas = (clave) => FILTROS_VISITAS.find((f) => f.clave === clave) ?? FILTROS_VISITAS[0]

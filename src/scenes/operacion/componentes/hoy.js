// S22-d: textos y orden de "Hoy en campo" (sin React, con pruebas en tests/hoy.test.mjs). Las horas llegan como 'AAAA-MM-DDTHH:MM:SS' de México.
const plural = (n, uno, varios) => `${new Intl.NumberFormat('es-MX').format(n)} ${n === 1 ? uno : varios}`
const hora = (t) => (t ? String(t).slice(11, 16) : '')

export const cuanto = (min) => {
	const h = Math.floor(min / 60)
	const m = min % 60
	if (!h) return plural(m, 'minuto', 'minutos')
	return m ? `${plural(h, 'hora', 'horas')} y ${plural(m, 'minuto', 'minutos')}` : plural(h, 'hora', 'horas')
}
const cuantoSeg = (s) => (s < 60 ? 'menos de un minuto' : cuanto(Math.round(s / 60)))

const ESTADOS = {
	sin_entrada: { tipo: 'error', texto: 'Sin entrada' },
	sin_actividad: { tipo: 'advertencia', texto: 'Sin visitas' },
	trabajando: { tipo: 'exito', texto: 'Trabajando' },
	termino: { tipo: 'neutro', texto: 'Terminó su día' }, // S22-e: checó salida o ya pasó la hora de su última visita; en gris
	no_trabajo: { tipo: 'advertencia', texto: 'No trabajó' },
	aun_no_entra: { tipo: 'neutro', texto: 'Aún no entra' },
	sin_visitas: { tipo: 'neutro', texto: 'Todavía no hace visitas' }, // S22-a: no tenía que checar, así que no es "sin entrada"
}
export const estadoEnPalabras = (g, alCierre = false) => {
	if (g.estado === 'sin_actividad' && g.minutos_sin_actividad !== null && g.minutos_sin_actividad !== undefined) return `Sin visitas desde hace ${cuanto(g.minutos_sin_actividad)}`
	if (g.estado === 'termino' && alCierre) return 'Trabajó'
	return ESTADOS[g.estado]?.texto ?? g.estado
}
// Si más de la mitad está en alerta, no se pinta a todos: el aviso de arriba ya lo dice.
export const tipoDeEstado = (g) => (g.estado === 'sin_visitas' && g.tarde ? 'advertencia' : ESTADOS[g.estado]?.tipo ?? 'neutro')
export const pintarAlertas = (gestores) => gestores.filter((g) => ['error', 'advertencia'].includes(tipoDeEstado(g))).length * 2 <= gestores.length

export const ultimaVisita = (g, alCierre = false) => {
	if (!g.ultima_visita) return alCierre ? 'Ninguna' : 'Ninguna hoy'
	if (alCierre) return hora(g.ultima_visita)
	const m = g.minutos_desde_ultima_visita ?? 0
	return m < 1 ? 'Hace un momento' : `Hace ${cuanto(m)}`
}

export const rutaCompletar = ({ dia, gestor, llegando } = {}) => `/operacion/completar?${new URLSearchParams({ dia, ...(gestor ? { gestor } : {}), ...(llegando ? { llegando } : {}) })}`

// Qué le falta a cada quien, en renglones. anterior: cómo se llama el día de las fotos atrasadas ('de ayer', 'del día anterior'; '' si es el mismo que se ve:
// entonces sus incompletas ya incluyen las que esperan fotos y no se cuentan dos veces).
export const queLeFalta = (g, anterior = 'de ayer') => {
	const lineas = []
	const hoy = g.por_sincronizar ?? 0
	const antes = g.sin_sincronizar_anterior ?? 0
	const completar = (g.incompletas ?? 0) - (anterior ? 0 : antes)
	if (completar > 0) lineas.push({ clave: 'completar', texto: `Completar ${plural(completar, 'visita', 'visitas')}` })
	const atrasadas = anterior ? ` ${anterior}` : ''
	const tambien = antes && anterior ? ` y de ${antes}${atrasadas}` : ''
	if (hoy > 0) lineas.push({ clave: 'fotos', texto: `Subir las fotos de ${plural(hoy, 'visita', 'visitas')}${tambien}` })
	else if (antes > 0) lineas.push({ clave: 'fotos', texto: `Subir las fotos de ${plural(antes, 'visita', 'visitas')}${atrasadas}` })
	return lineas
}

export const ritmoEnFrase = (g, alCierre = false) => {
	if (!g.visitas) return alCierre ? 'No hizo visitas.' : 'Todavía no hace visitas.'
	if (g.prom_entre_seg === null || g.prom_entre_seg === undefined) return alCierre ? 'Solo hizo una visita.' : 'Solo lleva una visita.'
	const espera = g.espera_mayor && g.hueco_largo ? `, de las ${hora(g.espera_mayor.desde)} a las ${hora(g.espera_mayor.hasta)}` : ''
	return `${alCierre ? 'Tardó' : 'Tarda'} ${cuantoSeg(g.prom_entre_seg)} entre visitas; la espera más larga fue de ${cuantoSeg(g.max_entre_seg)}${espera}.`
}

// D11: visitas guardadas horas después de su foto. Las horas y las esperas ya vienen calculadas con la foto.
export const notasHoraFoto = (movidas = []) => {
	if (!movidas.length) return []
	const notas = movidas.slice(0, 3).map((m) => `La visita de la cuenta ${m.cuenta} se guardó a las ${hora(m.guardada)}, pero su foto es de las ${hora(m.foto)}.`)
	if (movidas.length > 3) notas.push(`Y ${movidas.length - 3} más.`)
	return [...notas, 'Las horas y las esperas se calculan con la hora de la foto.']
}

// La tabla llega ordenada del servidor ("Quien necesita atención, primero"); tocar un encabezado la ordena por esa columna.
const COLUMNAS = {
	nombre: { inicial: 'asc', valor: (g) => g.nombre },
	ultima: { inicial: 'asc', valor: (g) => g.ultima_visita ?? '' }, // primero quien no ha hecho ninguna y luego la más antigua
	visitas: { inicial: 'desc', valor: (g) => g.visitas },
	falta: { inicial: 'desc', valor: (g) => (g.incompletas ?? 0) + (g.por_sincronizar ?? 0) + (g.sin_sincronizar_anterior ?? 0) },
}
export const siguienteOrden = (actual, campo) => {
	if (!COLUMNAS[campo]) return null
	if (actual?.campo !== campo) return { campo, sentido: COLUMNAS[campo].inicial }
	return { campo, sentido: actual.sentido === 'asc' ? 'desc' : 'asc' }
}
export const ordenar = (gestores, orden) => {
	const columna = COLUMNAS[orden?.campo]
	if (!columna) return gestores
	const signo = orden.sentido === 'desc' ? -1 : 1
	return [...gestores].sort((a, b) => {
		const x = columna.valor(a)
		const y = columna.valor(b)
		const comparado = typeof x === 'number' ? x - y : x.localeCompare(y, 'es')
		return signo * comparado || a.nombre.localeCompare(b.nombre, 'es')
	})
}

// La segunda cifra: "329 visitas hoy, el doble de lo normal a esta hora".
export const comparacionEnFrase = ({ visitas, normal, alCierre = false }) => {
	if (normal === null || normal === undefined) return ''
	const cuando = alCierre ? '' : ' a esta hora'
	// Con muy pocas visitas normales, un porcentaje o un "veces" no dice nada: se da el número.
	if (normal < 10 || !visitas) return `; lo normal${cuando} son ${Math.round(normal)}`
	const veces = visitas / normal
	if (Math.abs(veces - 1) < 0.1) return `, lo normal${cuando}`
	if (veces >= 2.5) return `, ${Math.round(veces)} veces lo normal${cuando}`
	if (veces >= 1.9) return `, el doble de lo normal${cuando}`
	if (veces >= 0.45 && veces <= 0.55) return `, la mitad de lo normal${cuando}`
	return `, ${Math.round(Math.abs(veces - 1) * 100)}% ${veces > 1 ? 'más' : 'menos'} que lo normal${cuando}`
}

const TITULOS = {
	falla_app: 'Posible falla de la app', sin_entrada: 'Sin registrar entrada', sin_checar: 'Sin haber checado', sin_visitas: 'Todavía no hacen visitas',
	sin_actividad: 'Sin registrar visitas', sin_sincronizar_anterior: 'Fotos sin subir', incompletas_ayer: 'Visitas incompletas', incompletas_hoy: 'Visitas incompletas',
	no_trabajo: 'No trabajaron', bateria: 'Batería baja', huecos: 'Esperas largas entre visitas', incidencias_ayer: 'Incidencias por revisar',
}
export const tituloDeAviso = (tipo) => TITULOS[tipo] ?? 'Por atender'

// Enlaces guardados de antes (?filtro=): se llevan al aviso que hoy dice lo mismo.
const DE_FILTRO = { sin_visitas_tarde: 'sin_visitas', bateria_baja: 'bateria', incompletas_altas: 'incompletas_hoy', sin_evidencia: 'incompletas_hoy' }
export const avisoDeFiltro = (filtro) => (filtro ? DE_FILTRO[filtro] ?? filtro : null)

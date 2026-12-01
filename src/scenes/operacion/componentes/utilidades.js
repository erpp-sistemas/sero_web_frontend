// S05-H5.1 Operación (beta): textos y formatos de la pantalla "Hoy en campo".
// Las horas llegan del backend como texto 'AAAA-MM-DDTHH:MM:SS' en hora de México (sin zona): se leen como texto.

export const ESTADOS_GESTOR = {
	sin_entrada: { tipo: 'error', texto: 'Sin entrada' },
	sin_actividad: { tipo: 'advertencia', texto: 'Sin actividad' },
	trabajando: { tipo: 'exito', texto: 'Trabajando' },
	termino: { tipo: 'info', texto: 'Terminó' },
	aun_no_entra: { tipo: 'neutro', texto: 'Aún no entra' },
}

export const duracion = (minutos) => {
	if (minutos === null || minutos === undefined) return ''
	const h = Math.floor(minutos / 60)
	const m = minutos % 60
	return h > 0 ? `${h} h ${m} min` : `${m} min`
}

export const textoEstado = (g) =>
	g.estado === 'sin_actividad' ? `Sin actividad ${duracion(g.minutos_sin_actividad)}` : ESTADOS_GESTOR[g.estado]?.texto ?? g.estado

// 'AAAA-MM-DDTHH:MM:SS' → 'HH:MM'
export const hora = (texto) => (texto ? String(texto).slice(11, 16) : '')

export const haceMinutos = (minutos) => {
	if (minutos === null || minutos === undefined) return ''
	if (minutos < 1) return 'hace un momento'
	if (minutos < 60) return `hace ${minutos} min`
	return `hace ${duracion(minutos)}`
}

// 'AAAA-MM-DD' → 'martes 18 de noviembre de 2026'
export const fechaLarga = (fecha) => {
	if (!fecha) return ''
	const d = new Date(`${fecha}T12:00:00Z`)
	return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
}

export const numero = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX').format(n))

// Montos de tablero: $2.75 M, $812 mil, $9,500 (DESIGN.md: separador de miles; en tableros abreviado).
export const montoTablero = (monto) => {
	if (monto === null || monto === undefined) return '—'
	if (monto >= 1_000_000) return `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(monto / 1_000_000)} M`
	if (monto >= 10_000) return `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(monto / 1000)} mil`
	return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(monto)
}

// Filtros de la tabla: estados + los que llegan desde "Requiere tu atención".
export const FILTROS = [
	{ clave: 'todos', texto: 'Todos', aplica: () => true },
	{ clave: 'sin_entrada', texto: 'Sin entrada', aplica: (g) => g.estado === 'sin_entrada' },
	{ clave: 'sin_actividad', texto: 'Sin actividad', aplica: (g) => g.estado === 'sin_actividad' },
	{ clave: 'trabajando', texto: 'Trabajando', aplica: (g) => g.estado === 'trabajando' },
	{ clave: 'termino', texto: 'Terminó', aplica: (g) => g.estado === 'termino' },
	{ clave: 'aun_no_entra', texto: 'Aún no entra', aplica: (g) => g.estado === 'aun_no_entra' },
	{ clave: 'sin_evidencia', texto: 'Sin evidencia', aplica: (g) => g.sin_evidencia > 0 },
	{ clave: 'bateria_baja', texto: 'Batería baja', aplica: (g) => g.bateria_baja },
]

export const filtroPorClave = (clave) => FILTROS.find((f) => f.clave === clave) ?? FILTROS[0]

export const colorEstado = {
	sin_entrada: '#B42318',
	sin_actividad: '#9A5B00',
	trabajando: '#1E7A47',
	termino: '#254061',
	aun_no_entra: '#58687F',
}

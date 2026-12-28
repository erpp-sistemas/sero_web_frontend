// S05-H5.1 Operación (beta): textos y formatos de la pantalla "Hoy en campo".
// Las horas llegan del backend como texto 'AAAA-MM-DDTHH:MM:SS' en hora de México (sin zona): se leen como texto.
import { pesos } from '../../../utils/dinero'

export const ESTADOS_GESTOR = {
	sin_entrada: { tipo: 'error', texto: 'Sin entrada' },
	sin_actividad: { tipo: 'advertencia', texto: 'Sin actividad' },
	trabajando: { tipo: 'exito', texto: 'Trabajando' },
	termino: { tipo: 'info', texto: 'Terminó' },
	no_trabajo: { tipo: 'advertencia', texto: 'No trabajó' },
	aun_no_entra: { tipo: 'neutro', texto: 'Aún no entra' },
	sin_visitas: { tipo: 'neutro', texto: 'Todavía no hace visitas' }, // S22-a: no tenía que checar, así que no es "sin entrada"
}
// Quien no tiene que checar solo se marca en ámbar si ya pasó la hora en que suele empezar.
export const tipoEstado = (g) => (g.estado === 'sin_visitas' && g.tarde ? 'advertencia' : ESTADOS_GESTOR[g.estado]?.tipo ?? 'neutro')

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

// Montos de tablero: completos, con separador de miles y 2 decimales (DESIGN.md › "Dinero siempre completo", 2026-12-17).
// Antes se abreviaban ($2.75 M, $812 mil).
export const montoTablero = (monto) => pesos(monto)

// Filtros de la tabla: estados + los que llegan desde "Requiere tu atención". Cada uno lleva su explicación visible
// (DESIGN.md, regla e) con el criterio REAL de services/operacion.service.js y sp_operacion_hoy: si cambia allá, cambia aquí.
// c = { alCierre, checar: si a alguien le toca checar ese día (S22-a), limiteEntrada: 'HH:MM' | null, diaInhabil, feriado: nombre | null, diaAnterior: 'jueves 19 de noviembre' | null, reglas }
const enHoras = (min) => (min === 60 ? '1 hora' : min % 60 === 0 ? `${min / 60} horas` : `${min} min`)
export const FILTROS = [
	{
		clave: 'todos',
		texto: 'Todos',
		aplica: () => true,
		explica: () => 'Gestores asignados a este proceso, más quien registró visitas en él aunque no esté asignado.',
	},
	{
		clave: 'sin_entrada',
		texto: 'Sin entrada',
		aplica: (g) => g.estado === 'sin_entrada',
		explica: (c) => `No han registrado su entrada ni una visita hoy, y ya pasó la hora límite para entrar${c.limiteEntrada ? ` (${c.limiteEntrada})` : ''}.`,
	},
	{
		// S22-b: solo en los días en que es obligatorio checar.
		clave: 'sin_checar',
		texto: 'Trabajan sin haber checado',
		aplica: (g) => g.debe_checar && g.sin_registro_entrada,
		explica: () => 'Ya hicieron visitas hoy, pero no hay registro de su entrada. Puede ser un olvido o una falla de la app: pregunta antes de reclamar.',
	},
	{
		clave: 'sin_visitas',
		texto: 'Todavía no hacen visitas',
		aplica: (g) => g.estado === 'sin_visitas',
		explica: () => 'No han registrado visitas hoy. No es una falta: hoy no tienen que checar entrada.',
	},
	{
		clave: 'sin_visitas_tarde',
		texto: 'Ya pasó su hora de empezar',
		aplica: (g) => g.estado === 'sin_visitas' && g.tarde,
		explica: () => 'No han registrado visitas y ya pasó la hora a la que suelen tener la primera, según sus últimos días de trabajo.',
	},
	{
		clave: 'sin_actividad',
		texto: 'Sin actividad',
		aplica: (g) => g.estado === 'sin_actividad',
		explica: (c) => `Llevan más de ${enHoras(c.reglas.minutos_sin_actividad)} sin registrar una visita. Si todavía no hacen ninguna, se cuenta desde su entrada. No se descuenta la comida.`,
	},
	{
		clave: 'trabajando',
		texto: 'Trabajando',
		aplica: (g) => g.estado === 'trabajando',
		explica: (c) => `Registraron una visita en ${c.reglas.minutos_sin_actividad === 60 ? 'la última hora' : `los últimos ${c.reglas.minutos_sin_actividad} min`} o, si todavía no hacen ninguna, registraron su entrada en ese tiempo.`,
	},
	{
		clave: 'termino',
		texto: 'Terminó',
		aplica: (g) => g.estado === 'termino',
		explica: (c) => (c.alCierre ? 'Trabajaron ese día: registraron su entrada, su salida o al menos una visita.' : 'Ya registraron su salida de hoy.'),
	},
	{
		clave: 'no_trabajo',
		texto: 'No trabajó',
		aplica: (g) => g.estado === 'no_trabajo',
		explica: () => 'No registraron entrada, salida ni visitas en todo el día.',
	},
	{
		clave: 'aun_no_entra',
		texto: 'Aún no entra',
		aplica: (g) => g.estado === 'aun_no_entra',
		explica: (c) => (c.diaInhabil
			? `No han registrado entrada ni visitas. Hoy es ${c.feriado ? `descanso obligatorio (${c.feriado})` : 'día inhábil'}, así que no cuenta como falta.`
			: `No han registrado entrada ni visitas, pero todavía están a tiempo${c.limiteEntrada ? `: la hora límite es ${c.limiteEntrada}` : ''}.`),
	},
	{
		clave: 'sin_evidencia',
		texto: 'Falta foto de evidencia',
		aplica: (g) => g.sin_evidencia > 0,
		explica: () => 'Tienen al menos una visita incompleta a la que le falta la foto de evidencia. Las que solo esperan sus fotos no cuentan.',
	},
	{
		clave: 'incompletas_altas',
		texto: 'Más de 20% incompletas',
		aplica: (g) => g.incompletas_altas,
		explica: (c) => `A más del ${c.reglas.pct_incompletas_alto}% de sus visitas les falta una foto o la ubicación. Solo se marca con ${c.reglas.min_visitas_evaluadas} visitas o más ya revisadas; las que esperan fotos no cuentan.`,
	},
	{
		clave: 'bateria_baja',
		texto: 'Batería baja',
		aplica: (g) => g.bateria_baja,
		explica: (c) => `Su teléfono tenía menos de ${c.reglas.bateria_baja}% de batería en la última lectura de hoy, y todavía no registran su salida.`,
	},
	// S05-H5.4: no ha subido las fotos del día anterior (alerta de la mañana).
	{
		clave: 'sin_sincronizar_anterior',
		texto: 'Deben fotos del día anterior',
		aplica: (g) => g.sin_sincronizar_anterior > 0,
		explica: (c) => `Todavía no suben las fotos de una o más visitas del último día con visitas${c.diaAnterior ? ` (${c.diaAnterior})` : ''}.`,
	},
	// S05-H5.6: más de 45 min sin registrar entre dos visitas.
	{
		clave: 'huecos',
		texto: 'Más de 45 min entre visitas',
		aplica: (g) => g.hueco_largo,
		explica: () => 'Dejaron pasar más de 45 min entre una visita y la siguiente, al menos una vez en el día. No se descuenta la comida.',
	},
]

// Orden de la tabla, con su explicación visible. "Necesitan atención" = como lo manda el backend (PRIORIDAD).
export const ORDENES = [
	{
		clave: 'atencion',
		texto: 'Necesitan atención',
		explica: (c) => (c.alCierre
			? 'Primero quienes no trabajaron; después, quienes tienen mayor porcentaje de visitas incompletas.'
			: `Primero quienes ${c.checar ? 'no han registrado entrada' : 'todavía no hacen visitas y ya pasó la hora en que suelen empezar'}; después, quienes llevan más tiempo sin actividad; luego, quienes tienen mayor porcentaje de visitas incompletas.`),
	},
	{ clave: 'mejores', texto: 'Más visitas', explica: () => 'De más a menos visitas en el día. Si empatan, primero quien tiene menos incompletas.' },
	{ clave: 'peores', texto: 'Menos visitas', explica: () => 'De menos a más visitas en el día. Si empatan, primero quien tiene más incompletas.' },
]
export const ordenarGestores = (gestores, orden) => {
	if (orden === 'mejores') {
		return [...gestores].sort((a, b) => b.visitas - a.visitas || a.incompletas - b.incompletas || a.nombre.localeCompare(b.nombre, 'es'))
	}
	if (orden === 'peores') {
		return [...gestores].sort((a, b) => a.visitas - b.visitas || b.incompletas - a.incompletas || (b.max_entre_seg ?? 0) - (a.max_entre_seg ?? 0))
	}
	return gestores
}

export const filtroPorClave = (clave) => FILTROS.find((f) => f.clave === clave) ?? FILTROS[0]

// Mapa (ajustes 2026-12-01): se distinguen por color, tamaño y forma (no solo color).
//   trabajando: relleno verde señal con borde tinta; sin actividad: ámbar y más grande; terminó: círculo hueco gris.
// Color = nombre en tema/tokens.js; el valor real lo da useColores().
export const estiloPunto = {
	trabajando: { relleno: 'verde', borde: 'tinta', radio: 6, grosor: 1.5, opacidad: 1 },
	sin_actividad: { relleno: 'aviso', borde: 'tarjeta', radio: 10, grosor: 2, opacidad: 1 },
	termino: { relleno: 'tarjeta', borde: 'datoNeutro', radio: 6, grosor: 2.5, opacidad: 0 },
}
export const estiloPor = (estado, c) => {
	const e = estiloPunto[estado] ?? estiloPunto.termino
	return { ...e, relleno: c[e.relleno], borde: c[e.borde] }
}

// "A las 10:30 llevan 321 visitas; un día normal llevan 164. Van 96% arriba."
export const fraseAcumulado = ({ modo, horaReferencia, visitas, promedioAEstaHora, promedioDia, variacion }) => {
	const alCierre = modo !== 'en_curso'
	const normal = alCierre ? promedioDia : promedioAEstaHora
	if (normal === null || normal === undefined) return `Llevan ${numero(visitas)} visitas. Todavía no hay días hábiles para comparar.`
	const cuanto = variacion === null || variacion === undefined
		? ''
		: variacion === 0
			? ' Van igual que un día normal.'
			: ` ${alCierre ? 'Fueron' : 'Van'} ${Math.abs(variacion)}% ${variacion > 0 ? 'arriba' : 'abajo'}.`
	if (alCierre) return `En el día hicieron ${numero(visitas)} visitas; un día normal hacen ${numero(Math.round(normal))}.${cuanto}`
	return `A las ${horaReferencia} llevan ${numero(visitas)} visitas; un día normal llevan ${numero(Math.round(normal))}.${cuanto}`
}

// Distancia aproximada en línea recta: "≈ 40 m" o "≈ 1.6 km".
export const distanciaTexto = (m) => (m === null || m === undefined ? '' : m >= 1000 ? `≈ ${(m / 1000).toFixed(1)} km` : `≈ ${m} m`)

// "45 s", "1 min 35 s", "12 min", "1 h 5 min" (segundos entre visitas).
export const tiempoCorto = (s) => {
	if (s === null || s === undefined) return ''
	if (s < 60) return `${s} s`
	if (s < 120) return `1 min ${s - 60} s`
	return duracion(Math.round(s / 60))
}

// Etiqueta corta del tipo de foto guardado por la app ("Fachada predio" → "Fachada", "Evidencia" → "Evidencia").
export const etiquetaFoto = (tipo) => {
	const t = String(tipo ?? '').toLowerCase()
	if (t.includes('fachada')) return 'Fachada'
	if (t.includes('evidencia')) return 'Evidencia'
	return tipo || 'Foto'
}

// S05-H5.13: "dd/mm hh:mm" de un texto AAAA-MM-DDThh:mm:ss (hora de México que manda el backend).
export const cuandoTexto = (t) => (t ? `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 16)}` : '')

// S05-H5.9: una corrección de ubicación en palabras (motivo, fuente y distancia a la original).
export const textoCorreccion = (c) => {
	if (c.accion === 'restaurar') return 'Volver a la ubicación original'
	const partes = [`${c.motivo_texto}${c.descripcion ? `: ${c.descripcion}` : ''}`, c.fuente === 'domicilio' ? 'ubicación del domicilio, no del gestor' : c.fuente_texto]
	if (c.metros_desde_original !== null && c.metros_desde_original !== undefined) partes.push(`a ${distanciaTexto(c.metros_desde_original).replace('≈ ', '')} de la original`)
	else partes.push('la visita no tenía ubicación')
	return partes.join(' · ')
}

// S06-H6 (D3 b): por qué los pagos válidos dan $0, en lugar de un "$0" sin explicación. null si hay monto o no se sabe.
export const motivoSinPagos = (data, { periodo = 'este periodo' } = {}) => {
	if (!data || Number(data.monto) > 0 || !data.motivo_vacio) return null
	const ultimo = data.ultimo_pago ? `${data.ultimo_pago.slice(8, 10)}/${data.ultimo_pago.slice(5, 7)}/${data.ultimo_pago.slice(0, 4)}` : null
	if (data.motivo_vacio === 'sin_pagos') return `Aún no hay pagos cargados de ${periodo}${ultimo ? ` · último pago cargado: ${ultimo}` : ''}`
	if (data.motivo_vacio === 'sin_gestiones') return 'Este proceso no tiene visitas en el periodo; elige otro proceso en el selector'
	const n = Number(data.pagos_en_periodo) || 0
	return `Hay ${new Intl.NumberFormat('es-MX').format(n)} ${n === 1 ? 'pago' : 'pagos'} en el periodo, pero ninguno con gestión válida`
}

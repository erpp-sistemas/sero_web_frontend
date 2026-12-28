// S14-a1 Asistencia (beta): textos y formatos. Las horas llegan como 'AAAA-MM-DDTHH:MM:SS' en hora de México y se leen como texto (regla 11).
import { cuanto } from '../../operacion/componentes/hoy.js'

export const CAMPOS = [
	{ clave: 'entrada', texto: 'Entrada' }, { clave: 'comida_inicio', texto: 'Salida a comer' }, { clave: 'comida_fin', texto: 'Regreso de comer' }, { clave: 'salida', texto: 'Salida' },
]
export const TIPO_ESTADO = { completo: 'exito', en_curso: 'info', sin_salida: 'advertencia', sin_entrada: 'advertencia', sin_registro: 'advertencia', revisar: 'error', descanso: 'neutro', feriado: 'neutro', fuera: 'neutro', baja: 'neutro', sin_jornada: 'neutro', no_cuenta: 'neutro' }
// S22-a: lo que falta solo se marca en los días en que le tocaba checar; en los demás se dice igual, en gris.
export const tipoDia = (d) => (d.debe_checar === false && ['sin_salida', 'sin_entrada', 'sin_registro'].includes(d.estado) ? 'neutro' : TIPO_ESTADO[d.estado])
export const TIPO_CORRECCION = { pendiente: 'advertencia', aprobada: 'exito', rechazada: 'error', cancelada: 'neutro', anulada: 'neutro' }
// S22-b: en qué va cada incidencia.
export const ESTADO_INCIDENCIA = {
	por_revisar: { texto: 'Por revisar', tipo: 'advertencia' }, en_aviso: { texto: 'En un aviso del día', tipo: 'neutro' }, en_correccion: { texto: 'Corrección por aprobar', tipo: 'info' }, justificada: { texto: 'Justificada', tipo: 'exito' },
}
export const tnum = { fontVariantNumeric: 'tabular-nums' }

// Hora corta. Si es de otro día (hay registros viejos así), lleva su fecha: nunca se disimula.
export const hora = (t, fecha) => (!t ? null : !fecha || t.slice(0, 10) === fecha ? t.slice(11, 16) : `${fechaCorta(t)} ${t.slice(11, 16)}`)
export const horaExacta = (t, fecha) => (!t ? 'Sin registro' : t.slice(0, 10) === fecha ? t.slice(11, 19) : `${fechaCorta(t)} ${t.slice(11, 19)}`)
export const fechaCorta = (f) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`
export const cuando = (t) => (t ? `${fechaCorta(t)} a las ${t.slice(11, 16)}` : '')
export const horas = (m) => (m === null || m === undefined ? '—' : cuanto(m)) // "8 horas y 5 minutos", como en Hoy en campo
export const numero = (n) => Number(n ?? 0).toLocaleString('es-MX')
// Con una fecha capturada (S22-a), cuántos de esos días le tocaba checar. Sin ella no se dice nada: no hay qué atender.
export const enLosQueDebia = (d, campo) => (d.checar.obligatorio === 'parte' ? `. En ${numero(d.por_atender[campo])} era obligatorio checar` : '')
export const distancia = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${numero(m)} m`)
export const fechaLarga = (f) => new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}T12:00:00Z`))

// "martes 17 de noviembre"
export const diaTexto = (f) => fechaLarga(f).replace(/,? de \d{4}$/, '').replace(',', '')

const dos = (n) => String(n).padStart(2, '0')
export const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const ultimo = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate()
export const periodos = (hoy = hoyMx()) => {
	const [a, m, d] = hoy.split('-').map(Number)
	const [aa, ma] = m === 1 ? [a - 1, 12] : [a, m - 1]
	const mes = (x, y, desde, hasta) => ({ desde: `${x}-${dos(y)}-${dos(desde)}`, hasta: `${x}-${dos(y)}-${dos(hasta)}` })
	return [
		{ clave: 'quincena', texto: 'Esta quincena', ...(d <= 15 ? mes(a, m, 1, 15) : mes(a, m, 16, ultimo(a, m))) },
		{ clave: 'quincena_anterior', texto: 'Quincena anterior', ...(d <= 15 ? mes(aa, ma, 16, ultimo(aa, ma)) : mes(a, m, 1, 15)) },
		{ clave: 'mes', texto: 'Este mes', ...mes(a, m, 1, ultimo(a, m)) },
		{ clave: 'mes_anterior', texto: 'Mes anterior', ...mes(aa, ma, 1, ultimo(aa, ma)) },
	]
}
export const periodoDe = (busqueda, porDefecto) => {
	const base = periodos().find((p) => p.clave === porDefecto)
	return { desde: busqueda.get('desde') || base.desde, hasta: busqueda.get('hasta') || base.hasta }
}

// Un error que llega como archivo trae su mensaje adentro.
export const mensajeDeArchivo = async (e, porDefecto) => {
	try {
		return JSON.parse(await e.response.data.text()).message || porDefecto
	} catch {
		return e?.response ? porDefecto : 'No hay conexión con el servidor, intenta de nuevo'
	}
}

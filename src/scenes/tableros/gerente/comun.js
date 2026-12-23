// S08-b Tablero de Gerente: formatos, meses, colores del semáforo y descarga de archivos.
import { pesos } from '../../../utils/dinero'

export { pesos }
export const numero = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(n))
export const plural = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`
export const pct = (v) => (v === null || v === undefined ? '—' : `${numero(v)}%`)
export const ALTO_INDICE = 44 // índice fijo de secciones; las secciones dejan ese margen al llevar a ellas
export const irASeccion = (id) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
export const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const pctDe = (parte, total) => (total ? Math.round((parte / total) * 1000) / 10 : null)
export const fecha = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
export const tnum = { fontFeatureSettings: '"tnum"' }
export const celda = { textAlign: 'right', whiteSpace: 'nowrap', ...tnum }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (m, conAnio = false) => (m ? `${MESES[Number(m.slice(5, 7)) - 1]}${conAnio ? ` de ${m.slice(0, 4)}` : ''}` : '')
// "del 9 al 30 de noviembre", "del 1 de octubre al 30 de noviembre"; el año solo si cambia en medio.
export const rangoTexto = (desde, hasta) => {
	const dia = (f) => Number(f.slice(8, 10))
	const otroAnio = desde.slice(0, 4) !== hasta.slice(0, 4)
	const fin = `${dia(hasta)} de ${nombreMes(hasta, otroAnio)}`
	if (desde === hasta) return `del ${fin}`
	return `del ${dia(desde)}${desde.slice(0, 7) === hasta.slice(0, 7) ? '' : ` de ${nombreMes(desde, otroAnio)}`} al ${fin}`
}
export const mesCorto = (m) => `${nombreMes(m).slice(0, 3)} ${m.slice(2, 4)}`
export const moverMes = (m, n) => {
	const total = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + n
	return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}
export const finDeMes = (m) => `${m}-${String(new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate()).padStart(2, '0')}`
export const nombrePeriodo = (p) => (p.meses === 1 ? nombreMes(p.mes_desde, true) : `${nombreMes(p.mes_desde, p.mes_desde.slice(0, 4) !== p.mes_hasta.slice(0, 4))} a ${nombreMes(p.mes_hasta, true)}`)

// a = { mes, corte, pedido }: el adeudo es el del último mes que se está viendo o, si no se ha cargado, el del último mes anterior que sí.
export const textoAdeudo = (a) => {
	if (!a) return ''
	if (!a.mes) return `No hay adeudo cargado de ${nombreMes(a.pedido, true)} ni de meses anteriores.`
	const falta = a.mes === a.pedido ? '' : ` (no hay de ${nombreMes(a.pedido, a.pedido.slice(0, 4) !== a.mes.slice(0, 4))})`
	return `Adeudo de ${nombreMes(a.mes, true)}${falta}${a.corte ? `, según el corte del ${fecha(a.corte)}` : ''}. No descuenta pagos.`
}

// Semáforo de la cartera: los colores, nombres y orden de Reportes › Semáforo de cuentas (sus colores con transparencia, ya sobre blanco). Siempre con
// nombre y número, nunca solo el color. tinta = texto legible sobre el color (AA: el más justo es el rojo, 4.75:1). frase = "472 que vencen en 7 días o menos". Los mismos nombres van en las descargas (servidor: TEXTO_COLOR).
const OSCURA = '#0F1B2D'
export const SEMAFORO = {
	negro: { hex: '#333333', tinta: '#FFFFFF', nombre: 'Negro', texto: 'Sin gestión', frase: 'sin gestión', explica: () => 'Nunca se les ha hecho ninguna acción.' },
	gris: { hex: '#C2C2C2', tinta: OSCURA, nombre: 'Gris', texto: 'Vencidas', frase: 'vencidas', explica: (dias) => `Ya pasaron los ${dias} días: si pagan, el pago ya no es válido.` },
	rojo: { hex: '#FF3333', tinta: OSCURA, nombre: 'Rojo', texto: 'Vence en 7 días o menos', frase: 'que vencen en 7 días o menos', explica: () => 'Les quedan 7 días o menos de gestión válida.' },
	naranja: { hex: '#FF9333', tinta: OSCURA, nombre: 'Naranja', texto: 'Vence en 8 a 14 días', frase: 'que vencen en 8 a 14 días', explica: () => 'Les quedan de 8 a 14 días de gestión válida.' },
	amarillo: { hex: '#FFF533', tinta: OSCURA, nombre: 'Amarillo', texto: 'En 15 a 21', frase: 'que vencen en 15 a 21 días', explica: () => 'Les quedan de 15 a 21 días de gestión válida.' },
	verde: { hex: '#4AFF33', tinta: OSCURA, nombre: 'Verde', texto: 'En 22 a 30', frase: 'que vencen en 22 a 30 días', explica: () => 'Les quedan de 22 a 30 días de gestión válida.' },
	azul: { hex: '#33D2FF', tinta: OSCURA, nombre: 'Azul', texto: 'Más de 30 días', frase: 'con más de 30 días', explica: () => 'Les quedan más de 30 días de gestión válida.' },
	blanco: { hex: '#FFFFFF', tinta: OSCURA, nombre: 'Blanco', texto: 'Visitada en la fecha', frase: 'visitadas en la fecha', explica: (dias, f, hoy) => `Visitadas ${f === hoy ? 'hoy' : `el ${fecha(f)}`}: ese día empieza su validez.` },
}
export const ORDEN_SEMAFORO = ['negro', 'gris', 'rojo', 'naranja', 'amarillo', 'verde', 'azul', 'blanco'] // el mismo del servidor
export const BORDE_SEMAFORO = '#50617A' // para que blanco, amarillo y verde se distingan del fondo
// El color que más se repite; si empatan, el más urgente.
const URGENCIA = ['rojo', 'naranja', 'amarillo', 'verde', 'gris', 'negro', 'azul', 'blanco']
export const colorDominante = (c) => URGENCIA.reduce((m, k) => (c[k] > c[m] ? k : m), URGENCIA[0])

// El nombre lo pone la pantalla: el navegador no deja leer el que manda el servidor cuando está en otro dominio.
export const guardarArchivo = ({ data }, nombre) => {
	const url = URL.createObjectURL(data)
	const a = document.createElement('a')
	a.href = url
	a.download = nombre
	a.click()
	setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export const errorDescarga = async (e) => {
	try { return JSON.parse(await e.response.data.text()).message } catch { return 'No se pudo descargar. Intenta de nuevo.' }
}

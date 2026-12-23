// S08-b Tablero de Gerente: formatos, meses, colores del semáforo y descarga de archivos.
import { pesos } from '../../../utils/dinero'

export { pesos }
export const numero = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(n))
export const plural = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`
export const pct = (v) => (v === null || v === undefined ? '—' : `${numero(v)}%`)
export const pctDe = (parte, total) => (total ? Math.round((parte / total) * 1000) / 10 : null)
export const fecha = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
export const tnum = { fontFeatureSettings: '"tnum"' }
export const celda = { textAlign: 'right', whiteSpace: 'nowrap', ...tnum }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (m, conAnio = false) => (m ? `${MESES[Number(m.slice(5, 7)) - 1]}${conAnio ? ` de ${m.slice(0, 4)}` : ''}` : '')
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

// Semáforo de la cartera. Siempre con su texto (nunca solo el color). Contrastes y daltonismo revisados: verde/ámbar ΔE 19.
export const SEMAFORO = {
	verde: { hex: '#1E7A47', texto: 'Vigente', plural: 'vigentes' },
	amarillo: { hex: '#E0A100', texto: 'Por vencer', plural: 'por vencer' },
	rojo: { hex: '#B42318', texto: 'Vencida', plural: 'vencidas' },
	gris: { hex: '#8A97AB', texto: 'Nunca visitada', plural: 'nunca visitadas' },
}
export const ORDEN_SEMAFORO = ['verde', 'amarillo', 'rojo', 'gris']
// La clave es la del servidor: hasta cuántos días le quedan a la visita, contando hoy.
export const SEMANAS = [
	{ clave: '7', texto: 'En 7 días', frase: 'vencen en los próximos 7 días' },
	{ clave: '14', texto: 'De 8 a 14 días', frase: 'vencen en 8 a 14 días' },
	{ clave: '21', texto: 'De 15 a 21 días', frase: 'vencen en 15 a 21 días' },
	{ clave: '30', texto: 'De 22 a 30 días', frase: 'vencen en 22 a 30 días' },
]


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

// S18 Fichas (beta), rediseño etapa 1: en qué va el mes y qué sigue. Aparte y sin dependencias para poder probarlo (tests/fichas-pasos.test.mjs).
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const miles = (n) => Number(n).toLocaleString('es-MX')
export const soloMes = (m) => MESES[Number(m.slice(5, 7)) - 1]
export const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const hoyEnMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
// "5 de noviembre", y el año solo si no es el de hoy.
export const diaDe = (cuando, hoy = hoyEnMexico()) => { const [a, m, d] = String(cuando).slice(0, 10).split('-'); return `${Number(d)} de ${MESES[Number(m) - 1]}${a === hoy.slice(0, 4) ? '' : ` de ${a}`}` }

export const PASOS = [['completar', 'Completar'], ['revisar', 'Revisar'], ['generar', 'Generar'], ['entregar', 'Entregar']]

// Con qué mes se abre: el último que ya terminó, tiene pagos y no se ha entregado. Solo se buscan los seis más recientes: uno más viejo ya no se va a hacer.
const RECIENTES = 6
export const mesInicial = (meses, hoy = hoyEnMexico()) => meses.slice(0, RECIENTES).find((m) => !m.entregado_en && m.mes < hoy.slice(0, 7))?.mes ?? meses[0]?.mes ?? null

// Las entregas de este mes que siguen contando, la más nueva primero.
export const vivas = (d) => d.entregas.filter((e) => e.estado !== 'cancelada')
export const seHace = (e) => ['generando', 'con_fallas'].includes(e.estado) // todavía no se cierra
// Las que ya se generaron: lo que falta es entregarlas al municipio y que las firme.
const hechas = (d) => vivas(d).filter((e) => !seHace(e))
const suma = (l, k) => l.reduce((s, e) => s + (e[k] ?? 0), 0)
const firmado = (d) => hechas(d).length > 0 && vivas(d).every((e) => !seHace(e) && e.estado === 'cerrada' && e.fichas > 0 && e.firmadas === e.fichas)
const falta = (n, que) => `${n === 1 ? 'Falta' : 'Faltan'} ${miles(n)} por ${que}`
const numeros = (d) => ({ faltan: d.conteos.incompletas.fichas, listas: d.conteos.listas.fichas, revisadas: d.conteos.listas.fichas - d.conteos.sin_revisar, ya: d.conteos.ya_entregadas.fichas })

// El primer paso que tiene algo pendiente. Con una entrega hecha, lo que sigue es entregarla y que la firmen; después, las fichas que hayan quedado fuera.
export const pasoQueSigue = (d) => {
	const { faltan, listas, revisadas } = numeros(d)
	const [e] = vivas(d)
	if (e && seHace(e)) return 'generar'
	if (e && !firmado(d)) return 'entregar'
	if (e && !faltan && !listas) return 'entregar' // todo entregado y firmado
	if (faltan) return 'completar'
	if (revisadas < listas) return 'revisar'
	return 'generar'
}

// Lo que dice cada paso debajo de su nombre, y si ya quedó.
export const estadoDePasos = (d) => {
	const { faltan, listas, revisadas } = numeros(d)
	const [e] = vivas(d)
	return {
		completar: { texto: faltan ? `${faltan === 1 ? 'Falta' : 'Faltan'} ${miles(faltan)}` : 'Nada pendiente', listo: !faltan },
		revisar: { texto: listas ? `Revisadas ${miles(revisadas)} de ${miles(listas)}` : 'Nada pendiente', listo: revisadas === listas },
		generar: { texto: !e ? 'Todavía no' : e.estado === 'con_fallas' ? 'Falta algo' : seHace(e) ? 'Generándose' : listas ? `${listas === 1 ? 'Falta' : 'Faltan'} ${miles(listas)}` : `Generadas el ${diaDe(e.cerrada_en ?? e.creado_en)}`, listo: Boolean(e) && !seHace(e) && !listas },
		entregar: alEntregar(d),
	}
}
const alEntregar = (d) => {
	const l = hechas(d)
	if (!l.length) return { texto: 'Todavía no', listo: false }
	if (l.some((e) => e.estado === 'reabierta')) return { texto: 'Abierta para corregirla', listo: false }
	const [fichas, entregadas, firmadas] = ['fichas', 'entregadas', 'firmadas'].map((k) => suma(l, k))
	return { texto: !entregadas ? 'Listas para entregar' : entregadas < fichas ? falta(fichas - entregadas, 'entregar') : firmadas < fichas ? falta(fichas - firmadas, 'firmar') : 'Terminado', listo: firmado(d) }
}
// En qué va una entrega, en la lista y al abrirla: [tipo de etiqueta, texto].
export const enQueVa = (e) => {
	if (e.estado === 'cancelada') return ['neutro', 'Cancelada']
	if (e.estado === 'reabierta') return ['advertencia', 'Abierta para corregirla']
	if (seHace(e)) return e.estado === 'con_fallas' ? ['advertencia', 'Preparándose, falta algo'] : ['info', 'Preparándose']
	if (!e.entregadas) return ['info', 'Generada, falta entregarla']
	if (e.entregadas < e.fichas) return ['advertencia', falta(e.fichas - e.entregadas, 'entregar')]
	return e.firmadas < e.fichas ? ['advertencia', `Entregada, ${falta(e.fichas - e.firmadas, 'firmar').toLowerCase()}`] : ['exito', 'Entregada y firmada']
}
// Al pedir que se reabra o se cancele: lo que el municipio ya tiene. null si todavía no la recibe.
export const yaLaRecibio = (e, hoy) => {
	if (!e.entregadas) return null
	const firmadas = e.firmadas ? ` y ${e.firmadas === 1 ? '1 ficha está firmada' : `${miles(e.firmadas)} fichas están firmadas`}` : ''
	return e.entregadas < e.fichas ? `El municipio ya recibió ${e.entregadas === 1 ? '1 ficha' : `${miles(e.entregadas)} fichas`}${firmadas}.` : `El municipio ya la recibió el ${diaDe(e.entregada_el, hoy)}${firmadas}.`
}
const quedoCompleto = (d) => { const n = suma(hechas(d), 'fichas'); return `${conMayuscula(soloMes(d.mes ?? hechas(d)[0].mes))} quedó completo: ${n === 1 ? '1 ficha entregada y firmada' : `${miles(n)} fichas entregadas y firmadas`}.` }
export const queSigue = (d) => {
	const { faltan, listas } = numeros(d)
	return {
		completar: faltan === 1 ? 'Sigue: completar la ficha a la que le falta algo.' : `Sigue: completar las ${miles(faltan)} fichas a las que les falta algo.`,
		revisar: 'Sigue: revisar cómo van a quedar las fichas.',
		generar: vivas(d).length ? 'Sigue: esperar a que se terminen de generar.' : listas === 1 ? 'Sigue: generar la ficha que está lista.' : `Sigue: generar las ${miles(listas)} fichas que están listas.`,
		entregar: firmado(d) ? quedoCompleto(d) : suma(hechas(d), 'entregadas') < suma(hechas(d), 'fichas') || hechas(d).some((e) => e.estado === 'reabierta') ? 'Sigue: entregar las fichas al municipio.' : 'Sigue: marcar las fichas que ya estén firmadas.',
	}[pasoQueSigue(d)]
}

// "Hay 232 fichas con pago válido, por $…": todas las del mes, también las que ya se generaron.
export const todasDelMes = (d) => {
	const { listas, incompletas, ya_entregadas: ya } = d.conteos
	return { fichas: listas.fichas + incompletas.fichas + ya.fichas, monto: Math.round((listas.monto + incompletas.monto + ya.monto) * 100) / 100, pendientes: listas.fichas + incompletas.fichas }
}

// Con qué se cuenta. procesos = nombres de los elegidos; todos = si son todos los del servicio.
const enDias = (n) => (n === 1 ? '1 día' : `${miles(n)} días`)
const lista = (l) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)
export const conQueSeCuenta = ({ dias, procesos, todos }) => `Cuentan los pagos hechos hasta ${enDias(dias)} después de ${todos ? 'la visita' : `una visita de ${lista(procesos)}`}.`

// Qué pasaría con otros días u otros procesos, antes de cambiarlos. ya = este mes tiene fichas generadas: solo se habla de las que faltan por generar.
export const queCambiaria = ({ antes, nueva, hoy, seria, pesos, ya = false }) => {
	const dias = nueva.dias !== antes.dias
	const procesos = nueva.procesos.join() !== antes.procesos.join()
	const con = dias && procesos ? `${enDias(nueva.dias)} y esos procesos` : dias ? enDias(nueva.dias) : 'esos procesos'
	const f = (n) => (n === 1 ? '1 ficha' : `${miles(n)} fichas`)
	if (ya) return `Con ${con} ${seria.fichas === 1 ? 'quedaría' : 'quedarían'} ${f(seria.fichas)} por generar, por ${pesos(seria.monto)}. Hoy ${hoy.fichas === 1 ? 'queda' : 'quedan'} ${miles(hoy.fichas)} por ${pesos(hoy.monto)}.`
	const es = hoy.fichas === 1 ? 'es' : 'son'
	return `Con ${con} ${seria.fichas === 1 ? 'sería' : 'serían'} ${f(seria.fichas)} por ${pesos(seria.monto)}. Hoy ${es} ${miles(hoy.fichas)} por ${pesos(hoy.monto)}.`
}

// Lo que hace falta en una ficha, y con qué botón se arregla. La ubicación va al final: primero las fotos.
export const accionDe = (falta) => {
	const fachada = falta.includes('fachada')
	const evidencia = falta.includes('evidencia')
	if (fachada && evidencia) return { texto: 'Agregar las fotos', que: 'foto', tipo: 'fachada' }
	if (fachada) return { texto: 'Agregar fachada', que: 'foto', tipo: 'fachada' }
	if (evidencia) return { texto: 'Agregar evidencia', que: 'foto', tipo: 'evidencia' }
	return falta.includes('ubicacion') ? { texto: 'Poner la ubicación', que: 'ubicacion' } : null
}
const COSAS = { fachada: 'foto de fachada', evidencia: 'foto de evidencia', ubicacion: 'ubicación de la visita' }
export const queLeFalta = (falta) => conMayuscula(lista(falta.map((x) => COSAS[x])))
export const EN_BLANCO = { sin_posicion: 'Posición del predio', sin_domicilio: 'Domicilio' }

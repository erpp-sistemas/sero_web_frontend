// S22-e: frases y orden de Operación › Desempeño (sin React, con pruebas en tests/desempeno.test.mjs). Las horas llegan como 'AAAA-MM-DDTHH:MM:SS' de México.
import { cuanto } from './hoy.js'

const numero = (n) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(n)
export const plural = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`
export const hora = (t) => (t ? String(t).slice(11, 16) : '')
export const porcentaje = (v) => (v === null || v === undefined ? 'Sin datos' : `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(v)}%`)
export const tiempoEnFrase = (seg) => (seg < 60 ? 'menos de un minuto' : cuanto(Math.round(seg / 60)))

const enUtc = (fecha, formato) => new Intl.DateTimeFormat('es-MX', { ...formato, timeZone: 'UTC' }).format(new Date(`${fecha}T12:00:00Z`))
const mayuscula = (t) => t.replace(/^./, (l) => l.toUpperCase())
// "Martes 10 de noviembre"
export const diaTexto = (fecha) => mayuscula(enUtc(fecha, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''))
// "1 al 18 de noviembre de 2026"
export const periodoTexto = (desde, hasta) => {
	const largo = (f, con) => enUtc(f, { day: 'numeric', ...(con ? { month: 'long', year: 'numeric' } : {}) })
	if (desde === hasta) return `El ${largo(desde, true)}`
	if (desde.slice(0, 7) === hasta.slice(0, 7)) return `Del ${largo(desde, false)} al ${largo(hasta, true)}`
	return `Del ${enUtc(desde, { day: 'numeric', month: 'long', ...(desde.slice(0, 4) === hasta.slice(0, 4) ? {} : { year: 'numeric' }) })} al ${largo(hasta, true)}`
}

export const distanciaEnPalabras = (m) => {
	if (m === null || m === undefined) return ''
	if (m >= 1000) return `unos ${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 }).format(m / 1000)} kilómetros`
	return m === 1 ? '1 metro' : `unos ${numero(m)} metros`
}

export const comparacionAnterior = (actual, anterior) => {
	if (!anterior) return 'En el periodo anterior no hubo visitas.'
	const v = Math.round(((actual - anterior) / anterior) * 100)
	if (v === 0) return `Casi igual que en el periodo anterior, que tuvo ${numero(anterior)}.`
	return `${numero(Math.abs(v))}% ${v > 0 ? 'más' : 'menos'} que en el periodo anterior, que tuvo ${numero(anterior)}.`
}

// "Hubo visitas en 11 de los 12 días de trabajo y en 2 que no lo eran." Los que no lo eran cuentan solo para quien salió.
export const diasConVisitasEnFrase = ({ dias_con_visitas: con, dias_habiles: de, dias_extra: extra }) => {
	const base = de === 0 ? 'No hubo días de trabajo en el periodo'
		: de === 1 ? `${con ? 'Hubo' : 'No hubo'} visitas en el único día de trabajo`
			: con === 0 ? `No hubo visitas en los ${numero(de)} días de trabajo`
				: `Hubo visitas en ${numero(con)} de los ${numero(de)} días de trabajo`
	if (!extra) return `${base}.`
	const fuera = plural(extra, 'día que no lo era', 'días que no lo eran')
	return de > 0 && con ? `${base} y en ${fuera}.` : `${base}. Hubo visitas en ${fuera}.`
}

export const visitasAlDia = (visitas, dias) => (dias > 1 ? `unas ${numero(visitas / dias)} al día` : '')

export const ritmoCorto = (g) => {
	if (!g.gestiones) return 'No hizo visitas.'
	if (g.prom_entre_seg === null || g.prom_entre_seg === undefined) return 'Nunca hizo dos visitas el mismo día.'
	return `Tarda ${tiempoEnFrase(g.prom_entre_seg)} entre visitas.`
}
export const esperasTexto = (n) => `${plural(n, 'espera', 'esperas')} de más de 45 minutos`

export const jornadaEnFrase = (horas) =>
	horas === null || horas === undefined ? '' : `Entre su primera y su última visita pasan ${cuanto(Math.round(horas * 60))}${horas ? ', en promedio' : ''}.`

// "¿Con quién hay que hablar?": primero quien tiene más visitas con problema; luego, más días sin checar.
const deVisitas = (g) => g.motivos.filter((m) => m.clave !== 'checada').reduce((s, m) => s + m.casos, 0)
const deChecada = (g) => g.motivos.find((m) => m.clave === 'checada')?.casos ?? 0
export const conQuienHablar = (gestores) => gestores
	.filter((g) => g.motivos?.length)
	.sort((a, b) => deVisitas(b) - deVisitas(a) || deChecada(b) - deChecada(a) || a.nombre.localeCompare(b.nombre, 'es'))

// Los casos de cada problema: título del panel, cómo se dice cada día y qué filtro del detalle del día los enseña.
export const TIPOS_CASO = {
	incompletas: { titulo: 'Visitas incompletas', filtro: 'incompletas', dia: (c) => `${plural(c.n, 'visita incompleta', 'visitas incompletas')}.` },
	sin_ubicacion: { titulo: 'Visitas sin ubicación', filtro: 'sin_ubicacion', dia: (c) => `${plural(c.n, 'visita', 'visitas')} sin ubicación.` },
	sin_fachada: { titulo: 'Predios encontrados sin foto de fachada', filtro: 'sin_fachada', dia: (c) => `${plural(c.n, 'visita', 'visitas')} sin foto de fachada.` },
	sin_evidencia: { titulo: 'Visitas sin foto de evidencia', filtro: 'sin_evidencia', dia: (c) => `${plural(c.n, 'visita', 'visitas')} sin foto de evidencia.` },
	checada: { titulo: 'Días sin checar entrada', dia: (c) => (c.hizo_visitas ? 'No checó entrada, pero sí hizo visitas.' : 'No checó entrada ni hizo visitas.') },
	bateria: { titulo: 'Días que terminó con poca batería', dia: (c) => `Terminó con ${c.n}% de batería.` },
}
export const totalCasos = (casos, tipo) => (tipo === 'checada' || tipo === 'bateria' ? casos.length : casos.reduce((s, c) => s + c.n, 0))

export const fraseEspera = (e) => `Dejó de visitar a las ${hora(e.desde)} y volvió a las ${hora(e.hasta)} (${tiempoEnFrase(e.segundos)}).`
// Lo que hay que saber de una espera: si checó comida a esa hora y si la hora se tomó de la foto.
export const notasEspera = (e) => {
	const notas = []
	const c = e.comida
	if (c?.inicio && c?.fin) notas.push(`Checó comida de las ${hora(c.inicio)} a las ${hora(c.fin)}.`)
	else if (c?.inicio) notas.push(`Checó que salía a comer a las ${hora(c.inicio)}.`)
	else if (c?.fin) notas.push(`Checó que regresó de comer a las ${hora(c.fin)}.`)
	for (const v of [e.antes, e.despues]) {
		if (v.guardada) notas.push(`La visita de las ${hora(v.hora)} se guardó a las ${hora(v.guardada)}, pero su foto es de las ${hora(v.hora)}: se usa la de la foto.`)
	}
	return notas
}

// Títulos de las gráficas: la conclusión.
export const conclusionPorDia = (porDia) => {
	const con = porDia.filter((d) => d.gestiones > 0)
	if (!con.length) return 'No hubo visitas en el periodo'
	const mayor = con.reduce((a, b) => (b.gestiones > a.gestiones ? b : a))
	const menor = con.reduce((a, b) => (b.gestiones < a.gestiones ? b : a))
	if (con.length === 1) return `Todas las visitas fueron el ${diaTexto(mayor.fecha).toLowerCase()}`
	return `El día con más visitas tuvo ${numero(mayor.gestiones)} y el de menos, ${numero(menor.gestiones)}`
}
export const conclusionDistribucion = (lista, que) => {
	const total = lista.reduce((s, x) => s + x.n, 0)
	if (!total) return `No hay ${que} anotado en el periodo`
	const parte = Math.round((lista[0].n / total) * 100)
	return `El ${que} más anotado fue "${lista[0].valor}": ${parte}% de las veces`
}

// Detalle de una persona: sus cifras del periodo desde sus días (mismas fórmulas que la tabla de Desempeño).
export const resumenDeDias = (dias) => {
	const con = dias.filter((d) => d.visitas > 0)
	const suma = (campo) => con.reduce((s, d) => s + (d[campo] ?? 0), 0)
	const visitas = suma('visitas')
	const cerradas = suma('completas') + suma('incompletas')
	const horas = con.map((d) => d.minutos_entre_primera_ultima).filter((m) => m !== null && m !== undefined)
	return {
		dias_trabajados: con.length,
		gestiones: visitas,
		completas: suma('completas'),
		incompletas: suma('incompletas'),
		por_sincronizar: suma('por_sincronizar'),
		localizados: suma('localizados'),
		pct_completas: cerradas ? Math.round((suma('completas') / cerradas) * 1000) / 10 : null,
		huecos_45: suma('esperas'),
		horas_movidas: suma('horas_movidas'),
		prom_entre_seg: visitas && con.some((d) => d.prom_entre_seg !== null) ? Math.round(con.reduce((s, d) => s + (d.prom_entre_seg ?? 0) * d.visitas, 0) / visitas) : null,
		horas_promedio: horas.length ? Math.round((horas.reduce((s, m) => s + m, 0) / horas.length / 60) * 10) / 10 : null,
		incompletas_por_dia: con.filter((d) => d.incompletas > 0).map((d) => ({ fecha: d.fecha, n: d.incompletas })),
	}
}

export const bateriaDeDias = (dias) => {
	const conLectura = dias.filter((d) => d.visitas > 0 && d.bateria_ultima !== null && d.bateria_ultima !== undefined)
	return { conLectura: conLectura.length, bajos: conLectura.filter((d) => d.bateria_ultima < 20).map((d) => ({ fecha: d.fecha, n: d.bateria_ultima })) }
}

// Lo que se abre al tocar un día: entrada y salida contra las visitas, ritmo y batería, en frases.
export const frasesDelDia = (d) => {
	const frases = []
	const lugar = (m, de) => (m === null || m === undefined ? '' : `, a ${distanciaEnPalabras(m)} de donde ${de}`)
	const min = d.minutos_entrada_primera
	if (d.entrada && min !== null && min !== undefined) {
		frases.push(`Su primera visita fue ${cuanto(Math.abs(min))} ${min < 0 ? 'antes' : 'después'} de checar entrada${lugar(d.metros_entrada_primera, 'checó')}.`)
	}
	const fin = d.minutos_ultima_salida
	if (d.salida && fin !== null && fin !== undefined) {
		frases.push(fin < 0
			? `Siguió visitando ${cuanto(-fin)} después de checar salida${lugar(d.metros_ultima_salida, 'checó')}.`
			: `Checó salida ${cuanto(fin)} después de su última visita${lugar(d.metros_ultima_salida, 'la hizo')}.`)
	}
	if (d.prom_entre_seg !== null && d.prom_entre_seg !== undefined) frases.push(`Tardó ${tiempoEnFrase(d.prom_entre_seg)} entre visitas; la espera más larga fue de ${tiempoEnFrase(d.max_entre_seg)}.`)
	if (d.bateria_primera !== null && d.bateria_primera !== undefined && d.bateria_ultima !== null && d.bateria_ultima !== undefined) {
		frases.push(`El teléfono tenía ${d.bateria_primera}% de batería en la primera visita y ${d.bateria_ultima}% en la última.`)
	}
	if (d.visitas > 0) frases.push(`En ${plural(d.localizados, 'visita', 'visitas')} encontró el predio y en ${numero(d.visitas - d.localizados)} no.`)
	if (d.por_sincronizar > 0) frases.push(`${plural(d.por_sincronizar, 'visita todavía espera', 'visitas todavía esperan')} sus fotos.`)
	if (d.horas_movidas > 0) frases.push(`${plural(d.horas_movidas, 'visita se guardó', 'visitas se guardaron')} horas después de su foto: se cuenta con la hora de la foto.`)
	return frases
}

// "Checó entrada 8 de los 11 días que trabajó", sin "1 de los 1 día". final: "trabajó" o "le tocaba".
export const checadaEnFrase = (cumplio, de, final) => {
	if (de === 1) return `${cumplio ? 'Checó' : 'No checó'} entrada el día que ${final}`
	if (!cumplio) return `No checó entrada ninguno de los ${numero(de)} días que ${final}`
	return `Checó entrada ${numero(cumplio)} de los ${numero(de)} días que ${final}`
}

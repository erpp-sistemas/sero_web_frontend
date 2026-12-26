// S20: fechas de Mi cuenta. El servidor las manda en hora de México, 'AAAA-MM-DDTHH:MM:SS': aquí no se convierte nada (regla 11).
import { hoyMx } from '../usuarios/componentes/utilidades'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const enUtc = (dia) => new Date(`${dia}T12:00:00Z`)
const diferencia = (hoy, dia) => Math.round((enUtc(hoy) - enUtc(dia)) / 86400000)

export const horaDe = (cuando) => cuando.slice(11, 16)
export const nombreDia = (dia, hoy = hoyMx()) => {
	const d = diferencia(hoy, dia)
	if (d === 0) return 'Hoy'
	if (d === 1) return 'Ayer'
	const f = enUtc(dia)
	return `${DIAS[f.getUTCDay()][0].toUpperCase()}${DIAS[f.getUTCDay()].slice(1)} ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}${dia.slice(0, 4) === hoy.slice(0, 4) ? '' : ` de ${dia.slice(0, 4)}`}`
}
export const diaYHora = (cuando, hoy = hoyMx()) => {
	const dia = nombreDia(cuando.slice(0, 10), hoy)
	return `${/^(Hoy|Ayer)$/.test(dia) ? dia.toLowerCase() : `el ${dia[0].toLowerCase()}${dia.slice(1)}`} a las ${horaDe(cuando)}`
}
export const porDia = (filas) => {
	const grupos = []
	for (const f of filas) {
		const dia = f.cuando.slice(0, 10)
		if (grupos.at(-1)?.dia !== dia) grupos.push({ dia, filas: [] })
		grupos.at(-1).filas.push(f)
	}
	return grupos
}

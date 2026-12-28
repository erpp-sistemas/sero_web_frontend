// S22-f: "Tu día" en frases ("Octubre tuvo 11% menos que septiembre"), sin símbolos.
import { mayuscula, nombreMes, numero, pct, plural } from '../tableros/gerente/comun.js'

// a, b y c
export const unir = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)

// Cómo está el equipo, sin los grupos que están en cero. enCurso = el día todavía no termina.
export const fraseGente = ({ enCurso, inhabil, indicadores: i, aunNoEntran = 0 }) => {
	const n = (cuantos, uno, varios) => (cuantos ? `${numero(cuantos)} ${cuantos === 1 ? uno : varios}` : null)
	const partes = enCurso
		? [
			`${numero(i.trabajando)} ${i.trabajando === 1 ? 'está' : 'están'} trabajando`,
			...(inhabil ? [] : [n(i.sin_entrada, 'no ha marcado entrada', 'no han marcado entrada'), n(i.sin_visitas, 'todavía no hace visitas', 'todavía no hacen visitas'), n(i.sin_actividad, 'no tiene actividad', 'no tienen actividad'), n(aunNoEntran, 'aún no entra', 'aún no entran')]),
		]
		: [`${numero(i.trabajaron)} ${i.trabajaron === 1 ? 'trabajó' : 'trabajaron'}`, n(i.no_trabajaron, 'no trabajó', 'no trabajaron')]
	return `De ${plural(i.asignados, 'gestor', 'gestores')}, ${unir(partes.filter(Boolean))}.`
}

export const fraseVisitas = ({ enCurso, indicadores: i }) => {
	const cuantas = `${enCurso ? 'Llevan' : 'Hicieron'} ${plural(i.visitas, 'visita', 'visitas')}`
	return i.pct_completas === null || !i.visitas ? `${cuantas}.` : `${cuantas} y el ${pct(i.pct_completas)} ${enCurso ? 'están' : 'quedaron'} completas.`
}

// "Octubre tuvo 11% menos que septiembre." contra = el periodo anterior en palabras; si termina en "al mismo día", el mes todavía va corriendo.
export const fraseComparacion = ({ mes, monto, anterior, contra }) => {
	if (!anterior) return `Sin pagos en ${contra} para comparar.`
	const v = Math.round(((monto - anterior) / anterior) * 100)
	const tuvo = `${mayuscula(nombreMes(mes))} ${contra.endsWith('al mismo día') ? 'lleva' : 'tuvo'}`
	return v === 0 ? `${tuvo} lo mismo que ${contra}.` : `${tuvo} ${numero(Math.abs(v))}% ${v > 0 ? 'más' : 'menos'} que ${contra}.`
}

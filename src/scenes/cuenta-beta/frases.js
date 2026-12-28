// S22-g: las frases de Información de la cuenta (sin React, con pruebas en tests/cuenta-frases.test.mjs).
const numero = (n) => new Intl.NumberFormat('es-MX').format(n)
const dias = (n) => `${numero(n)} ${n === 1 ? 'día' : 'días'}`

// Por qué un pago no cuenta (los mismos casos que Pagos válidos).
const RAZONES = {
	sin_gestion: () => 'no hubo visita antes',
	posterior: () => 'la visita fue después',
	fuera_de_rango: (n) => `la visita fue más de ${dias(n)} antes`,
	periodo_no_valido: () => 'el periodo pagado no trae año',
	no_cartera: () => 'la cuenta no está en el padrón',
}

// x = { total, validos, dias, pagos: [{ estado }] } de la sección de pagos.
export const frasePagos = ({ total, validos, dias: n, pagos = [] }) => {
	const conDias = `con ${dias(n)} de validez`
	const noCuentan = pagos.filter((p) => p.estado in RAZONES)
	const razon = noCuentan.length && noCuentan.every((p) => p.estado === noCuentan[0].estado) ? RAZONES[noCuentan[0].estado](n) : null
	if (total === 1) return validos ? `Tiene 1 pago y cuenta, ${conDias}` : `Tiene 1 pago y no cuenta${razon ? `: ${razon}` : `, ${conDias}`}`
	if (validos === total) return `Tiene ${numero(total)} pagos y todos cuentan, ${conDias}`
	if (!validos) return `Tiene ${numero(total)} pagos y ninguno cuenta${razon ? `: ${razon}` : `, ${conDias}`}`
	return `De sus ${numero(total)} pagos ${validos === 1 ? 'cuenta 1' : `cuentan ${numero(validos)}`}, ${conDias}`
}

// Varios datos sueltos como frases seguidas: sin vacíos y sin puntos dobles.
export const enFrases = (partes) => partes.filter(Boolean).map((t) => String(t).trim().replace(/\.$/, '')).join('. ')

// Lo que dice Fichas (beta) cuando no hay nada que hacer. No son errores. Aparte y sin dependencias para poder probarlo.
const deLugar = (l) => `${l.servicio} de ${l.plaza}`

// lugares = [{ plaza, servicio }]: donde Fichas sí funciona hoy.
export const dondeFunciona = (lugares) => {
	if (!lugares?.length) return ''
	if (lugares.length === 1) return `Por ahora solo funciona con ${deLugar(lugares[0])}. Para usarla, elige esa plaza y ese servicio en el menú.`
	const con = lugares.map((l) => `con ${deLugar(l)}`)
	return `Por ahora funciona ${con.slice(0, -1).join(', ')} y ${con.at(-1)}. Para usarla, elige una de esas en el menú.`
}

// Un mes con pagos cargados en el que ninguno es válido.
export const sinPagosValidos = (pagos, dias) => {
	const plazo = dias === 1 ? 'de 1 día' : `de los ${dias} días`
	const inicio = pagos === 1 ? `Hay 1 pago cargado de ese mes, pero no llegó dentro ${plazo}` : `Hay ${pagos.toLocaleString('es-MX')} pagos cargados de ese mes, pero ninguno llegó dentro ${plazo}`
	return `${inicio} después de una visita de los procesos elegidos. Puedes cambiar los días o los procesos arriba.`
}

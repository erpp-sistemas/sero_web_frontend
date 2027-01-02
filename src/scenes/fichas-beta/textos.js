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
// puede: quien lo lee puede cambiar los días y los procesos del mes.
export const sinPagosValidos = (pagos, dias, puede = true) => {
	const plazo = dias === 1 ? 'de 1 día' : `de los ${dias} días`
	const inicio = pagos === 1 ? `Hay 1 pago cargado de ese mes, pero no llegó dentro ${plazo}` : `Hay ${pagos.toLocaleString('es-MX')} pagos cargados de ese mes, pero ninguno llegó dentro ${plazo}`
	return `${inicio} después de una visita de los procesos elegidos.${puede ? ' Puedes cambiar los días o los procesos arriba.' : ''}`
}

// Las opciones de un formato, en frases. op = null: el diseño de siempre, que no tiene opciones. servidor: la letra de calidad que usa el servidor.
const CALIDAD = { A: 'alta', B: 'ligera', C: 'media' }
const LADO = { izquierda: 'a la izquierda', derecha: 'a la derecha' }
const unaFirma = (f) => `${f.nombre}, ${f.puesto}, ${LADO[f.lado]}`
export const frasesDeFormato = (op, servidor) => {
	if (!op) return ['Es la ficha de siempre.', 'Si una cuenta tiene varios pagos, todos llevan el periodo del primero.']
	const frases = [
		op.firmas.length === 0 ? 'No lleva firmas.' : op.firmas.length === 1 ? `Lleva una firma: ${unaFirma(op.firmas[0])}.` : `Lleva dos firmas: ${op.firmas.map(unaFirma).join('; y ')}.`,
		{ pago: 'Cada pago sale en su renglón.', dia: 'Los pagos del mismo día salen en un solo renglón, con la suma.', uno: 'Todos los pagos salen en un solo renglón, con la suma.' }[op.renglones],
		{ completa: 'La descripción del pago sale completa.', conceptos: 'La descripción del pago sale sin repetir conceptos.', no: 'No sale la descripción del pago.' }[op.descripcion],
		op.total ? 'Sale el total pagado.' : 'No sale el total pagado.',
		op.valor_catastral ? 'Sale el valor catastral.' : 'No sale el valor catastral.',
		`Arriba dice “${op.empresa}” y “${op.titulo}”.`,
	]
	const pie = [op.pie, op.pagina].filter(Boolean).map((t) => `“${t}”`)
	frases.push(pie.length ? `Abajo dice ${pie.join(' y ')}.` : 'Abajo no lleva texto propio.')
	frases.push(op.calidad ? `Las fotos salen en calidad ${CALIDAD[op.calidad]}.` : `Las fotos salen con la calidad del servidor, que hoy es ${CALIDAD[servidor]}.`)
	return frases
}
// Qué le falta al formulario antes de guardar. '' = nada.
export const faltaEnFormato = ({ opciones, motivo }) => {
	if (opciones.firmas.some((f) => !f.nombre.trim() || !f.puesto.trim())) return 'Escribe el nombre y el puesto de cada firma.'
	if (opciones.firmas.length === 2 && opciones.firmas[0].lado === opciones.firmas[1].lado) return 'Las dos firmas no pueden ir del mismo lado.'
	if (!opciones.empresa.trim() || !opciones.titulo.trim()) return 'Escribe el nombre de la empresa y el título de la ficha.'
	return motivo.trim().length < 5 ? 'Escribe por qué cambia.' : ''
}

// Comparar con el sistema anterior: con qué se compara cada mes o por qué no se puede. Las entregas de antes sí guardaron sus datos (registros_paquete): cuando
// no hay con qué comparar es porque el mes no se entregó allá. entregado_en: 'actual' (Fichas actual), 'aqui' (esta pantalla) o null (ninguna entrega en SERO).
export const conQueSeCompara = (entregado_en) => (entregado_en === 'actual' ? 'Entregado con el sistema anterior'
	: entregado_en === 'aqui' ? 'Se entregó con esta pantalla, no con el sistema anterior, así que no hay con qué comparar.'
		: 'En SERO todavía no hay una entrega de este mes, así que no hay con qué comparar.')

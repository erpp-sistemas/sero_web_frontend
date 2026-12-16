// S05-H5.18-c Plantilla de carga masiva de posiciones que se entiende sola (igual a la que baja el servidor en "Descargar
// plantilla completa"; esta sirve para "Descargar esta lista" de las otras pestañas):
//  - Columnas VACÍAS para llenar, con encabezado verde y la franja "LLENA ESTO": Latitud nueva, Longitud nueva, Usar sugerencia
//    (Sí/No, con lista), Motivo (con lista del catálogo) y Comentario.
//  - Columnas grises "Solo referencia": cuenta, domicilio, colonia, posición actual, tiene posición, posición sugerida, de dónde
//    sale y metros. Se pueden dejar o borrar (menos la cuenta).
//  - Regla: se aplica la fila si trae Latitud y Longitud nuevas, o "Usar sugerencia = Sí"; si trae las dos cosas gana lo escrito.
//  - Hoja "Instrucciones" con 4 pasos y un ejemplo de fila llena.
export const COLUMNAS_PLANTILLA = [
	{ key: 'cuenta', header: 'Cuenta', width: 16, llena: false },
	{ key: 'domicilio', header: 'Domicilio', width: 36, llena: false },
	{ key: 'colonia', header: 'Colonia', width: 26, llena: false },
	{ key: 'latitud_nueva', header: 'Latitud nueva', width: 15, llena: true },
	{ key: 'longitud_nueva', header: 'Longitud nueva', width: 15, llena: true },
	{ key: 'usar_sugerencia', header: 'Usar sugerencia', width: 16, llena: true },
	{ key: 'motivo', header: 'Motivo', width: 38, llena: true },
	{ key: 'comentario', header: 'Comentario', width: 30, llena: true },
	{ key: 'posicion_actual', header: 'Posición actual', width: 26, llena: false },
	{ key: 'tiene_posicion', header: 'Tiene posición', width: 13, llena: false },
	{ key: 'posicion_sugerida', header: 'Posición sugerida', width: 26, llena: false },
	{ key: 'de_donde', header: 'De dónde sale', width: 60, llena: false },
	{ key: 'metros', header: 'Metros a la sugerida', width: 14, llena: false },
]

const VERDE = { fuerte: 'FF2E7D32', suave: 'FFD8F0DC', campo: 'FFF3FBF4' }
const GRIS = { fuerte: 'FF5F6B7A', suave: 'FFE5E9EF' }
const relleno = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })

export const filaPlantilla = (f) => ({
	cuenta: f.cuenta,
	domicilio: f.domicilio ?? '',
	colonia: f.colonia ?? '',
	latitud_nueva: '',
	longitud_nueva: '',
	usar_sugerencia: '',
	motivo: '',
	comentario: '',
	posicion_actual: f.posicion ? `${f.posicion.latitud}, ${f.posicion.longitud}` : '',
	tiene_posicion: f.posicion ? 'Sí' : 'No',
	posicion_sugerida: f.sugerencia ? `${f.sugerencia.latitud}, ${f.sugerencia.longitud}` : '',
	de_donde: f.sugerencia ? `${f.sugerencia.texto_origen ?? f.sugerencia.origen_texto ?? ''}${f.sugerencia.detalle_origen ? `. ${f.sugerencia.detalle_origen}` : ''}` : '',
	metros: f.sugerencia?.metros ?? '',
})

const INSTRUCCIONES = [
	['Cómo llenar esta plantilla', 'titulo'],
	['1. Busca la cuenta. Las columnas grises ("Solo referencia") te dicen dónde está hoy y qué sugieren las visitas.', 'paso'],
	['2. En las columnas verdes ("LLENA ESTO") escribe solo en las cuentas que quieras cambiar: la Latitud nueva y la Longitud nueva, o elige "Sí" en Usar sugerencia.', 'paso'],
	['3. Elige el Motivo de la lista. Si eliges "Otro", escribe un comentario.', 'paso'],
	['4. Guarda el archivo y súbelo en Posiciones de predios › Carga masiva. Primero verás una vista previa de lo que se hará con cada fila; nada cambia hasta que presiones Aplicar.', 'paso'],
	['', 'vacio'],
	['Reglas', 'subtitulo'],
	['• Se aplica la fila si trae Latitud y Longitud nuevas, o "Usar sugerencia = Sí". Las demás se ignoran: puedes dejarlas o borrar sus filas.', 'regla'],
	['• Si trae las dos cosas, gana la Latitud y Longitud que escribiste.', 'regla'],
	['• La posición sugerida sale de una visita con el predio localizado, con fotos de fachada y de evidencia y ubicación. Si no eliges Motivo con "Usar sugerencia", se anota "Coincide con visitas completas (sugerencia)".', 'regla'],
	['• Las columnas grises no afectan: puedes dejarlas o borrarlas. No borres la columna Cuenta ni los encabezados verdes.', 'regla'],
	['• Escribe las coordenadas con punto decimal (por ejemplo 19.702345 y -101.192345).', 'regla'],
	['', 'vacio'],
	['Ejemplos de filas llenas', 'subtitulo'],
]
const linea = { style: 'thin', color: { argb: 'FFC9D6E8' } }

// motivos: [{ clave, texto }] del catálogo de la pantalla.
export const descargarPlantilla = async (filas, nombre, motivos = []) => {
	const { default: ExcelJS } = await import('exceljs')
	const libro = new ExcelJS.Workbook()
	const hoja = libro.addWorksheet('Posiciones', { views: [{ state: 'frozen', xSplit: 1, ySplit: 2 }] })
	const listas = libro.addWorksheet('Listas', { state: 'hidden' })
	const textosMotivos = motivos.map((m) => m.texto)
	hoja.columns = COLUMNAS_PLANTILLA.map((c) => ({ key: c.key, width: c.width, ...(c.llena ? { style: { fill: relleno(VERDE.campo) } } : {}) }))
	// Renglón 1: franjas de grupo. Renglón 2: nombre de cada columna.
	const grupo = hoja.addRow([])
	hoja.mergeCells('A1:C1')
	hoja.mergeCells('D1:H1')
	hoja.mergeCells('I1:M1')
	;[[1, 'Solo referencia · no borres la cuenta', false], [4, 'LLENA ESTO', true], [9, 'Solo referencia', false]].forEach(([col, texto, llena]) => {
		const c = grupo.getCell(col)
		c.value = texto
		c.fill = relleno(llena ? VERDE.fuerte : GRIS.fuerte)
		c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
		c.alignment = { horizontal: 'center', vertical: 'middle' }
	})
	grupo.height = 22
	const nombres = hoja.addRow(COLUMNAS_PLANTILLA.map((c) => c.header))
	COLUMNAS_PLANTILLA.forEach((col, k) => {
		const c = nombres.getCell(k + 1)
		c.fill = relleno(col.llena ? VERDE.suave : GRIS.suave)
		c.font = { bold: true, color: { argb: col.llena ? 'FF1B3A1E' : 'FF2B3440' } }
		c.alignment = { vertical: 'middle', wrapText: true }
	})
	nombres.height = 24
	filas.forEach((f) => hoja.addRow(filaPlantilla(f)))
	const ultima = Math.max(filas.length + 2, 60002)
	hoja.dataValidations.add(`F3:F${ultima}`, { type: 'list', allowBlank: true, formulae: ['"Sí,No"'], showErrorMessage: true, errorTitle: 'Usar sugerencia', error: 'Elige Sí o No.' })
	if (textosMotivos.length) {
		textosMotivos.forEach((m) => listas.addRow([m]))
		hoja.dataValidations.add(`G3:G${ultima}`, { type: 'list', allowBlank: true, formulae: [`Listas!$A$1:$A$${textosMotivos.length}`], showErrorMessage: true, errorTitle: 'Motivo', error: 'Elige un motivo de la lista.' })
	}

	const ins = libro.addWorksheet('Instrucciones', { views: [{ showGridLines: false }] })
	ins.columns = [{ width: 16 }, { width: 16 }, { width: 16 }, { width: 18 }, { width: 50 }, { width: 32 }]
	for (const [texto, tipo] of INSTRUCCIONES) {
		const fila = ins.addRow([texto])
		const c = fila.getCell(1)
		if (tipo !== 'vacio') ins.mergeCells(`A${fila.number}:F${fila.number}`)
		c.alignment = { wrapText: true, vertical: 'top' }
		if (tipo === 'titulo') { c.font = { bold: true, size: 16, color: { argb: 'FF0F2340' } }; fila.height = 26 }
		else if (tipo === 'subtitulo') c.font = { bold: true, size: 12, color: { argb: 'FF0F2340' } }
		else if (tipo !== 'vacio') { c.font = { size: 11 }; fila.height = texto.length > 120 ? 48 : texto.length > 60 ? 32 : 20 }
	}
	const ejemplos = [
		['Cuenta', 'Latitud nueva', 'Longitud nueva', 'Usar sugerencia', 'Motivo', 'Comentario'],
		['101-1-338080', 19.702345, -101.192345, '', textosMotivos.find((t) => /mapa/i.test(t)) ?? 'Verificada en mapa o imagen satelital', 'Se movió a la casa correcta'],
		['101-1-338081', '', '', 'Sí', textosMotivos.find((t) => /sugerencia/i.test(t)) ?? 'Coincide con visitas completas (sugerencia)', ''],
	]
	ejemplos.forEach((valores, k) => {
		const fila = ins.addRow(valores)
		valores.forEach((_, i) => {
			const c = fila.getCell(i + 1)
			c.border = { top: linea, left: linea, bottom: linea, right: linea }
			c.alignment = { wrapText: true, vertical: 'top' }
			if (k === 0) { c.font = { bold: true, color: { argb: 'FF1B3A1E' } }; c.fill = relleno(VERDE.suave) }
		})
	})

	const buffer = await libro.xlsx.writeBuffer()
	const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
	const a = document.createElement('a')
	a.href = url
	a.download = `${nombre}.xlsx`
	a.click()
	URL.revokeObjectURL(url)
}

// S05-H5.14 Plantilla de carga masiva de posiciones: las mismas columnas que la descarga "Padrón con coordenadas"
// (sección 5.2 del plan). Las cinco primeras son las que lee la carga; las demás son de ayuda y se ignoran al subir.
export const COLUMNAS_PLANTILLA = [
	{ header: 'cuenta', key: 'cuenta', width: 16 },
	{ header: 'latitud', key: 'latitud', width: 13 },
	{ header: 'longitud', key: 'longitud', width: 13 },
	{ header: 'motivo', key: 'motivo', width: 18 },
	{ header: 'comentario', key: 'comentario', width: 30 },
	{ header: 'tiene_posicion', key: 'tiene_posicion', width: 14 },
	{ header: 'posicion_compartida', key: 'posicion_compartida', width: 18 },
	{ header: 'domicilio', key: 'domicilio', width: 50 },
	{ header: 'colonia', key: 'colonia', width: 30 },
	{ header: 'codigo_postal', key: 'codigo_postal', width: 13 },
	{ header: 'sugerida_latitud', key: 'sugerida_latitud', width: 16 },
	{ header: 'sugerida_longitud', key: 'sugerida_longitud', width: 16 },
	{ header: 'sugerida_origen', key: 'sugerida_origen', width: 24 },
	{ header: 'sugerida_verificada', key: 'sugerida_verificada', width: 18 },
	{ header: 'metros_a_sugerida', key: 'metros_a_sugerida', width: 17 },
]

export const filaPlantilla = (f) => ({
	cuenta: f.cuenta,
	latitud: f.posicion?.latitud ?? '',
	longitud: f.posicion?.longitud ?? '',
	motivo: '',
	comentario: '',
	tiene_posicion: f.posicion ? 'Sí' : 'No',
	posicion_compartida: f.posicion ? f.cuentas_en_el_punto : '',
	domicilio: f.domicilio ?? '',
	colonia: f.colonia ?? '',
	codigo_postal: f.codigo_postal ?? '',
	sugerida_latitud: f.sugerencia?.latitud ?? '',
	sugerida_longitud: f.sugerencia?.longitud ?? '',
	sugerida_origen: f.sugerencia?.origen_texto ?? '',
	sugerida_verificada: f.sugerencia ? (f.sugerencia.verificada ? 'Sí' : 'No') : '',
	metros_a_sugerida: f.sugerencia?.metros ?? '',
})

export const descargarPlantilla = async (filas, nombre) => {
	const { default: ExcelJS } = await import('exceljs')
	const libro = new ExcelJS.Workbook()
	const hoja = libro.addWorksheet('Posiciones', { views: [{ state: 'frozen', ySplit: 1 }] })
	hoja.columns = COLUMNAS_PLANTILLA
	filas.forEach((f) => hoja.addRow(filaPlantilla(f)))
	hoja.getRow(1).font = { bold: true }
	const buffer = await libro.xlsx.writeBuffer()
	const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
	const a = document.createElement('a')
	a.href = url
	a.download = `${nombre}.xlsx`
	a.click()
	URL.revokeObjectURL(url)
}

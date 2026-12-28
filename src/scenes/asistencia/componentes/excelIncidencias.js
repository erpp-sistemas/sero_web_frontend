// S22-b: el Excel de lo que se está viendo en Incidencias. Las fechas van como fecha de verdad, para poder ordenarlas.
import { ESTADO_INCIDENCIA, cuando } from './utilidades'

export const excelIncidencias = async (lista, { desde, hasta }) => {
	const { default: ExcelJS } = await import('exceljs')
	const libro = new ExcelJS.Workbook()
	const hoja = libro.addWorksheet('Incidencias', { views: [{ state: 'frozen', ySplit: 1 }] })
	hoja.columns = [
		{ header: 'Persona', key: 'nombre', width: 34 }, { header: 'Plaza', key: 'plaza', width: 18 }, { header: 'Día', key: 'dia', width: 12, style: { numFmt: 'dd/mm/yyyy' } }, { header: 'Incidencia', key: 'titulo', width: 28 },
		{ header: 'Detalle', key: 'detalle', width: 60 }, { header: 'Estado', key: 'estado', width: 24 }, { header: 'Razón', key: 'razon', width: 24 }, { header: 'Qué se justificó', key: 'de', width: 26 },
		{ header: 'Cómo lo reportó', key: 'como', width: 16 }, { header: 'Comentario', key: 'comentario', width: 40 }, { header: 'Quién la justificó', key: 'quien', width: 30 }, { header: 'Cuándo', key: 'cuando', width: 22 },
	]
	for (const x of lista) {
		const j = x.justificacion
		hoja.addRow({
			nombre: x.nombre, plaza: x.plazas.join(', '), dia: new Date(`${x.fecha}T00:00:00Z`), titulo: x.titulo, detalle: x.detalle, estado: ESTADO_INCIDENCIA[x.estado].texto,
			razon: j?.razon_texto ?? '', de: j?.de ?? '', como: j?.como_texto ?? '', comentario: j?.comentario ?? '', quien: j?.quien ?? '', cuando: j ? cuando(j.creado_en) : '',
		})
	}
	hoja.getRow(1).font = { bold: true }
	hoja.autoFilter = { from: 'A1', to: 'L1' }
	const url = URL.createObjectURL(new Blob([await libro.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
	const a = document.createElement('a')
	a.href = url
	a.download = `incidencias-asistencia-${desde}-a-${hasta}.xlsx`
	a.click()
	URL.revokeObjectURL(url)
}

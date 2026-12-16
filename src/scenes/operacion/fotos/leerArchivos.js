// S05-H5.16-c/d: toma fotos de archivos sueltos, una carpeta, un ZIP o lo que se arrastra. Devuelve
// { fotos: [{ clave, nombre, tamano, leer: () => Promise<Blob> }], ignorados } (ignorados: lo que no es foto).
import { leerZip } from '../../../utils/leerZip'
import { ES_FOTO } from './comun'

let serie = 0
const comoFoto = (nombre, tamano, leer) => ({ clave: `a${++serie}`, nombre, tamano, leer })

// Recorre las carpetas que se arrastran.
const deEntrada = async (entrada, salida) => {
	if (entrada.isFile) {
		salida.push(await new Promise((ok, mal) => entrada.file(ok, mal)))
	} else if (entrada.isDirectory) {
		const lector = entrada.createReader()
		let lote
		do {
			lote = await new Promise((ok, mal) => lector.readEntries(ok, mal))
			for (const e of lote) await deEntrada(e, salida)
		} while (lote.length)
	}
}
export const archivosArrastrados = async (dataTransfer) => {
	const entradas = [...(dataTransfer.items ?? [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean)
	if (!entradas.length) return [...(dataTransfer.files ?? [])]
	const salida = []
	for (const e of entradas) await deEntrada(e, salida)
	return salida
}

export const leerArchivos = async (lista) => {
	const fotos = []
	let ignorados = 0
	for (const f of lista) {
		if (/\.zip$/i.test(f.name)) {
			for (const x of await leerZip(f)) {
				if (ES_FOTO.test(x.nombre)) fotos.push(comoFoto(x.nombre, x.tamano, x.leer))
				else ignorados++
			}
		} else if (ES_FOTO.test(f.name) && !f.name.startsWith('._')) {
			fotos.push(comoFoto(f.name, f.size, () => Promise.resolve(f)))
		} else ignorados++
	}
	return { fotos, ignorados }
}

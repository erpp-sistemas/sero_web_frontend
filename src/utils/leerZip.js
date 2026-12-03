// S05-H5.7: lee un ZIP en el navegador sin librerías y sin cargarlo entero en memoria. Lee solo el índice (al final del
// archivo) y descomprime cada foto cuando se pide (DecompressionStream 'deflate-raw', nativo en los navegadores
// actuales). No admite ZIP64 (más de 4 GB o más de 65,535 archivos) ni ZIP con contraseña: en esos casos se usa la
// carpeta. Devuelve [{ nombre, ruta, tamano, leer: () => Promise<Blob> }] (solo archivos, sin carpetas).

const FIRMA_FIN = 0x06054b50
const FIRMA_CENTRAL = 0x02014b50
const FIRMA_LOCAL = 0x04034b50

export class ErrorZip extends Error {}

const tipoPorNombre = (nombre) => {
	const ext = nombre.split('.').pop().toLowerCase()
	return { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] ?? 'application/octet-stream'
}

const leerBytes = async (archivo, desde, hasta) => new DataView(await archivo.slice(desde, hasta).arrayBuffer())

export const leerZip = async (archivo) => {
	if (typeof DecompressionStream === 'undefined') throw new ErrorZip('Este navegador no puede abrir ZIP. Usa la carpeta o actualiza el navegador.')
	// Fin del directorio central: en los últimos 22 bytes + hasta 64 KB de comentario.
	const inicioCola = Math.max(0, archivo.size - (22 + 65535))
	const cola = await leerBytes(archivo, inicioCola, archivo.size)
	let fin = -1
	for (let i = cola.byteLength - 22; i >= 0; i--) {
		if (cola.getUint32(i, true) === FIRMA_FIN) { fin = i; break }
	}
	if (fin < 0) throw new ErrorZip('El archivo no es un ZIP válido.')
	const total = cola.getUint16(fin + 10, true)
	const tamanoCentral = cola.getUint32(fin + 12, true)
	const inicioCentral = cola.getUint32(fin + 16, true)
	if (total === 0xffff || tamanoCentral === 0xffffffff || inicioCentral === 0xffffffff) {
		throw new ErrorZip('El ZIP es demasiado grande (ZIP64). Descomprímelo y elige la carpeta.')
	}
	const central = await leerBytes(archivo, inicioCentral, inicioCentral + tamanoCentral)
	const utf8 = new TextDecoder('utf-8')
	const entradas = []
	let p = 0
	for (let k = 0; k < total; k++) {
		if (central.getUint32(p, true) !== FIRMA_CENTRAL) throw new ErrorZip('El índice del ZIP está dañado.')
		const banderas = central.getUint16(p + 8, true)
		const metodo = central.getUint16(p + 10, true)
		const comprimido = central.getUint32(p + 20, true)
		const tamano = central.getUint32(p + 24, true)
		const largoNombre = central.getUint16(p + 28, true)
		const largoExtra = central.getUint16(p + 30, true)
		const largoComentario = central.getUint16(p + 32, true)
		const inicioLocal = central.getUint32(p + 42, true)
		const ruta = utf8.decode(new Uint8Array(central.buffer, central.byteOffset + p + 46, largoNombre))
		p += 46 + largoNombre + largoExtra + largoComentario
		if (ruta.endsWith('/') || ruta.startsWith('__MACOSX/') || ruta.split('/').pop().startsWith('._')) continue
		const nombre = ruta.split('/').pop()
		entradas.push({
			nombre,
			ruta,
			tamano,
			leer: async () => {
				if (banderas & 1) throw new ErrorZip('El ZIP tiene contraseña.')
				const local = await leerBytes(archivo, inicioLocal, inicioLocal + 30)
				if (local.getUint32(0, true) !== FIRMA_LOCAL) throw new ErrorZip('El ZIP está dañado.')
				const datos = inicioLocal + 30 + local.getUint16(26, true) + local.getUint16(28, true)
				const trozo = archivo.slice(datos, datos + comprimido)
				const type = tipoPorNombre(nombre)
				if (metodo === 0) return new Blob([trozo], { type })
				if (metodo !== 8) throw new ErrorZip('El ZIP usa una compresión que no se puede abrir aquí.')
				const flujo = trozo.stream().pipeThrough(new DecompressionStream('deflate-raw'))
				return new Blob([await new Response(flujo).arrayBuffer()], { type })
			},
		})
	}
	return entradas
}

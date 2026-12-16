// S05-H5.16-d: hora de la cámara (EXIF DateTimeOriginal) de un JPG, para ofrecer primero la visita más cercana. Solo es una
// ayuda en la pantalla: la hora que se guarda la decide el servidor. null si no la trae.
export const horaDeCamara = async (blob) => {
	try {
		const v = new DataView(await blob.slice(0, 128 * 1024).arrayBuffer())
		if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null
		let p = 2
		while (p + 10 <= v.byteLength && v.getUint8(p) === 0xff) {
			const marca = v.getUint8(p + 1)
			if (marca === 0xda || marca === 0xd9) return null
			const largo = v.getUint16(p + 2)
			if (marca === 0xe1 && v.getUint32(p + 4) === 0x45786966) {
				const t = p + 10
				const le = v.getUint16(t) === 0x4949
				const u16 = (o) => v.getUint16(t + o, le)
				const u32 = (o) => v.getUint32(t + o, le)
				const buscar = (ifd, tag) => {
					for (let i = 0; i < u16(ifd); i++) if (u16(ifd + 2 + i * 12) === tag) return u32(ifd + 2 + i * 12 + 8)
					return null
				}
				const exif = buscar(u32(4), 0x8769)
				const fecha = exif === null ? null : buscar(exif, 0x9003)
				if (fecha === null) return null
				const texto = String.fromCharCode(...new Uint8Array(v.buffer, t + fecha, 19))
				const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(texto)
				return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` : null
			}
			p += 2 + largo
		}
		return null
	} catch {
		return null
	}
}

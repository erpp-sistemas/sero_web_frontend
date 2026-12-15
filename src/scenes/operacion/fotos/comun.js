// S05-H5.16 Operación › Fotos de las visitas: lo común a las formas de subir (plan docs/sprints/S05-H5.16-fotos-plan.md).
export const MAX_BYTES = 8 * 1024 * 1024
export const EXTENSIONES = /\.(jpe?g|png|webp)$/i
export const ES_HEIC = /\.(heic|heif)$/i
export const ES_FOTO = /\.(jpe?g|png|webp|heic|heif)$/i
export const TEXTO_HEIC = 'Es una foto de iPhone (HEIC). Pídela en JPG.'
export const ACEPTA = 'image/jpeg,image/png,image/webp,.heic,.heif'
export const AVISO_ALCANCE = 'Por ahora, estas fotos completan las visitas en Operación. Para la evidencia de Pagos Válidos y fichas, súbelas como siempre.'
export const NOMBRE_FORMA = { una: 'Una por una', nombre: 'Archivos con nombre', captura: 'Captura rápida' }
export const TIPO_TEXTO = { fachada: 'Fachada', evidencia: 'Evidencia' }
export const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 13 }

// null si la foto se puede subir; si no, el motivo en palabras.
export const revisarArchivo = (nombre, tamano) => {
	if (ES_HEIC.test(nombre)) return TEXTO_HEIC
	if (!EXTENSIONES.test(nombre)) return 'Solo se aceptan fotos JPG, PNG o WEBP.'
	if (!tamano) return 'El archivo está vacío.'
	if (tamano > MAX_BYTES) return 'La foto pasa de 8 MB.'
	return null
}

// Huella para reconocer una foto ya subida. null si el navegador no puede calcularla (el servidor la calcula igual).
export const huella = async (blob) => {
	if (!window.crypto?.subtle) return null
	const h = await window.crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
	return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
export const fechaHora = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)} ${f.slice(11, 16)}` : '')
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
// 'mié 09/12' (con año si no es el actual)
export const diaConNombre = (f) => {
	if (!f) return ''
	const d = new Date(`${f.slice(0, 10)}T12:00:00Z`)
	const anio = f.slice(0, 4) === String(new Date().getFullYear()) ? '' : `/${f.slice(0, 4)}`
	return `${DIAS[d.getUTCDay()]} ${f.slice(8, 10)}/${f.slice(5, 7)}${anio}`
}
export const claveVisita = (v) => `${v.cuenta}|${v.dia}|${v.id_gestor}|${v.id_proceso}`

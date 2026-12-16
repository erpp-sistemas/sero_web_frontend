// S05-H5.3: textos de los cambios de fotos hechos desde Operación (agregar, reemplazar, cambiar tipo, quitar).
import { etiquetaFoto, hora } from './utilidades'

const minuscula = (tipo) => etiquetaFoto(tipo).toLowerCase()

// "Agregar foto de fachada", "Cambiar evidencia a fachada"…
export const textoAjuste = (a) => {
	switch (a.accion) {
		case 'agregar': return `Agregar foto de ${minuscula(a.tipo_despues)}`
		case 'reemplazar': return `Reemplazar foto de ${minuscula(a.tipo_antes)} por otra de ${minuscula(a.tipo_despues)}`
		case 'cambiar_tipo': return `Cambiar ${minuscula(a.tipo_antes)} a ${minuscula(a.tipo_despues)}`
		case 'ocultar': return `Quitar foto de ${minuscula(a.tipo_antes)}`
		case 'mostrar': return `Volver a mostrar foto de ${minuscula(a.tipo_antes)}`
		default: return a.accion
	}
}

export const ESTADO_AJUSTE = {
	pendiente: { tipo: 'advertencia', texto: 'Pendiente de aprobar' },
	aprobada: { tipo: 'exito', texto: 'Aprobado' },
	rechazada: { tipo: 'error', texto: 'Rechazado' },
}

const fechaHora = (texto) => (texto ? `${String(texto).slice(8, 10)}/${String(texto).slice(5, 7)} ${hora(texto)}` : '')

// De dónde viene una foto, en palabras (para el visor y las miniaturas). Nunca se presenta una foto de la web como de campo.
export const origenFoto = (f) => {
	if (f.origen === 'ajuste') {
		return `Agregada desde Operación${f.subida_por ? ` por ${f.subida_por}` : ''}${f.aprobada_por ? ` · aprobada por ${f.aprobada_por}` : ''}${f.aprobada_en ? ` el ${fechaHora(f.aprobada_en)}` : ''}`
	}
	if (f.subida_web) return `Subida desde la web${f.subida_por ? ` por ${f.subida_por}` : ''} (no es de la app)`
	return 'Foto de campo (app)'
}

// S05-H5.16-a: hora en la visita y de dónde sale. Una hora asignada nunca se presenta como la hora real de la foto.
export const horaSegundos = (texto) => (texto ? String(texto).slice(11, 19) : '')
export const textoHoraFoto = (f) => `${horaSegundos(f.hora)}${f.hora_fuente === 'asignada' ? ' · hora asignada' : f.hora_fuente === 'camara' ? ' · hora de la cámara' : ''}`

export const ACCIONES_AJUSTE = {
	agregar: { titulo: 'Agregar la foto que falta', pideTipo: true, pideImagen: true },
	reemplazar: { titulo: 'Reemplazar foto', pideTipo: true, pideImagen: true },
	cambiar_tipo: { titulo: 'Cambiar el tipo de foto', pideTipo: true, pideImagen: false },
	ocultar: { titulo: 'Quitar foto de la visita', pideTipo: false, pideImagen: false, boton: 'Quitar de la visita', nota: 'Deja de verse en Pagos Válidos, fichas nuevas y la app. Puedes deshacerlo.' },
}

// S05-H5.17 (regla de uso b): se completa la evidencia, no se sustituye.
export const RECORDATORIO_FOTOS = 'Sube solo fotos que el gestor tomó en esta visita. Son para completar la evidencia, no para sustituirla.'

export const MAX_BYTES = 8 * 1024 * 1024
export const TIPOS_ACEPTADOS = ['image/jpeg', 'image/png', 'image/webp']

// S05-H5.13: revisa el motivo de catálogo y el comentario (obligatorio con "Otro"); devuelve los errores (vacío si bien).
export const revisarMotivo = (motivo, comentario) => {
	const e = {}
	if (!motivo) e.motivo = 'Elige el motivo.'
	if (motivo === 'otro' && comentario.trim().length < 10) e.comentario = 'Con “Otro”, escribe el comentario (al menos 10 caracteres).'
	return e
}

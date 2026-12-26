// S20: a dónde regresar después de entrar de nuevo, y el aviso de que la sesión terminó.
// - Si la sesión venció, se cerró desde otro equipo o se abrió un enlace sin sesión, se guarda la dirección y con qué plaza se trabajaba.
// - Al entrar se regresa ahí, solo si entra la misma persona (o no se sabía quién era). "Cerrar sesión" no guarda nada.
// Vive en sessionStorage: es de esta pestaña y se borra al cerrarla.
const CLAVE = 'sero.destino'
const HORAS = 12
export const EVENTO_SESION_TERMINADA = 'sero:sesion-terminada'

export const AVISOS = {
	vencida: 'Tu sesión venció. Entra de nuevo y te regresamos a donde estabas.',
	enlace: 'Inicia sesión para abrir la pantalla que pediste.',
}

// Solo direcciones de esta web: "/algo". Nunca "//otro-sitio" ni la del inicio de sesión.
export const rutaInterna = (ruta) => (typeof ruta === 'string' && /^\/(?![/\\])/.test(ruta) && ruta !== '/' && !ruta.startsWith('/?') && ruta.length <= 2000 ? ruta : null)

export const leerDestino = (ahora = Date.now()) => {
	try {
		const d = JSON.parse(sessionStorage.getItem(CLAVE))
		return d && ahora - d.cuando < HORAS * 3600000 ? d : null
	} catch {
		return null
	}
}
export const olvidarDestino = () => {
	try {
		sessionStorage.removeItem(CLAVE)
	} catch {
		// sin almacenamiento: no había nada guardado
	}
}
export const guardarDestino = ({ ruta, persona = null, contexto = null, aviso = null }) => {
	try {
		sessionStorage.setItem(CLAVE, JSON.stringify({ ruta: rutaInterna(ruta), persona: persona || null, contexto: contexto?.id_plaza ? contexto : null, aviso, cuando: Date.now() }))
	} catch {
		// sin almacenamiento: se entra al inicio, como antes
	}
}
// Lo guardado que le sirve a quien acaba de entrar: { ruta, contexto } o null.
export const destinoPara = (idUsuario, destino = leerDestino()) => {
	if (!destino?.ruta || (destino.persona && Number(destino.persona) !== Number(idUsuario))) return null
	return { ruta: destino.ruta, contexto: destino.contexto }
}

// Por qué terminó, para las demás pestañas (localStorage). "Cerrar sesión" e iniciar sesión lo borran.
const CLAVE_FIN = 'sero.fin'
export const anotarFin = (fin) => {
	try {
		if (fin) localStorage.setItem(CLAVE_FIN, JSON.stringify(fin))
		else localStorage.removeItem(CLAVE_FIN)
	} catch {
		// sin almacenamiento local no hay otras pestañas con la misma sesión
	}
}
export const leerFin = () => {
	try {
		return JSON.parse(localStorage.getItem(CLAVE_FIN))
	} catch {
		return null
	}
}

// Lo llama el cliente HTTP con cada respuesta de error: null si no es de sesión.
export const terminoSesion = (respuesta) => {
	if (respuesta?.status === 401 && respuesta.data?.codigo === 'sesion_cerrada') return { motivo: respuesta.data.motivo, aviso: respuesta.data.message }
	if (respuesta?.status === 403 && respuesta.data?.message === 'Invalid token') return { motivo: 'vencida', aviso: AVISOS.vencida }
	return null
}
export const avisarSesionTerminada = (detalle) => window.dispatchEvent(new CustomEvent(EVENTO_SESION_TERMINADA, { detail: detalle }))

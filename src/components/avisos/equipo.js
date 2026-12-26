// S20-d Notificaciones del navegador en este equipo: si se puede, activarlas, reconocerlas y apagarlas.
// El permiso se pide solo cuando la persona toca "Activar"; el archivo que las recibe es public/avisos-sw.js.
const ARCHIVO = '/avisos-sw.js'

// 'listo' | 'inseguro' | 'iphone_agregar' | 'iphone_viejo' | 'safari_viejo' | 'no'
export const apoyoDe = ({ agente = '', plataforma = '', toques = 0, instalada = false, segura = true, tiene = false }) => {
	const iphone = /iPhone|iPad|iPod/.test(agente) || (plataforma === 'MacIntel' && toques > 1) // el iPad se presenta como Mac
	if (!segura) return 'inseguro'
	if (tiene && !(iphone && !instalada)) return 'listo'
	if (iphone) {
		const m = /OS (\d+)_(\d+)/.exec(agente) ?? /Version\/(\d+)\.(\d+)/.exec(agente)
		return m && Number(m[1]) + Number(m[2]) / 100 < 16.04 ? 'iphone_viejo' : instalada ? 'no' : 'iphone_agregar'
	}
	return /Macintosh/.test(agente) && /Safari/.test(agente) && !/Chrome|Firefox/.test(agente) ? 'safari_viejo' : 'no'
}
export const apoyo = () => apoyoDe({
	agente: navigator.userAgent, plataforma: navigator.platform, toques: navigator.maxTouchPoints, segura: window.isSecureContext,
	instalada: navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches,
	tiene: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
})

const registro = async () => ('serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistration(ARCHIVO)) ?? null : null)
const suscripcion = async () => (await (await registro())?.pushManager?.getSubscription()) ?? null
const enHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const huellaDe = async (s) => enHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint)))
// Con qué se reconoce este equipo en la lista del servidor; null si aquí no están activadas.
export const huellaDeEsteEquipo = async () => {
	try {
		const s = await suscripcion()
		return s && Notification.permission === 'granted' ? await huellaDe(s) : null
	} catch {
		return null
	}
}

export class ErrorEquipo extends Error {}
const bytes = (base64url) => Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const listoEn = (r) => new Promise((resolver, rechazar) => {
	const sw = r.active ?? r.installing ?? r.waiting
	if (!sw || sw.state === 'activated') return resolver(r)
	sw.addEventListener('statechange', () => { if (sw.state === 'activated') resolver(r); else if (sw.state === 'redundant') rechazar(new Error('redundant')) })
})
// Devuelve { direccion, p256dh, auth } para guardarlo en su cuenta.
export const suscribir = async (clave) => {
	if ((await Notification.requestPermission()) !== 'granted') {
		throw new ErrorEquipo(Notification.permission === 'denied' ? 'El navegador tiene bloqueadas las notificaciones de SERO. Cámbialo en el candado de la barra de direcciones › Notificaciones › Permitir, y toca Activar otra vez.' : 'No se dio el permiso. Toca Activar otra vez y elige Permitir.')
	}
	try {
		const r = await listoEn(await navigator.serviceWorker.register(ARCHIVO, { updateViaCache: 'none' }))
		const anterior = await r.pushManager.getSubscription()
		if (anterior) await anterior.unsubscribe() // la clave del servidor pudo cambiar
		const j = (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(clave) })).toJSON()
		return { direccion: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }
	} catch {
		throw new ErrorEquipo('Este navegador no pudo activar las notificaciones. Revisa que no estés en una ventana privada y que haya internet. En Brave hay que permitir los servicios de Google para mensajes.')
	}
}
// Al quitar este equipo o cerrar sesión. Nunca detiene a nadie.
export const apagarEsteEquipo = async () => {
	try {
		await (await suscripcion())?.unsubscribe()
	} catch {
		// el servidor ya lo quitó de la cuenta: no le llega nada
	}
}

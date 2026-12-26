// S20-d: recibe las notificaciones de "Avisos de SERO" aunque la web esté cerrada. No guarda páginas ni archivos (no tiene "fetch"):
// la web se carga siempre del servidor. Se registra solo al tocar "Activar" en Mi cuenta › Avisos.
const ESPERA_MS = 1000

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

const ventanas = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })
// Solo direcciones de esta misma web.
const interna = (ruta) => {
	try {
		const u = new URL(ruta, self.location.origin)
		return u.origin === self.location.origin ? u.pathname + u.search : '/'
	} catch {
		return '/'
	}
}

self.addEventListener('push', (e) => {
	let d = {}
	try {
		d = e.data?.json() ?? {}
	} catch {
		// sin contenido legible: se avisa igual (el navegador exige mostrar algo)
	}
	e.waitUntil((async () => {
		await self.registration.showNotification(String(d.titulo || 'SERO'), {
			body: String(d.cuerpo || 'Tienes un aviso nuevo.'), icon: '/iconos/sero-192.png', badge: '/iconos/sero-insignia.png', lang: 'es-MX', tag: `sero-aviso-${d.id ?? 'prueba'}`, data: { ruta: interna(d.ruta || '/inicio') },
		})
		for (const v of await ventanas()) v.postMessage({ tipo: 'sero-aviso-nuevo' }) // la campana se pone al día
	})())
})

// Si hay una pestaña de SERO abierta, la lleva ahí sin recargarla. Si ninguna contesta, abre una.
const llevar = (ventana, ruta) => new Promise((resolver) => {
	const canal = new MessageChannel()
	const reloj = setTimeout(() => resolver(false), ESPERA_MS)
	canal.port1.onmessage = () => { clearTimeout(reloj); resolver(true) }
	ventana.postMessage({ tipo: 'sero-abrir-aviso', ruta }, [canal.port2])
})
self.addEventListener('notificationclick', (e) => {
	e.notification.close()
	const ruta = interna(e.notification.data?.ruta || '/inicio')
	e.waitUntil((async () => {
		const abiertas = await ventanas()
		const ventana = abiertas.find((v) => v.focused) ?? abiertas.find((v) => v.visibilityState === 'visible') ?? abiertas[0]
		if (ventana && (await llevar(ventana, ruta))) {
			await ventana.focus().catch(() => {})
			return
		}
		await self.clients.openWindow(ruta)
	})())
})

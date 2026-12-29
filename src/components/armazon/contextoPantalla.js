// S13-2b: de dónde saca su plaza cada pantalla. Lo leen los dos lugares donde está el selector (menú lateral y barra superior)
// para no contradecirse; lo revisa tests/contexto-pantalla.test.mjs. No guarda ni cambia el contexto: eso sigue en useContexto().

// Pantallas que trabajan con el selector. Al rehacer una vieja, se le quita el suyo y su ruta se mueve aquí.
// Las que terminan en "/" valen por prefijo.
const USAN_SELECTOR = [
	'/operacion', '/operacion/gestor/', '/operacion/completar', '/operacion/descargas', '/operacion/desempeno', '/operacion/desempeno/gestor/', '/operacion/fotos',
	'/operacion/posiciones', '/administracion/auditoria-evidencia', '/pagos-validos-beta', '/tablero/gerente',
	'/cuenta', '/cuenta/', '/asignacion', '/fichas-beta', '/inicio',
]
// Trabajan con todo el servicio (y, si hace falta, tienen su propio filtro de proceso).
const SIN_PROCESO = ['/tablero/gerente', '/cuenta', '/cuenta/', '/asignacion', '/fichas-beta']
// Juntan todas las plazas asignadas: no hay nada que elegir.
const TODAS_LAS_PLAZAS = ['/tablero/direccion', '/asistencia-beta', '/asistencia-beta/persona/']
// Eligen la plaza dentro de la pantalla: las viejas (mostrarían otra plaza que la del selector) y las que llevan ahí el mismo selector.
const SELECTOR_PROPIO = [
	'/payment-validation', '/records', '/managements', '/photo-management', '/work-attendance', '/traffic-light', '/coordinator-monitor',
	'/assignment-manager', '/assignment', '/account-details', '/account-history', '/coordination-dashboard', '/manager-dashboard',
	'/home-coordination', '/lektor', '/citizen-attention-appointments', '/survey-report', '/valid-payment', '/inventory-monitor',
	'/dispositivos', '/seguimiento', '/sos', '/servicios-publicos',
]

const esta = (lista, ruta) => lista.some((r) => (r.endsWith('/') ? ruta.startsWith(r) : ruta === r))

// { usa: true, sinProceso } o { usa: false, aviso }: lo que dice el lugar del selector, apagado, en el menú lateral.
export const contextoDe = (ruta) => {
	if (esta(USAN_SELECTOR, ruta)) return { usa: true, sinProceso: esta(SIN_PROCESO, ruta) }
	if (esta(TODAS_LAS_PLAZAS, ruta)) return { usa: false, aviso: 'Todas las plazas' }
	return { usa: false, aviso: esta(SELECTOR_PROPIO, ruta) ? 'Esta pantalla tiene su propio selector' : 'Esta pantalla no usa plaza' }
}

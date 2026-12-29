// Regla general de navegación (DESIGN.md › Camino de vuelta): "‹ Volver a <de dónde vienes>" y la flecha Atrás del navegador hacen
// lo mismo. Se anota cada paso del historial del navegador (su número, la pantalla, si se llegó por el menú y la altura de la página);
// volver es regresar de verdad en el historial, así que la pestaña y los filtros vuelven solos (viven en la dirección) y la altura
// se repone. Funciona encadenado. Sin nada propio en cada enlace: solo el menú marca { desdeMenu: true }.
const CLAVE = 'sero.camino'
const PASOS_GUARDADOS = 60

// Lo que se desplaza es main.content (Armazon), no la ventana.
export const areaDePagina = () => document.querySelector('main.content')

const FIJAS = {
	'/home': 'al inicio',
	'/inicio': 'al inicio', // S19
	'/cuenta': 'a la búsqueda de cuentas',
	'/asignacion': 'a Asignación (beta)',
	'/fichas-beta': 'a Fichas (beta)', // S18
	'/tablero/gerente': 'al Tablero de Gerente',
	'/tablero/direccion': 'al Tablero de Dirección',
	'/operacion': 'a Hoy en campo',
	'/operacion/desempeno': 'a Desempeño',
	'/operacion/posiciones': 'a Posiciones de predios',
	'/operacion/fotos': 'a Fotos de las visitas',
	'/operacion/descargas': 'a Descargas',
	'/pagos-validos-beta': 'a Pagos válidos (beta)',
	'/administracion/auditoria-evidencia': 'a Auditoría de evidencia',
	'/usuarios': 'a Usuarios',
	'/roles-y-permisos': 'a Roles y permisos',
	'/plazas-servicios': 'a Plazas y servicios',
	'/configuracion': 'a Configuración',
	'/configuracion/menu': 'al editor del menú',
	'/configuracion/avisos': 'a Avisos', // S20-c
	'/asistencia-beta': 'a Asistencia (beta)',
	'/mi-asistencia': 'a Mi asistencia',
	'/mi-cuenta': 'a Mi cuenta', // S20
}
const CON_DATO = [
	[/^\/cuenta\/([^/]+)$/, (m) => `a la cuenta ${decodeURIComponent(m[1])}`],
	[/^\/operacion\/gestor\/[^/]+$/, () => 'al detalle del gestor'],
	[/^\/operacion\/desempeno\/gestor\/[^/]+$/, () => 'al desempeño del gestor'],
	[/^\/asistencia-beta\/persona\/[^/]+$/, () => 'a la asistencia de la persona'],
	[/^\/usuarios\/[^/]+$/, () => 'a la ficha del usuario'],
]
// null = pantalla sin nombre (las anteriores): ahí no se pone el botón.
export const nombreDePantalla = (pathname) => {
	if (FIJAS[pathname]) return FIJAS[pathname]
	for (const [patron, nombre] of CON_DATO) {
		const m = patron.exec(pathname)
		if (m) return nombre(m)
	}
	return null
}

// camino: { [número del paso]: { pathname, menu, y, capa } } (capa = paso de un panel abierto, ver hooks/useCapa.js). Devuelve una copia con el paso actual anotado.
// tipo = el de react-router: PUSH (un enlace), REPLACE (la pantalla ajustó su dirección) o POP (atrás, adelante o recarga).
export const registrar = (camino, idx, { pathname, tipo, desdeMenu, capa }) => {
	const antes = camino[idx]
	if (tipo === 'POP' && antes?.pathname === pathname) return camino
	if (tipo === 'REPLACE') {
		const misma = antes?.pathname === pathname
		return { ...camino, [idx]: { pathname, menu: Boolean(desdeMenu ?? antes?.menu), y: misma ? antes.y : 0, capa: misma && Boolean(antes.capa) } }
	}
	// Un paso nuevo (o una entrada directa): lo que había de aquí en adelante ya no existe.
	const quedan = Object.fromEntries(Object.entries(camino).filter(([k]) => Number(k) < idx && Number(k) > idx - PASOS_GUARDADOS))
	// Un paso dentro de la misma pantalla (abrir un panel) no la mueve: conserva la altura del anterior.
	const y = camino[idx - 1]?.pathname === pathname && tipo === 'PUSH' ? camino[idx - 1].y : 0
	return { ...quedan, [idx]: { pathname, menu: Boolean(desdeMenu), y, capa: Boolean(capa) } }
}

// La pantalla de la que se vino: { delta (pasos hacia atrás), pathname, nombre }. null si se entró directo o por el menú.
// Los pasos dentro de la misma pantalla (cambiar de pestaña, abrir una fila) se saltan: se vuelve a como se dejó la anterior.
export const anteriorDe = (camino, idx) => {
	const actual = camino[idx]
	if (!actual) return null
	let inicio = idx
	while (camino[inicio - 1]?.pathname === actual.pathname) inicio -= 1
	const previa = camino[inicio - 1]
	if (camino[inicio].menu || !previa) return null
	return { delta: inicio - 1 - idx, pathname: previa.pathname, nombre: nombreDePantalla(previa.pathname) }
}

export const leerCamino = () => {
	try {
		return JSON.parse(sessionStorage.getItem(CLAVE)) ?? {}
	} catch {
		return {}
	}
}
export const guardarCamino = (camino) => {
	try {
		sessionStorage.setItem(CLAVE, JSON.stringify(camino))
	} catch {
		// sin almacenamiento: queda el botón Atrás del navegador
	}
}
export const pasoActual = () => window.history.state?.idx ?? 0

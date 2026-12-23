// S13-2a: reglas del menú lateral que no dibujan nada (las revisa tests/menu-lateral.test.mjs).

// --- Íconos (decisión D6-A): el que llega en /me/menu, siempre en su versión de línea.
// La base guarda versiones distintas del mismo dibujo ("AccountBoxTwoTone", "PaidSharp", "SmartToyIcon"…).
const VERSION = /(?:Icon)?(?:Outlined|TwoTone|Sharp|Rounded)?$/
const GENERICO = 'LocationOnOutlined'
// Secciones que no tienen ícono en la base, por su recurso. Si en Configuración › Menú se les pone uno, gana ese.
const SIN_ICONO = { inventario: 'Inventory2Outlined', geolocalizacion: 'TravelExploreOutlined' }

// `existe(nombre)` dice si el ícono está en la biblioteca.
export const nombreDeLinea = (nombre, recurso, existe) => {
	if (!nombre) return SIN_ICONO[recurso] ?? GENERICO
	const base = nombre.replace(VERSION, '')
	return [`${base}Outlined`, base, nombre].find(existe) ?? GENERICO
}

// --- Modo compacto, recordado por persona en este navegador (decisión D4-A).
const CLAVE_ANTERIOR = 'sero.menu.cerrado' // hasta 1b era uno por computadora: es el valor inicial de cada persona
const claveDe = (idUsuario) => `${CLAVE_ANTERIOR}.${idUsuario}`

export const leerCompacto = (idUsuario) => {
	try {
		return (localStorage.getItem(claveDe(idUsuario)) ?? localStorage.getItem(CLAVE_ANTERIOR)) === '1'
	} catch {
		return false
	}
}
export const guardarCompacto = (idUsuario, compacto) => {
	try {
		localStorage.setItem(claveDe(idUsuario), compacto ? '1' : '0')
	} catch {
		/* sin almacenamiento local: solo no se recuerda */
	}
}

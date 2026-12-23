// S08: regreso al tablero desde la pantalla a la que lleva uno de sus enlaces. Lo guardado es la dirección completa del tablero (meses, días,
// filtros, panel abierto y ?y= con la posición de la página). Vive en esta pestaña y se olvida al salir de las pantallas de detalle.
const CLAVE = 'sero.volver.tablero'
const DESTINOS = ['/operacion', '/pagos-validos-beta', '/usuarios']
export const esDestino = (ruta) => DESTINOS.some((d) => ruta === d || ruta.startsWith(`${d}/`))

export const leerVolver = () => {
	try {
		const v = JSON.parse(sessionStorage.getItem(CLAVE))
		return typeof v?.url === 'string' && v.url.startsWith('/tablero/') ? v : null
	} catch {
		return null
	}
}
export const guardarVolver = (v) => {
	try {
		if (v) sessionStorage.setItem(CLAVE, JSON.stringify(v))
		else sessionStorage.removeItem(CLAVE)
	} catch {
		// sin almacenamiento: queda el botón Atrás del navegador
	}
}
// Lo que se desplaza es main.content (Armazon), no la ventana.
export const areaDePagina = () => document.querySelector('main.content')

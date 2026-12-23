// S08: regreso al tablero desde la pantalla a la que lleva uno de sus enlaces. Lo guardado es la dirección completa del tablero (meses, días,
// filtros, panel abierto y ?y= con la posición de la página). Vive en esta pestaña y se olvida al salir de las pantallas de detalle.
// Son dos pasos: de una pantalla de detalle al tablero de donde salió ('tablero') y del Tablero de Gerente al de Dirección ('direccion').
const CLAVES = { tablero: 'sero.volver.tablero', direccion: 'sero.volver.direccion' }
const DESTINOS = ['/operacion', '/pagos-validos-beta', '/usuarios', '/plazas-servicios']
export const esDestino = (ruta) => DESTINOS.some((d) => ruta === d || ruta.startsWith(`${d}/`))

export const leerVolver = (paso = 'tablero') => {
	try {
		const v = JSON.parse(sessionStorage.getItem(CLAVES[paso]))
		return typeof v?.url === 'string' && v.url.startsWith('/tablero/') ? v : null
	} catch {
		return null
	}
}
export const guardarVolver = (v, paso = 'tablero') => {
	try {
		if (v) sessionStorage.setItem(CLAVES[paso], JSON.stringify(v))
		else sessionStorage.removeItem(CLAVES[paso])
	} catch {
		// sin almacenamiento: queda el botón Atrás del navegador
	}
}
// Lo que se desplaza es main.content (Armazon), no la ventana.
export const areaDePagina = () => document.querySelector('main.content')

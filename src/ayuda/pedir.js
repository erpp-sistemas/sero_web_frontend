// S21-c: pedir el panel de ayuda desde cualquier parte de la web (Ctrl+K, una novedad). Lo atiende BotonAyuda, en la barra superior.
export const EVENTO_AYUDA = 'sero:ayuda'

let vez = 0
// Se manda un instante después, cuando ya se cerró la ventana desde la que se pidió.
export const abrirAyuda = (modulo, tarea = null) => {
	vez += 1
	const detail = { modulo, tarea, n: vez }
	setTimeout(() => window.dispatchEvent(new CustomEvent(EVENTO_AYUDA, { detail })), 0)
}

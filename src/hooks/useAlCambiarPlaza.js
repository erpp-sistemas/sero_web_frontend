// Aviso antes de cambiar de plaza o servicio: una pantalla lo anota mientras tiene algo sin terminar y el selector lo muestra.
import { useEffect } from 'react'

const pendientes = new Map()
export const anotarAviso = (aviso) => {
	const clave = Symbol('aviso')
	pendientes.set(clave, aviso)
	return () => { pendientes.delete(clave) }
}
export const avisoPendiente = () => [...pendientes.values()].at(-1) ?? null

// hay = queda algo que se perdería; texto = frase completa que lo dice; accion = botón para cambiar de todos modos.
const useAlCambiarPlaza = (hay, texto, accion) => {
	useEffect(() => (hay ? anotarAviso({ texto, accion }) : undefined), [hay, texto, accion])
}

export default useAlCambiarPlaza

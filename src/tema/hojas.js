// S13: qué hoja le toca a cada pantalla. La hoja es la zona de contenido (main): lleva data-tema, y con eso ella y sus
// diálogos, menús y ayudas usan los valores de ese tema aunque el marco (menú y barra) esté en otro.
//   'claro'    pantallas rehechas con el diseño nuevo que aún no están listas para oscuro
//   'anterior' todas las demás (viejas, Pagos Válidos y Fichas actuales, y las del otro desarrollador): no cambian
//   null       pantallas listas para oscuro: siguen el tema que eligió la persona ('claro' u 'oscuro', ver modo.js)
import { createContext, useContext } from 'react'
import { useModo } from './modo'

const PANTALLAS_SERO = [
	'/operacion', '/tablero', '/pagos-validos-beta', '/usuarios', '/roles-y-permisos', '/plazas-servicios', '/configuracion',
	'/administracion/auditoria-evidencia', '/asistencia-beta', '/mi-asistencia', '/cuenta', '/asignacion', '/fichas-beta', '/inicio', '/mi-cuenta',
]
// Una pantalla entra aquí cuando pasa sus pruebas de contraste en oscuro. Quitarla la regresa a hoja clara.
export const PANTALLAS_OSCURO = ['/operacion', '/tablero', '/pagos-validos-beta', '/usuarios', '/roles-y-permisos', '/plazas-servicios', '/configuracion', '/administracion/auditoria-evidencia', '/asistencia-beta', '/mi-asistencia', '/cuenta', '/asignacion', '/fichas-beta', '/inicio', '/mi-cuenta']

const esta = (lista, ruta) => lista.some((r) => ruta === r || ruta.startsWith(`${r}/`))

export const hojaDe = (ruta) => (!esta(PANTALLAS_SERO, ruta) ? 'anterior' : esta(PANTALLAS_OSCURO, ruta) ? null : 'claro')

export const ContextoHoja = createContext(null)
// El tema de la zona donde está el componente: el de su hoja y, fuera de una (inicio de sesión), el que eligió la persona.
export const useHoja = () => {
	const hoja = useContext(ContextoHoja)
	const { modo } = useModo()
	return hoja ?? modo
}

// El mismo tema de MUI, pero lo que se abre fuera de la hoja (diálogos, paneles, menús, listas y ayudas: todos usan Modal o
// Popper) lleva su marca. Así un diálogo de una hoja clara se ve claro. No se mueven de lugar en la página: moverlos dentro
// de main quitaría a los lectores de pantalla el aviso de que lo de atrás está bloqueado.
export const conMarca = (tema, hoja) => {
	if (!hoja) return tema
	const marcar = (nombre) => ({ ...tema.components?.[nombre], defaultProps: { ...tema.components?.[nombre]?.defaultProps, 'data-tema': hoja } })
	return { ...tema, components: { ...tema.components, MuiModal: marcar('MuiModal'), MuiPopper: marcar('MuiPopper') } }
}

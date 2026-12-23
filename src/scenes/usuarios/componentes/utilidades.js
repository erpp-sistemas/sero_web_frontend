// S02-H2.4: constantes y funciones de las pantallas de usuarios (separadas de los componentes por fast refresh).
import { altos, colores, letra } from '../../../tema/nombres'

export const ESTADOS = {
	exito: { texto: colores.exito, fondo: colores.exitoFondo },
	advertencia: { texto: colores.aviso, fondo: colores.avisoFondo },
	error: { texto: colores.error, fondo: colores.errorFondo },
	info: { texto: colores.marino, fondo: colores.seleccion },
	neutro: { texto: colores.texto3, fondo: colores.banda },
}

// Estilo de inputs de 40px (DESIGN.md: Input). El foco y el error vienen del tema.
export const estiloInput = {
	height: altos.control,
	fontSize: letra.cuerpo,
	color: colores.tinta,
	bgcolor: colores.tarjeta,
	'& input': { height: altos.control, boxSizing: 'border-box', py: 0, px: 1.5 },
}

// Botón con anillo de foco visible.
export const focoVisible = { '&.Mui-focusVisible': { outline: `2px solid ${colores.marino}`, outlineOffset: 2 } }

export const nombreCompleto = (u) =>
	[u?.nombre, u?.apellido_paterno, u?.apellido_materno].map((p) => (p ?? '').trim()).filter(Boolean).join(' ')

export const claveAlcance = (p, s, pr) => `${p}-${s}-${pr}`

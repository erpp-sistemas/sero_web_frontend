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

// S07-f: fechas 'AAAA-MM-DD'. "Hoy" es el de México (regla 11).
export const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
export const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
// S07-g: una vigencia { desde, hasta } en palabras.
export const textoVigencia = ({ desde, hasta }) => (hasta ? `del ${fechaCorta(desde)} al ${fechaCorta(hasta)}` : `desde el ${fechaCorta(desde)}`)

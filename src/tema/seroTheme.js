// S02-H2.1: tema de MUI del diseño anterior (docs/DESIGN.md, decisión 0002).
// S13: CONGELADO. Desde el 2026-12-23 es el "tema anterior": lo usan las pantallas viejas y los módulos del otro
// desarrollador, y no debe cambiar hasta que él los revise. Las pantallas rehechas usan ./nombres.js y ./TemaSero.jsx.
import { createTheme } from '@mui/material/styles'
import { medidas, temas } from './tokens'

const c = temas.anterior.colores

// Valores reales (no variables): estos módulos también los usan en mapas.
export const colores = { ...c, blanco: '#FFFFFF' }

export { medidas }

export const seroTheme = createTheme({
	palette: {
		mode: 'light',
		primary: { main: c.accionRelleno, dark: c.accionHover, light: c.accionSuave, contrastText: c.sobreAccion },
		secondary: { main: c.accionRelleno, dark: c.accionPresionado, light: c.accionSuave, contrastText: c.sobreAccion },
		success: { main: c.exito, light: c.exitoFondo },
		warning: { main: c.aviso, light: c.avisoFondo },
		error: { main: c.error, light: c.errorFondo },
		info: { main: c.accion, light: c.accionSuave },
		background: { default: c.lienzo, paper: c.tarjeta },
		text: { primary: c.tinta, secondary: c.texto2, disabled: c.deshabilitado },
		divider: c.linea,
	},
	shape: { borderRadius: 4 },
	typography: {
		fontFamily: "'Inter Tight', ui-sans-serif, system-ui, sans-serif",
		fontSize: 14,
		fontWeightLight: 300,
		fontWeightRegular: 400,
		fontWeightMedium: 500,
		fontWeightBold: 500,
		h1: { fontSize: 30, fontWeight: 300, letterSpacing: '-0.02em', lineHeight: 1.1 },
		h2: { fontSize: 22, fontWeight: 300, letterSpacing: '-0.01em' },
		h3: { fontSize: 16, fontWeight: 500 },
		body1: { fontSize: 14, lineHeight: 1.45 },
		body2: { fontSize: 13, lineHeight: 1.45 },
		caption: { fontSize: 12, color: c.texto3 },
		overline: { fontSize: 12, letterSpacing: '0.04em', fontWeight: 400, color: c.texto3 },
		button: { textTransform: 'none', fontWeight: 500 },
	},
	components: {
		MuiCssBaseline: { styleOverrides: { body: { fontFeatureSettings: '"tnum"' } } },
		// Foco visible en todo lo que se enfoca con teclado (botones, pestañas, casillas, radios, enlaces-botón).
		MuiButtonBase: {
			styleOverrides: { root: { '&.Mui-focusVisible': { outline: `2px solid ${c.accion}`, outlineOffset: 2 } } },
		},
		MuiLink: {
			defaultProps: { underline: 'hover' },
			styleOverrides: { root: { color: c.accion, '&:focus-visible': { outline: `2px solid ${c.accion}`, outlineOffset: 2, borderRadius: 2 } } },
		},
		MuiTab: {
			styleOverrides: { root: { minHeight: 44, color: c.texto2, '&.Mui-selected': { color: c.accion } } },
		},
		MuiTabs: { styleOverrides: { indicator: { backgroundColor: c.accion, height: 2 } } },
		MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: `1px solid ${c.linea}`, borderRadius: 4 } } },
		// Menús que se abren sobre la pantalla (autocompletados y listas desplegables): fondo blanco, borde y sombra para que no se
		// confundan con lo que hay detrás; la opción resaltada al pasar el mouse o con las flechas (2026-12-15).
		MuiAutocomplete: {
			styleOverrides: {
				paper: { backgroundColor: c.tarjeta, border: `1px solid ${c.borde}`, boxShadow: '0 8px 24px rgba(15, 35, 64, 0.16)', marginTop: 4 },
				listbox: { padding: 4 },
				option: {
					borderRadius: 4,
					minHeight: 40,
					'&:hover': { backgroundColor: c.accionSuave },
					'&.Mui-focused': { backgroundColor: c.accionSuave },
					'&[aria-selected="true"]': { backgroundColor: c.accionSuaveHover },
					'&[aria-selected="true"].Mui-focused': { backgroundColor: c.accionSuaveHover },
				},
				noOptions: { color: c.texto2 },
			},
		},
		MuiMenu: { styleOverrides: { paper: { backgroundColor: c.tarjeta, border: `1px solid ${c.borde}`, boxShadow: '0 8px 24px rgba(15, 35, 64, 0.16)' } } },
		MuiMenuItem: { styleOverrides: { root: { minHeight: 40, '&:hover': { backgroundColor: c.accionSuave }, '&.Mui-focusVisible': { backgroundColor: c.accionSuave }, '&.Mui-selected': { backgroundColor: c.accionSuaveHover } } } },
		MuiButton: {
			defaultProps: { disableElevation: true },
			styleOverrides: {
				root: { height: 40, borderRadius: 4, paddingInline: 20 },
				containedPrimary: {
					'&:hover': { backgroundColor: c.accionHover },
					'&:active': { backgroundColor: c.accionPresionado },
					'&.Mui-disabled': { backgroundColor: c.accionDeshabilitadaFondo, color: c.accionDeshabilitadaTexto },
				},
				textPrimary: { '&:hover': { backgroundColor: c.accionSuave } },
			},
			variants: [
				{ props: { variant: 'outlined' }, style: { borderColor: c.borde, color: c.accion, fontWeight: 400, '&:hover': { backgroundColor: c.banda, borderColor: c.accion } } },
			],
		},
		MuiOutlinedInput: {
			styleOverrides: {
				// Selectores completos (clase + clase + clase): con '&.Mui-focused fieldset' ganaba la regla de MUI
				// y el foco salía verde de 2 px. DESIGN.md: borde marino de 1 px con anillo #EAF0F8.
				root: {
					borderRadius: 4,
					'& .MuiOutlinedInput-notchedOutline': { borderColor: c.borde },
					'&.Mui-focused': { boxShadow: `0 0 0 3px ${c.accionSuave}` },
					'&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.accion, borderWidth: 1 },
					'&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: c.error, borderWidth: 1 },
					'&.Mui-error.Mui-focused': { boxShadow: `0 0 0 3px ${c.errorFondo}` },
				},
			},
		},
		// Apagadores: encendido en marino (el verde por defecto de "primary" casi no se ve sobre blanco).
		MuiSwitch: {
			styleOverrides: {
				switchBase: {
					'&.Mui-checked': { color: c.sobreAccion },
					'&.Mui-checked + .MuiSwitch-track': { backgroundColor: c.accion, opacity: 1 },
					'&.Mui-disabled + .MuiSwitch-track': { opacity: 0.45 },
					'&.Mui-checked.Mui-disabled': { color: c.sobreAccion },
					'&.Mui-focusVisible .MuiSwitch-thumb': { outline: `2px solid ${c.accion}`, outlineOffset: 2 },
				},
				// Apagado: gris de 3.4:1 sobre blanco (mínimo 3:1 para controles)
				track: { backgroundColor: c.apagado, opacity: 1 },
				thumb: { boxShadow: '0 1px 2px rgba(15,35,64,.25)' },
			},
		},
		MuiChip: { styleOverrides: { root: { borderRadius: 9999, fontSize: 12 } } },
		MuiTableCell: {
			styleOverrides: {
				root: { borderColor: c.linea, fontSize: 14, padding: '12px 16px' },
				head: { background: c.banda, color: c.texto3, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' },
				sizeSmall: { fontSize: 13, padding: '6px 12px' },
			},
		},
		MuiDataGrid: { defaultProps: { density: 'standard' } },
	},
})

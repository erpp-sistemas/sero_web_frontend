// S13: arma el tema de MUI de NUESTRAS pantallas con los valores de ./tokens.js. (El tema anterior, congelado, está en
// ./seroTheme.js: lo usan las pantallas viejas y los módulos del otro desarrollador.)
import { createTheme } from '@mui/material/styles'

export const crearTema = (t) => {
	const c = t.colores
	return createTheme({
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
			fontFamily: t.fuentes.texto,
			fontSize: t.letra.cuerpo,
			fontWeightLight: 300,
			fontWeightRegular: 400,
			fontWeightMedium: 500,
			fontWeightBold: 500,
			h1: { fontSize: t.letra.cifra, fontWeight: t.pesos.titulo, letterSpacing: '-0.02em', lineHeight: 1.1 },
			h2: { fontSize: t.letra.seccionGrande, fontWeight: t.pesos.titulo, letterSpacing: '-0.01em' },
			h3: { fontSize: t.letra.destacado, fontWeight: 500 },
			body1: { fontSize: t.letra.cuerpo, lineHeight: 1.45 },
			body2: { fontSize: t.letra.apoyo, lineHeight: 1.45 },
			caption: { fontSize: t.letra.nota, color: c.texto3 },
			overline: { fontSize: t.letra.nota, letterSpacing: '0.04em', fontWeight: 400, color: c.texto3 },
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
				styleOverrides: { root: { color: c.accion, '&:focus-visible': { outline: `2px solid ${c.accion}`, outlineOffset: 2, borderRadius: t.esquinas.minima } } },
			},
			MuiTab: {
				styleOverrides: { root: { minHeight: 44, color: c.texto2, '&.Mui-selected': { color: c.accion } } },
			},
			MuiTabs: { styleOverrides: { indicator: { backgroundColor: c.accion, height: 2 } } },
			MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: `1px solid ${c.linea}`, borderRadius: t.esquinas.tarjeta } } },
			// Menús que se abren sobre la pantalla (autocompletados y listas desplegables): fondo blanco, borde y sombra para que no se
			// confundan con lo que hay detrás; la opción resaltada al pasar el mouse o con las flechas (2026-12-15).
			MuiAutocomplete: {
				styleOverrides: {
					paper: { backgroundColor: c.tarjeta, border: `1px solid ${c.borde}`, boxShadow: t.sombras.lista, marginTop: 4 },
					listbox: { padding: 4 },
					option: {
						borderRadius: t.esquinas.control,
						minHeight: 40,
						'&:hover': { backgroundColor: c.accionSuave },
						'&.Mui-focused': { backgroundColor: c.accionSuave },
						'&[aria-selected="true"]': { backgroundColor: c.accionSuaveHover },
						'&[aria-selected="true"].Mui-focused': { backgroundColor: c.accionSuaveHover },
					},
					noOptions: { color: c.texto2 },
				},
			},
			MuiMenu: { styleOverrides: { paper: { backgroundColor: c.tarjeta, border: `1px solid ${c.borde}`, boxShadow: t.sombras.lista } } },
			MuiMenuItem: { styleOverrides: { root: { minHeight: 40, '&:hover': { backgroundColor: c.accionSuave }, '&.Mui-focusVisible': { backgroundColor: c.accionSuave }, '&.Mui-selected': { backgroundColor: c.accionSuaveHover } } } },
			MuiButton: {
				defaultProps: { disableElevation: true },
				styleOverrides: {
					root: { height: 40, borderRadius: t.esquinas.control, paddingInline: 20 },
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
						borderRadius: t.esquinas.control,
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
					thumb: { boxShadow: t.sombras.perilla },
				},
			},
			MuiChip: { styleOverrides: { root: { borderRadius: t.esquinas.pildora, fontSize: t.letra.nota } } },
			MuiTableCell: {
				styleOverrides: {
					root: { borderColor: c.linea, fontSize: t.letra.cuerpo, padding: '12px 16px' },
					head: { background: c.banda, color: c.texto3, fontSize: t.letra.nota, textTransform: 'uppercase', letterSpacing: '0.04em' },
					sizeSmall: { fontSize: t.letra.apoyo, padding: '6px 12px' },
				},
			},
			MuiDataGrid: { defaultProps: { density: 'standard' } },
		},
	})
}

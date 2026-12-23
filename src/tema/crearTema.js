// S13: arma el tema de MUI de NUESTRAS pantallas con los valores de ./tokens.js, uno por tema (claro y oscuro). (El tema
// anterior, congelado, está en ./seroTheme.js: lo usan las pantallas viejas y los módulos del otro desarrollador.)
import { createTheme } from '@mui/material/styles'
import { altos } from './nombres'

export const crearTema = (t, modo = 'light') => {
	const c = t.colores
	// Avisos: fondo tenue, letra de lectura normal y el color solo en el ícono (plan, 2.1: "la interfaz sin color").
	const avisoDe = (color, fondo) => ({ color: c.tinta, backgroundColor: fondo, '& .MuiAlert-icon': { color } })
	const flotante = { backgroundColor: c.flotante, backgroundImage: 'none', border: `1px solid ${c.linea}` }
	return createTheme({
		palette: {
			mode: modo,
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
		// El sx de MUI multiplica por este número; las esquinas de siempre salen de ./tokens.js
		shape: { borderRadius: t.esquinas.control },
		typography: {
			fontFamily: t.fuentes.texto,
			fontSize: t.letra.cuerpo,
			fontWeightLight: 300,
			fontWeightRegular: 400,
			fontWeightMedium: 500,
			fontWeightBold: 600,
			h1: { fontSize: t.letra.pagina, fontWeight: t.pesos.titulo, letterSpacing: '-0.02em', lineHeight: 1.2 },
			h2: { fontSize: t.letra.subtitulo, fontWeight: t.pesos.titulo, letterSpacing: '-0.01em', lineHeight: 1.3 },
			h3: { fontSize: t.letra.tituloTarjeta, fontWeight: t.pesos.titulo },
			h6: { fontSize: t.letra.subtitulo, fontWeight: t.pesos.titulo, letterSpacing: '-0.01em' }, // título de los diálogos
			body1: { fontSize: t.letra.cuerpo, lineHeight: 1.45 },
			body2: { fontSize: t.letra.apoyo, lineHeight: 1.45 },
			caption: { fontSize: t.letra.nota, color: c.texto3 },
			overline: { fontSize: t.letra.nota, letterSpacing: 0, textTransform: 'none', fontWeight: 500, color: c.texto3 },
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
			MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: `1px solid ${c.linea}`, borderRadius: t.esquinas.tarjeta, boxShadow: t.sombras.tarjeta, backgroundImage: 'none' } } },
			MuiDialog: { styleOverrides: { paper: { ...flotante, boxShadow: t.sombras.buscador } } },
			MuiDialogTitle: { styleOverrides: { root: { fontSize: t.letra.subtitulo, fontWeight: t.pesos.titulo } } },
			MuiDrawer: { styleOverrides: { paper: { backgroundColor: c.flotante, backgroundImage: 'none', borderRadius: 0 } } },
			MuiPopover: { styleOverrides: { paper: { ...flotante, boxShadow: t.sombras.menu } } },
			// Menús que se abren sobre la pantalla (autocompletados y listas desplegables): fondo propio, borde y sombra para que no se
			// confundan con lo que hay detrás; la opción resaltada al pasar el mouse o con las flechas (2026-12-15).
			MuiAutocomplete: {
				styleOverrides: {
					paper: { ...flotante, boxShadow: t.sombras.lista, marginTop: 4 },
					listbox: { padding: 4 },
					option: {
						borderRadius: t.esquinas.control,
						minHeight: altos.control,
						'&:hover': { backgroundColor: c.accionSuave },
						'&.Mui-focused': { backgroundColor: c.accionSuave },
						'&[aria-selected="true"]': { backgroundColor: c.accionSuaveHover },
						'&[aria-selected="true"].Mui-focused': { backgroundColor: c.accionSuaveHover },
					},
					noOptions: { color: c.texto2 },
				},
			},
			MuiMenu: { styleOverrides: { paper: { ...flotante, boxShadow: t.sombras.lista }, list: { padding: 4 } } },
			MuiMenuItem: { styleOverrides: { root: { minHeight: altos.control, borderRadius: t.esquinas.control, '&:hover': { backgroundColor: c.accionSuave }, '&.Mui-focusVisible': { backgroundColor: c.accionSuave }, '&.Mui-selected': { backgroundColor: c.accionSuaveHover } } } },
			// Botones (plan, 2.1): principal con relleno marino, secundario tintado y sin borde, el de menor peso solo con letra.
			MuiButton: {
				defaultProps: { disableElevation: true },
				styleOverrides: {
					root: { height: altos.control, borderRadius: t.esquinas.control, paddingInline: 16 },
					containedPrimary: {
						'&:hover': { backgroundColor: c.accionHover },
						'&:active': { backgroundColor: c.accionPresionado },
						'&.Mui-disabled': { backgroundColor: c.accionDeshabilitadaFondo, color: c.accionDeshabilitadaTexto },
					},
					textPrimary: { color: c.accion, '&:hover': { backgroundColor: c.accionSuave } },
				},
				variants: [
					{
						props: { variant: 'outlined' },
						style: {
							border: '1px solid transparent',
							color: c.accion,
							backgroundColor: c.accionSuave,
							'&:hover': { backgroundColor: c.accionSuaveHover, borderColor: 'transparent' },
							'&.Mui-disabled': { backgroundColor: c.accionDeshabilitadaFondo, color: c.accionDeshabilitadaTexto, borderColor: 'transparent' },
						},
					},
					{ props: { variant: 'outlined', color: 'error' }, style: { color: c.error, backgroundColor: c.errorFondo, '&:hover': { backgroundColor: c.errorFondo, borderColor: c.errorLinea } } },
					{ props: { variant: 'contained', color: 'error' }, style: { color: c.sobreAccion, backgroundColor: c.errorRelleno, '&:hover': { backgroundColor: c.errorHover } } },
				],
			},
			MuiInputBase: { styleOverrides: { input: { '&::placeholder': { color: c.texto3, opacity: 1 } } } }, // MUI lo deja al 42 %: no cumple AA
			MuiOutlinedInput: {
				styleOverrides: {
					// Selectores completos (clase + clase + clase): con '&.Mui-focused fieldset' ganaba la regla de MUI
					// y el foco salía verde de 2 px. DESIGN.md: borde marino de 1 px con anillo tenue.
					root: {
						borderRadius: t.esquinas.control,
						minHeight: altos.control,
						backgroundColor: c.tarjeta,
						'& .MuiOutlinedInput-notchedOutline': { borderColor: c.borde },
						'&.Mui-focused': { boxShadow: `0 0 0 3px ${c.accionSuave}` },
						'&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.accion, borderWidth: 1 },
						'&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: c.error, borderWidth: 1 },
						'&.Mui-error.Mui-focused': { boxShadow: `0 0 0 3px ${c.errorFondo}` },
						'&.Mui-disabled': { backgroundColor: c.banda },
					},
					inputSizeSmall: { paddingTop: 7.5, paddingBottom: 7.5 },
				},
			},
			MuiFormLabel: { styleOverrides: { root: { color: c.texto2, '&.Mui-focused': { color: c.accion } } } },
			MuiCheckbox: { styleOverrides: { root: { color: c.texto3, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: c.accion }, '&.Mui-disabled': { color: c.deshabilitado } } } },
			MuiRadio: { styleOverrides: { root: { color: c.texto3, '&.Mui-checked': { color: c.accion }, '&.Mui-disabled': { color: c.deshabilitado } } } },
			// Apagadores: encendido en marino (el verde por defecto de "primary" casi no se ve sobre blanco).
			MuiSwitch: {
				styleOverrides: {
					switchBase: {
						'&.Mui-checked': { color: c.sobreAccion },
						'&.Mui-checked + .MuiSwitch-track': { backgroundColor: c.accionRelleno, opacity: 1 },
						'&.Mui-disabled + .MuiSwitch-track': { opacity: 0.45 },
						'&.Mui-checked.Mui-disabled': { color: c.sobreAccion },
						'&.Mui-focusVisible .MuiSwitch-thumb': { outline: `2px solid ${c.accion}`, outlineOffset: 2 },
					},
					// Apagado: gris de 3:1 o más sobre la tarjeta (mínimo para controles)
					track: { backgroundColor: c.apagado, opacity: 1 },
					thumb: { color: c.sobreAccion, boxShadow: t.sombras.perilla },
				},
			},
			MuiChip: { styleOverrides: { root: { borderRadius: t.esquinas.pildora, fontSize: t.letra.nota } } },
			MuiAlert: {
				styleOverrides: {
					root: { boxShadow: 'none', borderColor: 'transparent' },
					standardSuccess: avisoDe(c.exito, c.exitoFondo),
					standardWarning: avisoDe(c.aviso, c.avisoFondo),
					standardError: avisoDe(c.error, c.errorFondo),
					standardInfo: avisoDe(c.accion, c.accionSuave),
				},
			},
			MuiTooltip: { styleOverrides: { tooltip: { borderRadius: t.esquinas.control, fontSize: t.letra.nota } } },
			// Toda tabla dentro de su contenedor se ve como tarjeta sobre el lienzo gris.
			MuiTableContainer: { styleOverrides: { root: { backgroundColor: c.tarjeta } } },
			MuiTableCell: {
				styleOverrides: {
					root: { borderColor: c.linea, fontSize: t.letra.cuerpo, padding: '12px 16px' },
					head: { background: c.banda, color: c.texto2, fontSize: t.letra.nota, fontWeight: 500, lineHeight: 1.35 },
					sizeSmall: { fontSize: t.letra.apoyo, padding: '6px 12px' },
				},
			},
			MuiTableRow: { styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: c.banda }, '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: c.seleccion } } } },
			MuiDataGrid: { defaultProps: { density: 'standard' } },
		},
	})
}

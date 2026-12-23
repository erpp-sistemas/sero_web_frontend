// S02-H2.1: aplica el tema nuevo solo a su contenido. Las pantallas viejas siguen con el tema de src/theme.js.
// S13: toma el tema de la hoja donde está (claro, oscuro o, dentro de una pantalla vieja o del otro desarrollador, el anterior).
import PropTypes from 'prop-types'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import { crearTema } from './crearTema'
import { conMarca, useHoja } from './hojas'
import { seroTheme } from './seroTheme'
import { temas } from './tokens'

// La letra también en diálogos, paneles y menús: se abren fuera de la hoja y heredaban "Source Sans Pro", que nunca se carga.
const conLetra = (t, modo) => createTheme(crearTema(t, modo), { components: { MuiPaper: { styleOverrides: { root: { fontFamily: t.fuentes.texto } } } } })

const TEMAS = {
	claro: conMarca(conLetra(temas.claro, 'light'), 'claro'),
	oscuro: conMarca(conLetra(temas.oscuro, 'dark'), 'oscuro'),
	anterior: conMarca(seroTheme, 'anterior'),
}

const TemaSero = ({ children }) => <ThemeProvider theme={TEMAS[useHoja()] ?? TEMAS.claro}>{children}</ThemeProvider>

TemaSero.propTypes = { children: PropTypes.node }

export default TemaSero

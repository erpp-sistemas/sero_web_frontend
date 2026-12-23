// S02-H2.1: aplica el tema nuevo solo a su contenido. Las pantallas viejas siguen con el tema de src/theme.js.
// S13: toma el tema de la hoja donde está. Dentro de una pantalla vieja o del otro desarrollador usa el tema anterior.
import PropTypes from 'prop-types'
import { ThemeProvider, createTheme } from '@mui/material/styles'
import { crearTema } from './crearTema'
import { conMarca, useHoja } from './hojas'
import { seroTheme } from './seroTheme'
import { temas } from './tokens'

const temaMarco = crearTema(temas.claro)
// La letra también en diálogos, paneles y menús: se abren fuera de la hoja y heredaban "Source Sans Pro", que nunca se carga.
const conLetra = createTheme(temaMarco, { components: { MuiPaper: { styleOverrides: { root: { fontFamily: temas.claro.fuentes.texto } } } } })

const TEMAS = {
	claro: conMarca(conLetra, 'claro'),
	anterior: conMarca(seroTheme, 'anterior'),
}

const TemaSero = ({ children }) => <ThemeProvider theme={TEMAS[useHoja()] ?? temaMarco}>{children}</ThemeProvider>

TemaSero.propTypes = { children: PropTypes.node }

export default TemaSero

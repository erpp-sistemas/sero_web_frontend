import PropTypes from 'prop-types'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { conMarca } from './hojas'
import { seroTheme } from './seroTheme'
import { temas } from './tokens'

// DESIGN.md de la raíz de erpp-ser0. Alcance local, también en portales;
// no cambia el tema de las pantallas heredadas ni de las notificaciones.
// S13: usa el "tema anterior", congelado en tokens.js, hasta que se revisen estas pantallas con el estilo nuevo.
const c = temas.anterior.colores
const tema = conMarca(createTheme(seroTheme, {
  typography: {
    h4: { fontSize: 22, fontWeight: 300 },
    h5: { fontSize: 20, fontWeight: 300 },
    h6: { fontSize: 16, fontWeight: 500 },
  },
  components: {
    MuiTypography: { styleOverrides: { root: { fontFeatureSettings: '"tnum"' } } },
    MuiPaper: { styleOverrides: { root: { boxShadow: 'none' } } },
    MuiCardContent: { styleOverrides: { root: { padding: 24, '&:last-child': { paddingBottom: 24 } } } },
    MuiAccordion: { styleOverrides: { root: { '&:before': { display: 'none' } } } },
    MuiDialog: { styleOverrides: { paper: { boxShadow: '0 8px 24px rgba(15,35,64,.10)' } } },
    MuiPopover: { styleOverrides: { paper: { boxShadow: '0 8px 24px rgba(15,35,64,.10)' } } },
    MuiButton: { styleOverrides: {
      root: { minHeight: 40, height: 'auto', whiteSpace: 'normal' },
      outlinedError: { color: c.error, borderColor: c.errorLinea, '&:hover': { color: c.error, borderColor: c.error, backgroundColor: c.errorFondo } },
    } },
    MuiIconButton: { styleOverrides: { root: { minWidth: 40, minHeight: 40 } } },
    MuiOutlinedInput: { styleOverrides: { root: { minHeight: 40 }, input: { padding: '10px 14px' }, multiline: { padding: 0 } } },
    MuiChip: { styleOverrides: {
      root: { fontWeight: 400, color: c.accion, backgroundColor: c.accionSuave, '& .MuiChip-icon': { color: 'inherit' } },
      colorSuccess: { color: c.exito, backgroundColor: c.exitoFondo },
      colorWarning: { color: c.aviso, backgroundColor: c.avisoFondo },
      colorError: { color: c.error, backgroundColor: c.errorFondo },
    } },
    MuiAlert: { styleOverrides: {
      standardSuccess: { color: c.exito, backgroundColor: c.exitoFondo, '& .MuiAlert-icon': { color: c.exito } },
      standardWarning: { color: c.aviso, backgroundColor: c.avisoFondo, '& .MuiAlert-icon': { color: c.aviso } },
      standardError: { color: c.error, backgroundColor: c.errorFondo, '& .MuiAlert-icon': { color: c.error } },
      standardInfo: { color: c.accion, backgroundColor: c.accionSuave, '& .MuiAlert-icon': { color: c.accion } },
    } },
    MuiTableRow: { styleOverrides: { root: {
      '&:hover': { backgroundColor: c.banda },
      '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: c.accionSuave },
      '&.Mui-selected > td:first-of-type': { boxShadow: `inset 2px 0 ${c.accion}` },
    } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 400 } } },
  },
}), 'anterior')

export default function TemaModulosSero({ children }) {
  return <ThemeProvider theme={tema}>{children}</ThemeProvider>
}
TemaModulosSero.propTypes = { children: PropTypes.node }

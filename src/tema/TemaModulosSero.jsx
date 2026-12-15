import PropTypes from 'prop-types'
import { createTheme, ThemeProvider } from '@mui/material/styles'
import { seroTheme } from './seroTheme'

// DESIGN.md de la raíz de erpp-ser0. Alcance local, también en portales;
// no cambia el tema de las pantallas heredadas ni de las notificaciones.
const tema = createTheme(seroTheme, {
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
      outlinedError: { color: '#B42318', borderColor: '#F3C5C1', '&:hover': { color: '#B42318', borderColor: '#B42318', backgroundColor: '#FEECEB' } },
    } },
    MuiIconButton: { styleOverrides: { root: { minWidth: 40, minHeight: 40 } } },
    MuiOutlinedInput: { styleOverrides: { root: { minHeight: 40 }, input: { padding: '10px 14px' }, multiline: { padding: 0 } } },
    MuiChip: { styleOverrides: {
      root: { fontWeight: 400, color: '#254061', backgroundColor: '#EAF0F8', '& .MuiChip-icon': { color: 'inherit' } },
      colorSuccess: { color: '#1E7A47', backgroundColor: '#E8FBEF' },
      colorWarning: { color: '#9A5B00', backgroundColor: '#FFF4DE' },
      colorError: { color: '#B42318', backgroundColor: '#FEECEB' },
    } },
    MuiAlert: { styleOverrides: {
      standardSuccess: { color: '#1E7A47', backgroundColor: '#E8FBEF', '& .MuiAlert-icon': { color: '#1E7A47' } },
      standardWarning: { color: '#9A5B00', backgroundColor: '#FFF4DE', '& .MuiAlert-icon': { color: '#9A5B00' } },
      standardError: { color: '#B42318', backgroundColor: '#FEECEB', '& .MuiAlert-icon': { color: '#B42318' } },
      standardInfo: { color: '#254061', backgroundColor: '#EAF0F8', '& .MuiAlert-icon': { color: '#254061' } },
    } },
    MuiTableRow: { styleOverrides: { root: {
      '&:hover': { backgroundColor: '#F8FAFD' },
      '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: '#EAF0F8' },
      '&.Mui-selected > td:first-of-type': { boxShadow: 'inset 2px 0 #254061' },
    } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 400 } } },
  },
})

export default function TemaModulosSero({ children }) {
  return <ThemeProvider theme={tema}>{children}</ThemeProvider>
}
TemaModulosSero.propTypes = { children: PropTypes.node }

import PropTypes from "prop-types";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { seroTheme } from "./seroTheme";

// Variante local para módulos de atención sobre fondo claro, incluidos sus diálogos.
const temaAzul = createTheme(seroTheme, {
  palette: {
    primary: { ...seroTheme.palette.secondary },
    success: { ...seroTheme.palette.secondary },
  },
});

export default function TemaSeroAzul({ children }) {
  return <ThemeProvider theme={temaAzul}>{children}</ThemeProvider>;
}
TemaSeroAzul.propTypes = { children: PropTypes.node };

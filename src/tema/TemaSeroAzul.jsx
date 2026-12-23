import PropTypes from "prop-types";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { conMarca } from "./hojas";
import { seroTheme } from "./seroTheme";

// Variante local para módulos de atención sobre fondo claro, incluidos sus diálogos.
// S13: usa el "tema anterior", congelado en tokens.js, hasta que se revise con el estilo nuevo.
const temaAzul = conMarca(createTheme(seroTheme, {
  palette: {
    primary: { ...seroTheme.palette.secondary },
    success: { ...seroTheme.palette.secondary },
  },
}), "anterior");

export default function TemaSeroAzul({ children }) {
  return <ThemeProvider theme={temaAzul}>{children}</ThemeProvider>;
}
TemaSeroAzul.propTypes = { children: PropTypes.node };

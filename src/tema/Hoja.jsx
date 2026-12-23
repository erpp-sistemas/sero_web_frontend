// S13: envuelve la pantalla en su hoja (ver hojas.js). No agrega ningún elemento: la marca data-tema va en main.
import { useCallback } from 'react'
import PropTypes from 'prop-types'
import { ThemeProvider } from '@mui/material/styles'
import { ContextoHoja, conMarca } from './hojas'

const Hoja = ({ hoja, children }) => {
	const tema = useCallback((exterior) => conMarca(exterior, hoja), [hoja])
	return (
		<ContextoHoja.Provider value={hoja}>
			<ThemeProvider theme={tema}>{children}</ThemeProvider>
		</ContextoHoja.Provider>
	)
}

Hoja.propTypes = { hoja: PropTypes.oneOf(['claro', 'oscuro', 'anterior']), children: PropTypes.node }

export default Hoja

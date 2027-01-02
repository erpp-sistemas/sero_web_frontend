// S18: la hoja para revisar la impresora antes de generar. No necesita ninguna entrega ni lleva datos de nadie.
import PropTypes from 'prop-types'
import { Alert, Box, Button, Typography } from '@mui/material'
import { pruebaImpresionAntesRequest } from '../../api/fichasBeta'
import { Tarjeta } from '../../components/piezas'
import { colores } from '../../tema/nombres'
import { useDescarga } from './comun'

const PruebaImpresion = ({ ctx, mes }) => {
	const { bajando, error, bajar } = useDescarga()
	return (
		<Tarjeta id="fichas-impresora" data-ayuda="fichas-impresora" titulo="Revisar la impresora" sx={{ mt: 2 }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 1.5, alignItems: 'center' }}>
				<Typography sx={{ color: colores.texto2, flex: '1 1 320px' }}>Imprime esta hoja antes de generar. Dice si la impresora respeta el tamaño y cómo se verán las fotos en la siguiente entrega.</Typography>
				<Button variant="outlined" disabled={bajando} onClick={() => bajar(() => pruebaImpresionAntesRequest(ctx, mes), 'Prueba de impresión.pdf')}>{bajando ? 'Preparando…' : 'Descargar la prueba de impresión (PDF)'}</Button>
			</Box>
			{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
		</Tarjeta>
	)
}
PruebaImpresion.propTypes = { ctx: PropTypes.object.isRequired, mes: PropTypes.string.isRequired }
export default PruebaImpresion

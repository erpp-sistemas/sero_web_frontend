// S14-a1: periodo de la pantalla: quincenas, meses o dos fechas. Se guarda en la dirección (?desde&hasta).
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, TextField } from '@mui/material'
import { Pill } from '../../../components/piezas'
import { periodos } from './utilidades'

const FECHA = /^20\d\d-\d\d-\d\d$/
const Periodo = ({ desde, hasta, onCambiar }) => {
	const [rango, setRango] = useState({ desde, hasta })
	useEffect(() => setRango({ desde, hasta }), [desde, hasta])
	const cambiar = (parte) => {
		const nuevo = { ...rango, ...parte }
		setRango(nuevo)
		if (FECHA.test(nuevo.desde) && FECHA.test(nuevo.hasta) && nuevo.desde <= nuevo.hasta) onCambiar(nuevo)
	}
	const alReves = rango.desde && rango.hasta && rango.desde > rango.hasta
	return (
		<Box role="group" aria-label="Periodo" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'flex-start' }}>
			{periodos().map((p) => <Pill key={p.clave} alto={36} texto={p.texto} activo={p.desde === desde && p.hasta === hasta} onClick={() => onCambiar({ desde: p.desde, hasta: p.hasta })} />)}
			<Box sx={{ display: 'flex', gap: 1, mt: { xs: 0.75, sm: 0 } }}>
				<TextField type="date" size="small" label="Desde" value={rango.desde} onChange={(e) => cambiar({ desde: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ width: 150, flexShrink: 1 }} />
				<TextField type="date" size="small" label="Hasta" value={rango.hasta} onChange={(e) => cambiar({ hasta: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ width: 150, flexShrink: 1 }} error={Boolean(alReves)} helperText={alReves ? 'Es antes de la inicial' : undefined} />
			</Box>
		</Box>
	)
}
Periodo.propTypes = { desde: PropTypes.string.isRequired, hasta: PropTypes.string.isRequired, onCambiar: PropTypes.func.isRequired }
export default Periodo

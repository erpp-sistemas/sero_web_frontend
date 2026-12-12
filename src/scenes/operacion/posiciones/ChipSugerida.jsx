// Revisión UX 2026-12: estado de la posición sugerida en palabras de operación.
import PropTypes from 'prop-types'
import { Tooltip } from '@mui/material'
import { ChipEstado } from '../../usuarios/componentes/comunes'

const ChipSugerida = ({ verificada }) => (
	verificada ? (
		<Tooltip title="2 o más visitas coinciden a menos de 30 m (o la corrigió una persona)">
			<span><ChipEstado tipo="exito">Confiable</ChipEstado></span>
		</Tooltip>
	) : (
		<Tooltip title="Sale de una sola visita: revisa el mapa antes de usarla">
			<span><ChipEstado tipo="neutro">De una visita</ChipEstado></span>
		</Tooltip>
	)
)
ChipSugerida.propTypes = { verificada: PropTypes.bool }

export default ChipSugerida

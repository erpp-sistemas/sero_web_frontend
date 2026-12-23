// S08 De dónde sale la comisión: el porcentaje capturado en Configuración › Plazas y servicios, el vigente en cada mes. Sin captura no hay número:
// se dice y, a quien puede, se le da el enlace para capturarlo.
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { pesos } from '../gerente/comun'
import { Accion } from '../gerente/piezas'
import { porcentajes, textoSinPorcentaje } from './textoComision'

export const Capturar = ({ p, onCapturar, sx }) => (onCapturar ? <Accion onClick={() => onCapturar(p)} aria-label={`Capturar el porcentaje de comisión de ${p.nombre}`} sx={sx}>Capturar ›</Accion> : null)
Capturar.propTypes = { p: PropTypes.object.isRequired, onCapturar: PropTypes.func, sx: PropTypes.object }

// Celda de la tabla de plazas.
export const Comision = ({ p, falla, onCapturar }) => {
	if (!p.comision) return <Box component="span" sx={{ color: colores.texto2, whiteSpace: 'normal' }}>{textoSinPorcentaje(p, falla)}{!falla && <><br /><Capturar p={p} onCapturar={onCapturar} /></>}</Box>
	if (!p.pagos.pagos) return '—'
	return <>{pesos(p.comision.comision)}<Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto3 }}>{porcentajes(p.comision)}</Box></>
}
Comision.propTypes = { p: PropTypes.object.isRequired, falla: PropTypes.bool, onCapturar: PropTypes.func }

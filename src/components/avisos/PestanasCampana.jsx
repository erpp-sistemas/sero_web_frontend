// S20-c Pestañas de la campana: "Avisos de SERO" (nuestra) y "SOS y soporte" (la de siempre, que llega en `children` y no cambia).
// Quien solo tiene una de las dos ve esa, sin pestañas. Se abre en la de SERO, salvo que haya un SOS abierto, solo haya
// novedades en la otra o los avisos de SERO todavía no lleguen.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Tab, Tabs, Typography } from '@mui/material'
import { colores, letra } from '../../tema/nombres'
import ListaAvisos from './ListaAvisos'

const conNumero = (texto, n) => (n ? `${texto} (${n > 99 ? '99+' : n})` : texto)

const PestanasCampana = ({ avisos, otra, haySos, sinLeer, onCerrar, children }) => {
	const [elegida, setElegida] = useState(null)
	if (!avisos.activo) return children
	const lista = <ListaAvisos onIr={onCerrar} novedades={avisos.novedades} delServidor={avisos.delServidor} />
	if (!otra) return <><Typography variant="h3" component="h2" sx={{ px: 2, pt: 2, pb: avisos.delServidor ? 0 : 1 }}>Avisos de SERO</Typography>{lista}</>
	// Sin avisos que lleguen y sin nada nuevo de este lado, se abre en la otra.
	const vacia = avisos.estado !== 'activo' && !avisos.novedades?.sinLeer
	const actual = elegida ?? (haySos || vacia || (sinLeer && !avisos.nuevos) ? 'otra' : 'sero')
	return (
		<>
			<Tabs value={actual} onChange={(_, v) => setElegida(v)} variant="fullWidth" aria-label="Notificaciones" sx={{ borderBottom: `1px solid ${colores.linea}` }}>
				<Tab value="sero" id="campana-sero" aria-controls="campana-panel" label={conNumero('Avisos de SERO', avisos.nuevos)} sx={{ textTransform: 'none', fontSize: letra.cuerpo }} />
				<Tab value="otra" id="campana-otra" aria-controls="campana-panel" label={conNumero('SOS y soporte', sinLeer)} sx={{ textTransform: 'none', fontSize: letra.cuerpo }} />
			</Tabs>
			<Box role="tabpanel" id="campana-panel" aria-labelledby={`campana-${actual}`}>{actual === 'sero' ? lista : children}</Box>
		</>
	)
}
PestanasCampana.propTypes = {
	avisos: PropTypes.shape({ activo: PropTypes.bool, delServidor: PropTypes.bool, novedades: PropTypes.object, estado: PropTypes.string, nuevos: PropTypes.number }).isRequired, otra: PropTypes.bool, haySos: PropTypes.bool, sinLeer: PropTypes.number, onCerrar: PropTypes.func, children: PropTypes.node,
}
export default PestanasCampana

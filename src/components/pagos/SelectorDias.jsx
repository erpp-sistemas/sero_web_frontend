// S08-a1: chips "60 · 90 · 120 · Otro" (las opciones las da el servidor) para elegir con cuántos días después de la visita se calculan
// los pagos válidos. Lo usan Pagos válidos (beta), Hoy en campo y Desempeño (y los tableros).
//   - conBoton: "Otro" se aplica con "Usar" o Enter (la pantalla recalcula al momento). Sin él, cada cambio va al borrador de la
//     pantalla, que tiene su propio botón "Calcular"; vacío = null.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, ButtonBase, Link, Skeleton, TextField, Typography } from '@mui/material'
import { colores, esquinas, letra } from '../../tema/nombres'
import { diasDeTexto, diasValidos } from '../../hooks/useDiasPagos'

const Chip = ({ activo, texto, onClick }) => (
	<ButtonBase onClick={onClick} aria-pressed={activo}
		sx={{
			height: 32, px: 1.5, borderRadius: esquinas.pildora, fontSize: letra.apoyo, fontFeatureSettings: '"tnum"', border: `1px solid ${activo ? colores.marino : colores.borde}`,
			bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2, '&:hover': { bgcolor: activo ? colores.seleccion : colores.banda },
		}}>
		{texto}
	</ButtonBase>
)
Chip.propTypes = { activo: PropTypes.bool, texto: PropTypes.node, onClick: PropTypes.func }

const SelectorDias = ({ preferencia, valor, onCambio, conBoton = false, etiqueta = 'Días válidos después de la visita', etiquetaVisible = true }) => {
	const { pref, error, reintentar, sinRecordar } = preferencia
	const deLista = valor === null || Boolean(pref?.opciones.includes(valor))
	const [otro, setOtro] = useState(false)
	const [texto, setTexto] = useState('')
	useEffect(() => { if (pref && valor !== null && !pref.opciones.includes(valor)) setTexto(String(valor)) }, [pref, valor])
	const enOtro = otro || !deLista
	const n = diasDeTexto(texto)
	const mal = texto !== '' && pref && !diasValidos(n, pref)
	const aplicar = () => { if (diasValidos(n, pref)) { setOtro(false); onCambio(n) } }

	return (
		<Box role="group" aria-label={etiqueta}>
			{etiquetaVisible && <Typography aria-hidden="true" sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 0.5 }}>{etiqueta}</Typography>}
			{error ? (
				<Typography role="alert" sx={{ fontSize: letra.apoyo, color: colores.error }}>{error} <Link component="button" type="button" onClick={reintentar} sx={{ fontSize: letra.apoyo, verticalAlign: 'baseline' }}>Reintentar</Link></Typography>
			) : !pref ? <Skeleton variant="rounded" width={210} height={32} aria-label="Cargando las opciones de días" /> : (
				<Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
					{pref.opciones.map((d) => <Chip key={d} texto={d} activo={!enOtro && d === valor} onClick={() => { setOtro(false); setTexto(''); onCambio(d) }} />)}
					<Chip texto="Otro" activo={enOtro} onClick={() => { if (!enOtro) { setOtro(true); setTexto(''); if (!conBoton) onCambio(null) } }} />
					{enOtro && (
						<Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
							<TextField size="small" value={texto} autoFocus={otro} error={Boolean(mal)}
								onChange={(e) => {
									const t = e.target.value.replace(/\D/g, '').slice(0, 4)
									setTexto(t)
									if (!conBoton) { setOtro(true); onCambio(diasDeTexto(t)) }
								}}
								onKeyDown={(e) => { if (conBoton && e.key === 'Enter') { e.preventDefault(); aplicar() } }}
								inputProps={{ 'aria-label': `Otro número de días, de ${pref.minimo} a ${pref.maximo}`, inputMode: 'numeric', style: { width: 40, padding: '5.5px 8px', fontSize: letra.apoyo } }} />
							{conBoton && (otro || n !== valor) && <Button size="small" onClick={aplicar} disabled={!diasValidos(n, pref)} sx={{ minWidth: 0 }}>Usar</Button>}
						</Box>
					)}
				</Box>
			)}
			{mal && <Typography role="alert" sx={{ fontSize: letra.nota, color: colores.error, mt: 0.5 }}>Escribe de {pref.minimo} a {pref.maximo} días.</Typography>}
			{sinRecordar && <Typography role="status" sx={{ fontSize: letra.nota, color: colores.aviso, mt: 0.5 }}>No se pudo guardar tu elección; vale solo mientras estés aquí.</Typography>}
		</Box>
	)
}
SelectorDias.propTypes = {
	preferencia: PropTypes.shape({ pref: PropTypes.object, error: PropTypes.string, reintentar: PropTypes.func, sinRecordar: PropTypes.bool }).isRequired,
	valor: PropTypes.number,
	onCambio: PropTypes.func.isRequired,
	conBoton: PropTypes.bool,
	etiqueta: PropTypes.string,
	etiquetaVisible: PropTypes.bool,
}

export default SelectorDias

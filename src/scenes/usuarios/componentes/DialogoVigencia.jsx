// S07-g: capturar o cambiar una vigencia de "No lleva registro de jornada": desde, hasta (opcional) y motivo.
// El error del servidor se muestra dentro del diálogo, sin perder lo escrito.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'

const DialogoVigencia = ({ vigencia, onCerrar, onGuardar }) => {
	const nueva = !vigencia.id_vigencia
	const [desde, setDesde] = useState(vigencia.desde ?? '')
	const [hasta, setHasta] = useState(vigencia.hasta ?? '')
	const [motivo, setMotivo] = useState(vigencia.motivo ?? '')
	const [ocupado, setOcupado] = useState(false)
	const [error, setError] = useState('')
	const [revisado, setRevisado] = useState(false)
	const alReves = Boolean(desde && hasta && hasta < desde)
	// El botón solo aparece cuando hay algo que guardar; lo que falte se dice al tocarlo.
	const hayCambio = desde !== (vigencia.desde ?? '') || hasta !== (vigencia.hasta ?? '') || motivo.trim() !== (vigencia.motivo ?? '')

	const enviar = async () => {
		setRevisado(true)
		if (!desde || !motivo.trim() || alReves) return
		setOcupado(true)
		setError('')
		try {
			await onGuardar({ desde, hasta: hasta || null, motivo: motivo.trim() })
		} catch (e) {
			setError(mensajeDeError(e))
			setOcupado(false)
		}
	}

	return (
		<Dialog open onClose={ocupado ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="vigencia-titulo">
			<DialogTitle id="vigencia-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>{nueva ? 'No lleva registro de jornada' : 'Cambiar vigencia'}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
					Desde la fecha de inicio no se le marcan faltas. Antes de ella se evalúa como cualquiera. Confirma con quien lleve lo legal que la excepción aplica.
				</Typography>
				<TextField type="date" size="small" required label="Desde" value={desde} onChange={(e) => setDesde(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ min: '2000-01-01' }} sx={{ mt: 0.5 }}
					error={revisado && !desde} helperText={revisado && !desde ? 'Escribe desde qué día.' : undefined} />
				<TextField type="date" size="small" label="Hasta (opcional)" value={hasta} onChange={(e) => setHasta(e.target.value)} InputLabelProps={{ shrink: true }} inputProps={{ min: desde || '2000-01-01' }}
					error={alReves} helperText={alReves ? 'No puede ser antes de la fecha de inicio.' : 'Vacío: sigue hasta que se le ponga fin.'} />
				<TextField size="small" required label="Motivo" placeholder="Por ejemplo: personal de confianza" value={motivo} onChange={(e) => setMotivo(e.target.value)} inputProps={{ maxLength: 300 }} multiline minRows={2}
					error={revisado && !motivo.trim()} helperText={revisado && !motivo.trim() ? 'Escribe el motivo.' : undefined} />
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={ocupado}>Cancelar</Button>
				{hayCambio && <Button variant="contained" onClick={enviar} disabled={ocupado}>{ocupado ? 'Un momento…' : 'Guardar vigencia'}</Button>}
			</DialogActions>
		</Dialog>
	)
}

DialogoVigencia.propTypes = {
	// {} para una nueva; la vigencia completa para cambiarla.
	vigencia: PropTypes.shape({ id_vigencia: PropTypes.number, desde: PropTypes.string, hasta: PropTypes.string, motivo: PropTypes.string }).isRequired,
	onCerrar: PropTypes.func.isRequired,
	onGuardar: PropTypes.func.isRequired,
}

export default DialogoVigencia

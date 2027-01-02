// S18: encender o apagar la generación real de esta plaza y servicio. Solo Superadmin.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from '@mui/material'
import { interruptorRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { colores } from '../../tema/nombres'
import { Campo } from '../usuarios/componentes/comunes'
import { nombreMes } from './comun'

const sumarMes = (m) => { const [a, n] = m.split('-').map(Number); return new Date(Date.UTC(a, n, 1)).toISOString().slice(0, 7) }

const Interruptor = ({ ctx, real, meses, siguiente, onCerrar, children }) => {
	const encender = !real.encendida
	// Los que aún no se entregan con el sistema anterior, y el que sigue al último cargado.
	const opciones = [sumarMes(meses[0].mes), ...meses.filter((m) => m.entregado_en !== 'actual').map((m) => m.mes)]
	const [desde, setDesde] = useState(opciones[1] ?? opciones[0])
	const [folio, setFolio] = useState(String(siguiente))
	const [comentario, setComentario] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const n = /^\d{1,9}$/.test(folio) ? Number(folio) : null
	const mal = !n || n < siguiente
	const guardar = async () => {
		setEnviando(true)
		setError('')
		try {
			await interruptorRequest(ctx, encender ? { activa: true, desde_mes: desde, siguiente_folio: n, comentario: comentario.trim() || null } : { activa: false, comentario: comentario.trim() || null })
			onCerrar(true)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar.'))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : () => onCerrar(false)} maxWidth="sm" fullWidth aria-labelledby="interruptor-titulo">
			<DialogTitle id="interruptor-titulo">{encender ? 'Encender la generación' : 'Apagar la generación'}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ color: colores.texto2 }}>{encender ? 'A partir del mes que elijas, las fichas se podrán generar aquí con folio. Los meses que ya se entregaron con el sistema anterior solo se pueden comparar.' : 'Ya no se podrán generar fichas aquí. Las que ya se entregaron se quedan igual y se pueden descargar.'}</Typography>
				{children}
				{encender && (
					<>
						<Campo id="desde-mes" etiqueta="Desde qué mes de pagos">
							<TextField id="desde-mes" select size="small" fullWidth value={desde} onChange={(e) => setDesde(e.target.value)}>{opciones.map((m) => <MenuItem key={m} value={m}>{nombreMes(m)}</MenuItem>)}</TextField>
						</Campo>
						<Campo id="folio" etiqueta="Siguiente folio (ej. 0360)" error={mal ? `Debe ser ${siguiente} o mayor: los anteriores ya se usaron.` : ''} ayuda="Sigue del más alto que se ha usado. Solo se puede subir.">
							<TextField id="folio" size="small" fullWidth value={folio} onChange={(e) => setFolio(e.target.value.replace(/\D/g, '').slice(0, 9))} error={mal} inputProps={{ inputMode: 'numeric' }} />
						</Campo>
					</>
				)}
				<Campo id="comentario" etiqueta="Comentario (opcional)"><TextField id="comentario" size="small" fullWidth value={comentario} onChange={(e) => setComentario(e.target.value.slice(0, 500))} /></Campo>
				{encender && <Alert severity="info">Ese mes ya no se debe hacer también con el sistema anterior (Fichas técnicas › Registro): saldría dos veces.</Alert>}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button onClick={() => onCerrar(false)} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={guardar} disabled={enviando || (encender && mal)}>{enviando ? 'Guardando…' : encender ? 'Encender' : 'Apagar'}</Button>
			</DialogActions>
		</Dialog>
	)
}
Interruptor.propTypes = { ctx: PropTypes.object.isRequired, real: PropTypes.object.isRequired, meses: PropTypes.array.isRequired, siguiente: PropTypes.number.isRequired, onCerrar: PropTypes.func.isRequired, children: PropTypes.node }

export default Interruptor

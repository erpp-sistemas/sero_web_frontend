// S14-a1: una corrección: qué se pidió contra el registro original, por qué, quién la pidió, a quién espera y qué se decidió. Las acciones salen de lo que el servidor
// dice que esta persona puede hacer (puede_decidir, puede_anular, puede_cancelar).
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, OutlinedInput, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { Accion } from '../../tableros/gerente/piezas'
import { Campo, ChipEstado } from '../../usuarios/componentes/comunes'
import { CAMPOS, TIPO_CORRECCION, cuando, fechaCorta, hora, tnum } from './utilidades'

const QUE = {
	aprobada: { titulo: 'Aprobar la corrección', boton: 'Aprobar', haciendo: 'Aprobando…', etiqueta: 'Comentario (opcional)', texto: 'El día se verá como "corregido". El registro original no cambia.' },
	rechazada: { titulo: 'Rechazar la corrección', boton: 'Rechazar', haciendo: 'Rechazando…', etiqueta: 'Por qué se rechaza', obligatorio: true, texto: 'El día se queda con lo que registró la app o el checador. La persona va a leer el motivo.' },
	anulada: { titulo: 'Anular la corrección aprobada', boton: 'Anular', haciendo: 'Anulando…', etiqueta: 'Por qué se anula', obligatorio: true, texto: 'El día vuelve a lo que tenía antes de esta corrección. No se borra: queda en el historial y en el reporte.' },
	cancelada: { titulo: 'Cancelar la solicitud', boton: 'Cancelar la solicitud', haciendo: 'Cancelando…', texto: 'El día se queda como está. Después se puede pedir otra.' },
}

export const Cambios = ({ c }) => (
	<Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, ...tnum }}>
		{CAMPOS.filter((x) => c.pedido[x.clave]).map((x) => (
			<Typography component="li" key={x.clave} sx={{ color: colores.tinta }}>
				{x.texto}: pasa de <Box component="span" sx={{ color: colores.texto2 }}>{hora(c.original[x.clave], c.fecha) ?? 'sin registro'}</Box> a <Box component="span" sx={{ fontWeight: 500 }}>{hora(c.pedido[x.clave], c.fecha)}</Box>
			</Typography>
		))}
	</Box>
)
Cambios.propTypes = { c: PropTypes.object.isRequired }

const DialogoPaso = ({ c, paso, onCerrar, hacer }) => {
	const q = QUE[paso]
	const [texto, setTexto] = useState('')
	const [falta, setFalta] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const enviar = async (e) => {
		e.preventDefault()
		if (q.obligatorio && !texto.trim()) { setFalta(true); document.getElementById('paso-comentario')?.focus(); return }
		setEnviando(true)
		setError('')
		try {
			await hacer(paso, c, texto.trim())
		} catch (err) {
			setError(mensajeDeError(err))
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="titulo-paso">
			<form onSubmit={enviar} noValidate>
				<DialogTitle id="titulo-paso" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>{q.titulo}</DialogTitle>
				<DialogContent>
					<Typography sx={{ color: colores.texto2, mb: 1 }}>{c.persona}, {fechaCorta(c.fecha)}</Typography>
					<Cambios c={c} />
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, my: 1.5 }}>{q.texto}</Typography>
					{q.etiqueta && (
						<Campo id="paso-comentario" etiqueta={q.etiqueta} obligatorio={q.obligatorio} error={falta && !texto.trim() ? 'Escríbelo: queda en el historial.' : ''}>
							<OutlinedInput id="paso-comentario" value={texto} onChange={(e) => setTexto(e.target.value)} multiline minRows={2} fullWidth autoFocus inputProps={{ maxLength: 500, 'aria-invalid': falta && !texto.trim(), 'aria-describedby': falta && !texto.trim() ? 'paso-comentario-error' : undefined }} />
						</Campo>
					)}
					{error && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Volver</Button>
					<Button type="submit" variant="contained" disabled={enviando}>{enviando ? q.haciendo : q.boton}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoPaso.propTypes = { c: PropTypes.object.isRequired, paso: PropTypes.string.isRequired, onCerrar: PropTypes.func.isRequired, hacer: PropTypes.func.isRequired }

// hacer(paso, corrección, comentario): llama a la API y recarga; si falla, lanza y el diálogo muestra el mensaje.
const Correccion = ({ c, conPersona = false, hacer }) => {
	const cancelo = c.pasos?.find((p) => p.estado === 'Cancelada') // solo en el detalle del día
	const [paso, setPaso] = useState(null)
	return (
		<Box sx={{ py: 1.5, borderTop: `1px solid ${colores.linea}` }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5, alignItems: 'center' }}>
				<Typography component="h3" sx={{ fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta, ...tnum }}>{conPersona ? `${c.persona}, ` : ''}{fechaCorta(c.fecha)}</Typography>
				<ChipEstado tipo={TIPO_CORRECCION[c.estado]}>{c.estado_texto}</ChipEstado>
				{c.fuera_de_plazo && <ChipEstado tipo="neutro">Pedida {c.dias_despues} días después</ChipEstado>}
			</Box>
			<Cambios c={c} />
			<Typography sx={{ color: colores.texto2 }}>{c.motivo}{c.comentario ? `: "${c.comentario}"` : ''}</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{c.capturo ? `La registró ${c.capturo}${c.como_reporto ? `; lo reportó por ${c.como_reporto}`.replace('por En persona', 'en persona').replace('por Llamada', 'por llamada') : ''}` : `La pidió ${c.persona}`}, {cuando(c.creado_en)}.</Typography>
			{c.espera && <Typography sx={{ fontSize: letra.apoyo, color: colores.tinta }}>{c.puede_decidir ? 'Te toca decidirla a ti.' : `${c.espera}.`}</Typography>}
			{c.decidio && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>La {c.estado === 'rechazada' ? 'rechazó' : 'aprobó'} {c.decidio}, {cuando(c.decidida_en)}{c.decision_comentario ? `: "${c.decision_comentario}"` : '.'}{c.misma_persona ? ' La registró y la decidió la misma persona.' : ''}</Typography>}
			{c.anulo && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>La anuló {c.anulo}, {cuando(c.anulada_en)}: &quot;{c.anulada_motivo}&quot;</Typography>}
			{cancelo && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>La canceló {cancelo.quien}, {cuando(cancelo.hecho_en)}.</Typography>}
			{(c.puede_decidir || c.puede_anular || c.puede_cancelar) && (
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 0.5 }}>
					{c.puede_decidir && <Accion onClick={() => setPaso('aprobada')} aria-label={`Aprobar: ${c.persona}, ${fechaCorta(c.fecha)}`}>Aprobar</Accion>}
					{c.puede_decidir && <Accion onClick={() => setPaso('rechazada')} aria-label={`Rechazar: ${c.persona}, ${fechaCorta(c.fecha)}`}>Rechazar</Accion>}
					{c.puede_cancelar && <Accion onClick={() => setPaso('cancelada')}>Cancelar la solicitud</Accion>}
					{c.puede_anular && <Accion onClick={() => setPaso('anulada')}>Anular</Accion>}
				</Box>
			)}
			{paso && <DialogoPaso c={c} paso={paso} onCerrar={() => setPaso(null)} hacer={async (...a) => { await hacer(...a); setPaso(null) }} />}
		</Box>
	)
}
Correccion.propTypes = { c: PropTypes.object.isRequired, conPersona: PropTypes.bool, hacer: PropTypes.func.isRequired }
export default Correccion

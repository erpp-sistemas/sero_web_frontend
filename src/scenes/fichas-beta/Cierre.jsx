// S18: el cierre de una entrega. Lo que se pidió y quién lo decide, los diálogos con motivo y el historial en frases.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { colores, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { Campo } from '../usuarios/componentes/comunes'
import { cuandoFue, fichas, tnum } from './comun'
import { diaDe } from './pasos'
import { Plegada } from './piezas'

// Confirma algo que no se hace solo. Con motivo (obligatorio u opcional) o sin él.
export const Confirmar = ({ titulo, children, boton, etiqueta, obligatorio = true, hacer, onCerrar, onListo }) => {
	const [texto, setTexto] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const [corto, setCorto] = useState(false)
	const guardar = async () => {
		if (etiqueta && obligatorio && texto.trim().length < 5) { setCorto(true); return }
		setEnviando(true)
		setError('')
		try { onListo(await hacer(texto.trim())) } catch (e) { setError(mensajeDeError(e, 'No se pudo guardar.')); setEnviando(false) }
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="confirmar-titulo">
			<DialogTitle id="confirmar-titulo">{titulo}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography component="div" sx={{ color: colores.texto2 }}>{children}</Typography>
				{etiqueta && (
					<Campo id="confirmar-texto" etiqueta={etiqueta} error={corto && texto.trim().length < 5 ? 'Escríbelo con 5 letras o más.' : ''}>
						<TextField id="confirmar-texto" size="small" fullWidth autoFocus multiline maxRows={5} value={texto} onChange={(e) => setTexto(e.target.value.slice(0, 300))} error={corto && texto.trim().length < 5} />
					</Campo>
				)}
				{error && <Alert severity="error">{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onCerrar} disabled={enviando}>Volver</Button><Button variant="contained" onClick={guardar} disabled={enviando}>{enviando ? 'Guardando…' : boton}</Button></DialogActions>
		</Dialog>
	)
}
Confirmar.propTypes = { titulo: PropTypes.string.isRequired, children: PropTypes.node.isRequired, boton: PropTypes.string.isRequired, etiqueta: PropTypes.string, obligatorio: PropTypes.bool, hacer: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired }

const PEDIDO = { reapertura: ['reabrirla para corregirla', 'reabrir', 'reabra'], cancelacion: ['cancelarla', 'cancelar', 'cancele'] }
export const Solicitud = ({ s, onAprobar, onRechazar, onRetirar }) => (
	<Alert severity={s.puedo_decidir ? 'warning' : 'info'} data-ayuda="fichas-solicitud" sx={{ mb: 2, '& .MuiAlert-message': { flex: 1, minWidth: 0 } }}>
		<Typography sx={{ color: colores.tinta, fontWeight: 500 }}>{s.mia ? 'Pediste' : `${s.quien} pidió`} {PEDIDO[s.tipo][0]} el {cuandoFue(s.cuando)}</Typography>
		<Typography sx={{ color: colores.tinta, overflowWrap: 'anywhere' }}>Motivo: {s.motivo}</Typography>
		<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.5 }}>
			{s.puedo_decidir ? 'Te toca decidir.' : s.deciden === 0 ? 'Nadie más tiene el permiso para aprobarlo. Pide a un administrador que se lo dé a otra persona: “Fichas (beta) · Aprobar reabrir o cancelar”.' : s.mia ? 'Lo tiene que aprobar otra persona. Se le avisa en su campana y en su Inicio.' : 'Falta que lo apruebe alguien con ese permiso.'} Mientras, todo sigue igual.
		</Typography>
		{(s.puedo_decidir || s.mia) && (
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
				{s.puedo_decidir && <Button size="small" variant="contained" onClick={onAprobar}>Aprobar…</Button>}
				{s.puedo_decidir && <Button size="small" variant="outlined" onClick={onRechazar}>No aprobar…</Button>}
				{s.mia && onRetirar && <Accion onClick={onRetirar}>Ya no lo necesito</Accion>}
			</Box>
		)}
	</Alert>
)
Solicitud.propTypes = { s: PropTypes.object.isRequired, onAprobar: PropTypes.func, onRechazar: PropTypes.func, onRetirar: PropTypes.func }

const cualesMarco = (e) => (e.marcas.fichas === 1 ? `la ficha de la cuenta ${e.cuentas[0]}` : fichas(e.marcas.fichas))
const punto = (t) => (/[.!?]$/.test(t) ? t : `${t}.`)
const con = (t) => (t ? `: ${t}` : '.')
const FRASES = {
	generada: (e) => (e.detalle ? `${e.quien} generó las fichas con un porcentaje distinto al de la última vez: ${e.detalle}` : `${e.quien} generó las fichas.`),
	cerrada: () => 'Se comprobaron sus datos y sus fotos, y la entrega quedó cerrada y oficial.',
	pdf_listos: () => 'Terminaron todos sus PDF.',
	reapertura_pedida: (e) => `${e.quien} pidió reabrirla${con(e.detalle)}`,
	reapertura_aprobada: (e) => `${e.quien} aprobó reabrirla${con(e.detalle)}`,
	reapertura_rechazada: (e) => `${e.quien} no aprobó reabrirla${con(e.detalle)}`,
	reapertura_retirada: (e) => `${e.quien} ya no necesitó reabrirla.`,
	corregida: (e) => (e.cuentas.length === 1 ? `${e.quien} volvió a hacer la ficha de la cuenta ${e.cuentas[0]}, con el mismo folio.` : `${e.quien} volvió a hacer ${e.cuentas.length} fichas, con los mismos folios: ${e.cuentas.slice(0, 6).join(', ')}${e.cuentas.length > 6 ? ` y ${e.cuentas.length - 6} más` : ''}.`),
	vuelta_a_cerrar: (e) => `${e.quien} terminó de corregirla y la volvió a cerrar.`,
	cancelacion_pedida: (e) => `${e.quien} pidió cancelarla${con(e.detalle)}`,
	cancelacion_aprobada: (e) => `${punto(`${e.quien} aprobó cancelarla${con(e.detalle)}`)} Sus pagos se pueden volver a generar.`,
	cancelacion_rechazada: (e) => `${e.quien} no aprobó cancelarla${con(e.detalle)}`,
	cancelacion_retirada: (e) => `${e.quien} ya no necesitó cancelarla.`,
	entregadas: (e) => `${e.quien} marcó ${cualesMarco(e)} como ${e.marcas.fichas === 1 ? 'entregada' : 'entregadas'} el ${diaDe(e.marcas.fecha)}.${e.marcas.recibio ? ` ${e.marcas.fichas === 1 ? 'La' : 'Las'} recibió ${e.marcas.recibio}.` : ''}`,
	firmadas: (e) => `${e.quien} marcó ${cualesMarco(e)} como ${e.marcas.fichas === 1 ? 'firmada' : 'firmadas'} el ${diaDe(e.marcas.fecha)}.`,
	marca_quitada: (e) => `${e.quien} quitó la marca de ${e.marcas.que === 'firmada' ? 'firmada' : 'entregada'} a ${cualesMarco(e)}.`,
}
// Las corregidas al mismo tiempo por la misma persona van en una sola frase.
const juntar = (historial) => historial.reduce((l, e) => {
	const u = l.at(-1)
	if (e.tipo === 'corregida' && u?.tipo === 'corregida' && u.quien === e.quien && u.cuando.slice(0, 16) === e.cuando.slice(0, 16)) u.cuentas.push(e.cuenta)
	else l.push({ ...e, cuentas: e.cuenta ? [e.cuenta] : [] })
	return l
}, [])
const DE_ENTRADA = 3
export const Historial = ({ historial }) => {
	const [todo, setTodo] = useState(false)
	const lista = juntar(historial).reverse()
	return (
		<Plegada id="entrega-historial" data-ayuda="fichas-historial" titulo="Qué ha pasado con esta entrega">
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>Lo más reciente primero. No se puede borrar.</Typography>
			<Box component="ol" reversed sx={{ listStyle: 'none', m: 0, p: 0 }}>
				{(todo ? lista : lista.slice(0, DE_ENTRADA)).map((e) => (
					<Box component="li" key={e.id_evento} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1 }}>
						<Typography sx={{ color: colores.tinta, overflowWrap: 'anywhere' }}>{punto(FRASES[e.tipo](e))}</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, ...tnum }}>{cuandoFue(e.cuando)}</Typography>
					</Box>
				))}
			</Box>
			{lista.length > DE_ENTRADA && <Accion onClick={() => setTodo((x) => !x)}>{todo ? 'Ver menos' : `Ver los ${lista.length} movimientos ›`}</Accion>}
		</Plegada>
	)
}
Historial.propTypes = { historial: PropTypes.array.isRequired }

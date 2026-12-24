// S07-g: tipo de cuenta (Persona, Prueba, Sistema o integración) y vigencias de "No lleva registro de jornada".
// Se guarda aparte del resto de la ficha. Cambia quién sale en Asistencia (beta); no cambia el acceso ni los permisos.
// El tipo vale para todos los periodos; la vigencia, solo desde su fecha. Sin el permiso, solo se lee.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import { anularVigenciaRequest, cambiarVigenciaRequest, crearVigenciaRequest, guardarTipoCuentaRequest, mensajeDeError } from '../../../api/usuariosAdmin'
import DialogoVigencia from './DialogoVigencia'
import { fechaCorta, focoVisible, textoVigencia } from './utilidades'

export const TIPOS_CUENTA = [
	{ valor: 'persona', texto: 'Persona', explica: 'Alguien de la nómina. Sale en Asistencia.' },
	{ valor: 'prueba', texto: 'Prueba', explica: 'Cuenta para probar. No sale en Asistencia ni en su reporte.' },
	{ valor: 'sistema', texto: 'Sistema o integración', explica: 'La usa un programa u otra plataforma (por ejemplo Lektor). No sale en Asistencia ni en su reporte.' },
]
export const textoTipo = (valor) => TIPOS_CUENTA.find((t) => t.valor === valor)?.texto ?? 'Persona'

const conMotivo = (v) => `${textoVigencia(v)} (${v.motivo})`
const queCambio = (c) => ({
	tipo: () => `Tipo de cuenta: antes ${c.tipo_antes}, ahora ${c.tipo_despues}.`,
	vigencia_nueva: () => `Se capturó "No lleva registro de jornada" ${conMotivo(c.despues)}.`,
	vigencia_cambiada: () => `Vigencia cambiada: antes ${conMotivo(c.antes)}, ahora ${conMotivo(c.despues)}.`,
	vigencia_anulada: () => `Se anuló la vigencia ${conMotivo(c.antes)}.`,
})[c.que]()

const subtitulo = { fontSize: letra.cuerpo, fontWeight: 500, color: colores.tinta }
const nota = { fontSize: letra.nota, color: colores.texto2 }

const TipoCuenta = ({ idUsuario, cuenta, puedeCambiar, onGuardado }) => {
	const [tipo, setTipo] = useState(cuenta.tipo)
	const [guardando, setGuardando] = useState(false)
	const [error, setError] = useState('')
	const [editando, setEditando] = useState(null) // {} = nueva; vigencia = cambiarla
	const [porAnular, setPorAnular] = useState(null)
	const [errorAnular, setErrorAnular] = useState('')
	const esPersona = cuenta.tipo === 'persona'

	const guardarTipo = async () => {
		setGuardando(true)
		setError('')
		try {
			await guardarTipoCuentaRequest(idUsuario, { tipo })
			await onGuardado('Se guardó el tipo de cuenta.')
		} catch (e) {
			setError(mensajeDeError(e))
		} finally {
			setGuardando(false)
		}
	}
	const guardarVigencia = async (datos) => {
		if (editando.id_vigencia) await cambiarVigenciaRequest(idUsuario, editando.id_vigencia, datos)
		else await crearVigenciaRequest(idUsuario, datos)
		setEditando(null)
		await onGuardado('Se guardó la vigencia.')
	}
	const anular = async () => {
		setGuardando(true)
		setErrorAnular('')
		try {
			await anularVigenciaRequest(idUsuario, porAnular.id_vigencia)
			setPorAnular(null)
			await onGuardado('Se anuló la vigencia.')
		} catch (e) {
			setErrorAnular(mensajeDeError(e))
		} finally {
			setGuardando(false)
		}
	}

	return (
		<Box component="section" aria-labelledby="tipo-cuenta-titulo" sx={{ ...estiloTarjeta, p: RELLENO, mt: 2 }}>
			<Typography id="tipo-cuenta-titulo" component="h2" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>Tipo de cuenta</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>Dice si es una persona de la nómina. No cambia su acceso ni sus permisos.</Typography>
			{!puedeCambiar ? (
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontWeight: 500 }}>{textoTipo(cuenta.tipo)}</Typography>
			) : (
				<>
					<RadioGroup aria-labelledby="tipo-cuenta-titulo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
						{TIPOS_CUENTA.map((t) => (
							<FormControlLabel key={t.valor} value={t.valor} control={<Radio size="small" />} sx={{ alignItems: 'flex-start', mb: 0.5, '& .MuiRadio-root': { pt: 0.25 } }} label={(
								<Box>
									<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{t.texto}</Typography>
									<Typography sx={nota}>{t.explica}</Typography>
								</Box>
							)} />
						))}
					</RadioGroup>
					{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
						<Button variant="outlined" onClick={guardarTipo} disabled={tipo === cuenta.tipo || guardando} sx={focoVisible}>Guardar tipo de cuenta</Button>
					</Box>
				</>
			)}

			{(esPersona || cuenta.vigencias.length > 0) && (
				<Box sx={{ mt: 2, pt: 1.5, borderTop: `1px solid ${colores.linea}` }}>
					<Typography component="h3" sx={subtitulo}>Registro de jornada</Typography>
					<Typography sx={{ ...nota, mb: 0.5 }}>
						{!esPersona ? 'No se aplica mientras la cuenta sea de prueba o de sistema.'
							: cuenta.vigencias.length === 0 ? 'Lleva registro de jornada: se le marcan faltas como a cualquiera.'
								: 'En estas fechas no se le marcan faltas. Fuera de ellas se evalúa como cualquiera.'}
					</Typography>
					{cuenta.vigencias.map((v) => (
						<Box key={v.id_vigencia} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap', py: 1, borderBottom: `1px solid ${colores.linea}` }}>
							<Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>No lleva registro {textoVigencia(v)}</Typography>
								<Typography sx={{ ...nota, overflowWrap: 'anywhere' }}>{v.motivo}</Typography>
							</Box>
							{puedeCambiar && (
								<Box sx={{ display: 'flex', gap: 0.5 }}>
									<Button size="small" variant="text" onClick={() => setEditando(v)} sx={focoVisible}>Cambiar</Button>
									<Button size="small" variant="text" onClick={() => { setErrorAnular(''); setPorAnular(v) }} sx={focoVisible}>Anular</Button>
								</Box>
							)}
						</Box>
					))}
					{puedeCambiar && esPersona && (
						<Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
							<Button variant="outlined" onClick={() => setEditando({})} sx={focoVisible}>Marcar que no lleva registro</Button>
						</Box>
					)}
				</Box>
			)}

			{cuenta.cambios.length > 0 && (
				<Box sx={{ mt: 2 }}>
					<Typography component="h3" sx={subtitulo}>Cambios</Typography>
					<Box component="ul" aria-label="Cambios de tipo y de registro de jornada" sx={{ listStyle: 'none', m: 0, p: 0 }}>
						{cuenta.cambios.map((c) => (
							<Box component="li" key={c.id_cambio} sx={{ py: 1, borderTop: `1px solid ${colores.linea}` }}>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, overflowWrap: 'anywhere' }}>{queCambio(c)}</Typography>
								<Typography sx={nota}>{c.hecho_por || 'Sin nombre'} · {fechaCorta(c.hecho_en)} a las {c.hecho_en.slice(11, 16)}</Typography>
							</Box>
						))}
					</Box>
				</Box>
			)}

			{editando && <DialogoVigencia vigencia={editando} onCerrar={() => setEditando(null)} onGuardar={guardarVigencia} />}
			{porAnular && (
				<Dialog open onClose={guardando ? undefined : () => setPorAnular(null)} maxWidth="xs" fullWidth aria-labelledby="anular-titulo">
					<DialogTitle id="anular-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>Anular vigencia</DialogTitle>
					<DialogContent sx={{ display: 'grid', gap: 2 }}>
						<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
							La vigencia {textoVigencia(porAnular)} dejará de contar, como si no se hubiera capturado: en esas fechas se le marcarán faltas. Queda en los cambios.
							Si sí aplicó y ya terminó, usa “Cambiar” y ponle fecha en “Hasta”.
						</Typography>
						{errorAnular && <Alert severity="error">{errorAnular}</Alert>}
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2 }}>
						<Button variant="outlined" onClick={() => setPorAnular(null)} disabled={guardando}>Cancelar</Button>
						<Button variant="contained" onClick={anular} disabled={guardando} sx={{ bgcolor: colores.errorRelleno, color: colores.sobreAccion, '&:hover': { bgcolor: colores.errorHover } }}>
							{guardando ? 'Un momento…' : 'Anular'}
						</Button>
					</DialogActions>
				</Dialog>
			)}
		</Box>
	)
}

TipoCuenta.propTypes = {
	idUsuario: PropTypes.number.isRequired,
	cuenta: PropTypes.shape({ tipo: PropTypes.string, vigencias: PropTypes.array, cambios: PropTypes.array }).isRequired,
	puedeCambiar: PropTypes.bool,
	onGuardado: PropTypes.func.isRequired,
}

export default TipoCuenta

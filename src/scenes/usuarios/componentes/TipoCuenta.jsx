// S07-g: sección "Asistencia" de la ficha, en dos preguntas: si la cuenta es de una persona de la nómina (tipo de cuenta:
// Persona, Prueba, Sistema o integración) y, solo si lo es, si registra entrada y salida (vigencias de "No lleva registro de
// jornada"). Cada respuesta se ve siempre y se cambia con "Cambiar…". Se guarda aparte del resto de la ficha. Cambia quién
// sale en Asistencia (beta); no cambia el acceso ni los permisos. El tipo vale para todos los periodos; la vigencia, solo
// desde su fecha. Sin el permiso, solo se lee.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link, Radio, RadioGroup, Typography } from '@mui/material'
import { colores, letra } from '../../../tema/nombres'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import { anularVigenciaRequest, cambiarVigenciaRequest, crearVigenciaRequest, guardarTipoCuentaRequest, mensajeDeError } from '../../../api/usuariosAdmin'
import DialogoRegistro from './DialogoRegistro'
import DialogoVigencia from './DialogoVigencia'
import { fechaCorta, focoVisible, hoyMx, textoVigencia } from './utilidades'

export const TIPOS_CUENTA = [
	{ valor: 'persona', texto: 'Persona', respuesta: 'Sí', explica: 'Sale en Asistencia.' },
	{ valor: 'prueba', texto: 'Prueba', respuesta: 'No, es de prueba', explica: 'Cuenta para probar. No sale en Asistencia ni en su reporte.' },
	{ valor: 'sistema', texto: 'Sistema o integración', respuesta: 'No, es de un sistema', explica: 'La usa un programa u otra plataforma (por ejemplo Lektor). No sale en Asistencia ni en su reporte.' },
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
const enlace = { fontSize: letra.apoyo, verticalAlign: 'baseline', ...focoVisible }
const PREGUNTA_NOMINA = '¿Esta cuenta es de una persona de la nómina?'

const Enlace = ({ children, ...props }) => <Link component="button" type="button" underline="always" sx={enlace} {...props}>{children}</Link>
Enlace.propTypes = { children: PropTypes.node }

// Una pregunta con su respuesta actual siempre a la vista.
const Pregunta = ({ id, pregunta, respuesta, detalle, onCambiar, etiquetaCambiar }) => (
	<Box role="group" aria-labelledby={id} sx={{ py: 1.5, borderTop: `1px solid ${colores.linea}` }}>
		<Typography id={id} component="h3" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{pregunta}</Typography>
		<Box sx={{ display: 'flex', alignItems: 'baseline', columnGap: 2, rowGap: 0.5, flexWrap: 'wrap', mt: 0.25 }}>
			<Typography sx={{ fontSize: letra.lectura, fontWeight: 500, color: colores.tinta }}>{respuesta}</Typography>
			{onCambiar && <Enlace onClick={onCambiar} aria-label={etiquetaCambiar}>Cambiar…</Enlace>}
		</Box>
		{detalle && <Typography sx={{ ...nota, mt: 0.25, overflowWrap: 'anywhere' }}>{detalle}</Typography>}
	</Box>
)
Pregunta.propTypes = { id: PropTypes.string.isRequired, pregunta: PropTypes.string.isRequired, respuesta: PropTypes.string.isRequired, detalle: PropTypes.string, onCambiar: PropTypes.func, etiquetaCambiar: PropTypes.string }

const DialogoNomina = ({ actual, onCerrar, onGuardar }) => {
	const [tipo, setTipo] = useState(actual)
	const [ocupado, setOcupado] = useState(false)
	const [error, setError] = useState('')
	const enviar = async () => {
		setOcupado(true)
		setError('')
		try {
			await onGuardar(tipo)
		} catch (e) {
			setError(mensajeDeError(e))
			setOcupado(false)
		}
	}
	return (
		<Dialog open onClose={ocupado ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="nomina-titulo">
			<DialogTitle id="nomina-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>{PREGUNTA_NOMINA}</DialogTitle>
			<DialogContent>
				<RadioGroup aria-labelledby="nomina-titulo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
					{TIPOS_CUENTA.map((t) => (
						<FormControlLabel key={t.valor} value={t.valor} control={<Radio size="small" />} sx={{ alignItems: 'flex-start', mb: 1, '& .MuiRadio-root': { pt: 0.25 } }} label={(
							<Box>
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{t.respuesta}</Typography>
								<Typography sx={nota}>{t.explica}</Typography>
							</Box>
						)} />
					))}
				</RadioGroup>
				<Typography sx={nota}>Vale para todos los periodos, también los anteriores.</Typography>
				{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={ocupado}>Cancelar</Button>
				{tipo !== actual && <Button variant="contained" onClick={enviar} disabled={ocupado}>{ocupado ? 'Un momento…' : 'Guardar'}</Button>}
			</DialogActions>
		</Dialog>
	)
}
DialogoNomina.propTypes = { actual: PropTypes.string.isRequired, onCerrar: PropTypes.func.isRequired, onGuardar: PropTypes.func.isRequired }

// La vigencia que contesta la pregunta hoy: la que está corriendo y, si no hay, la próxima.
const vigenciaDeHoy = (vigencias) => {
	const hoy = hoyMx()
	return vigencias.find((v) => v.desde <= hoy && (!v.hasta || hoy <= v.hasta))
		?? [...vigencias].filter((v) => v.desde > hoy).sort((a, b) => a.desde.localeCompare(b.desde))[0]
		?? null
}
const respuestaRegistro = (v) => {
	if (!v) return { respuesta: 'Sí, lo normal', detalle: 'Se le marcan faltas como a cualquiera.' }
	if (v.desde > hoyMx()) return { respuesta: `Sí, por ahora. No registra ${textoVigencia(v)}`, detalle: `Motivo: ${v.motivo}` }
	return { respuesta: `No, ${textoVigencia(v)}`, detalle: `Motivo: ${v.motivo}` }
}

const TipoCuenta = ({ idUsuario, cuenta, puedeCambiar, onGuardado }) => {
	const [abierto, setAbierto] = useState(null) // 'nomina' | 'registro'
	const [editando, setEditando] = useState(null) // otra vigencia que se cambia
	const [porAnular, setPorAnular] = useState(null)
	const [anulando, setAnulando] = useState(false)
	const [errorAnular, setErrorAnular] = useState('')
	const esPersona = cuenta.tipo === 'persona'
	const deHoy = vigenciaDeHoy(cuenta.vigencias)
	const otras = cuenta.vigencias.filter((v) => v.id_vigencia !== deHoy?.id_vigencia)
	const respondida = TIPOS_CUENTA.find((t) => t.valor === cuenta.tipo) ?? TIPOS_CUENTA[0]

	const listo = async (texto) => {
		setAbierto(null)
		setEditando(null)
		setPorAnular(null)
		await onGuardado(texto)
	}
	const guardarTipo = async (tipo) => {
		await guardarTipoCuentaRequest(idUsuario, { tipo })
		await listo('Se guardó el tipo de cuenta.')
	}
	const guardarRegistro = async ({ accion, id, datos }) => {
		if (accion === 'crear') await crearVigenciaRequest(idUsuario, datos)
		else if (accion === 'cambiar') await cambiarVigenciaRequest(idUsuario, id, datos)
		else await anularVigenciaRequest(idUsuario, id)
		await listo(accion === 'anular' ? 'Se anuló la vigencia.' : 'Se guardó la vigencia.')
	}
	const anular = async () => {
		setAnulando(true)
		setErrorAnular('')
		try {
			await guardarRegistro({ accion: 'anular', id: porAnular.id_vigencia })
		} catch (e) {
			setErrorAnular(mensajeDeError(e))
		} finally {
			setAnulando(false)
		}
	}

	return (
		<Box component="section" aria-labelledby="asistencia-titulo" data-ayuda="usuarios-asistencia" sx={{ ...estiloTarjeta, p: RELLENO, mt: 2 }}>
			<Typography id="asistencia-titulo" component="h2" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>Asistencia</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>Decide si sale en Asistencia y si se le marcan faltas. No cambia su acceso ni sus permisos.</Typography>

			<Pregunta id="pregunta-nomina" pregunta={PREGUNTA_NOMINA} respuesta={respondida.respuesta} detalle={respondida.explica}
				onCambiar={puedeCambiar ? () => setAbierto('nomina') : undefined} etiquetaCambiar="Cambiar si es de una persona de la nómina" />
			{esPersona && (
				<Pregunta id="pregunta-registro" pregunta="¿Debe registrar su entrada y salida?" {...respuestaRegistro(deHoy)}
					onCambiar={puedeCambiar ? () => setAbierto('registro') : undefined} etiquetaCambiar="Cambiar si registra su entrada y salida" />
			)}

			{esPersona && otras.length > 0 && (
				<Box sx={{ mt: 1 }}>
					<Typography component="h3" sx={subtitulo}>Otros periodos sin registro</Typography>
					{otras.map((v) => (
						<Box key={v.id_vigencia} sx={{ display: 'flex', columnGap: 2, rowGap: 0.5, alignItems: 'baseline', flexWrap: 'wrap', py: 1, borderBottom: `1px solid ${colores.linea}` }}>
							<Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>No lleva registro {textoVigencia(v)}</Typography>
								<Typography sx={{ ...nota, overflowWrap: 'anywhere' }}>{v.motivo}</Typography>
							</Box>
							{puedeCambiar && (
								<Box sx={{ display: 'flex', gap: 2 }}>
									<Enlace onClick={() => setEditando(v)} aria-label={`Cambiar el periodo ${textoVigencia(v)}`}>Cambiar…</Enlace>
									<Enlace onClick={() => { setErrorAnular(''); setPorAnular(v) }} aria-label={`Anular el periodo ${textoVigencia(v)}`}>Anular…</Enlace>
								</Box>
							)}
						</Box>
					))}
				</Box>
			)}

			{cuenta.cambios.length > 0 && (
				<Box sx={{ mt: 2 }}>
					<Typography component="h3" sx={subtitulo}>Cambios</Typography>
					<Box component="ul" aria-label="Cambios de tipo y de registro de jornada" sx={{ listStyle: 'none', m: 0, p: 0 }}>
						{cuenta.cambios.map((c) => (
							<Box component="li" key={c.id_cambio} sx={{ py: 1, borderTop: `1px solid ${colores.linea}` }}>
								<Typography sx={{ fontSize: letra.apoyo, color: colores.tinta, overflowWrap: 'anywhere' }}>{queCambio(c)}</Typography>
								<Typography sx={nota}>{c.hecho_por || 'Sin nombre'}, el {fechaCorta(c.hecho_en)} a las {c.hecho_en.slice(11, 16)}</Typography>
							</Box>
						))}
					</Box>
				</Box>
			)}

			{abierto === 'nomina' && <DialogoNomina actual={cuenta.tipo} onCerrar={() => setAbierto(null)} onGuardar={guardarTipo} />}
			{abierto === 'registro' && <DialogoRegistro vigencia={deHoy} onCerrar={() => setAbierto(null)} onGuardar={guardarRegistro} />}
			{editando && <DialogoVigencia vigencia={editando} onCerrar={() => setEditando(null)} onGuardar={(datos) => guardarRegistro({ accion: 'cambiar', id: editando.id_vigencia, datos })} />}
			{porAnular && (
				<Dialog open onClose={anulando ? undefined : () => setPorAnular(null)} maxWidth="xs" fullWidth aria-labelledby="anular-titulo">
					<DialogTitle id="anular-titulo" sx={{ fontSize: letra.subtitulo, fontWeight: 500 }}>Anular vigencia</DialogTitle>
					<DialogContent sx={{ display: 'grid', gap: 2 }}>
						<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
							La vigencia {textoVigencia(porAnular)} dejará de contar, como si no se hubiera capturado: en esas fechas se le marcarán faltas. Queda en los cambios.
							Si sí aplicó y ya terminó, usa “Cambiar” y ponle fecha en “Hasta”.
						</Typography>
						{errorAnular && <Alert severity="error">{errorAnular}</Alert>}
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2 }}>
						<Button variant="outlined" onClick={() => setPorAnular(null)} disabled={anulando}>Cancelar</Button>
						<Button variant="contained" onClick={anular} disabled={anulando} sx={{ bgcolor: colores.errorRelleno, color: colores.sobreAccion, '&:hover': { bgcolor: colores.errorHover } }}>
							{anulando ? 'Un momento…' : 'Anular'}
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

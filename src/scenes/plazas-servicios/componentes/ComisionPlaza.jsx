// S08: porcentaje de comisión de una plaza, por servicio y con el mes desde el que aplica (solo Superadmin). De aquí lo lee el Tablero de
// Dirección. Cambiar agrega otro porcentaje desde un mes y no mueve los anteriores; corregir un mes pasado enseña antes qué cambia y pide
// comentario; anular no borra. Lo que se ve antes de guardar lo calcula el servidor (…/comision/simular).
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, OutlinedInput, Select, Skeleton, Typography } from '@mui/material'
import { altos, colores, esquinas, letra } from '../../../tema/nombres'
import { enDias } from '../../../hooks/useDiasPagos'
import { anularComisionRequest, comisionPlazaRequest, guardarComisionRequest, simularComisionRequest } from '../../../api/catalogoAdmin'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { pesos } from '../../../utils/dinero'
import { Campo, ChipEstado } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const nombreMes = (m) => `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}`
const porciento = (n) => (n === null ? 'sin porcentaje' : `${n}\u00a0%`)
const cuando = (f) => new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(f))
const PORCENTAJE = /^\d{1,3}([.,]\d{1,2})?$/
const tnum = { fontVariantNumeric: 'tabular-nums' }

// --- Diálogo: capturar o cambiar (elige mes), corregir (mes fijo) o anular.
const DialogoComision = ({ que, idPlaza, plaza, limites, onCerrar, onHecho }) => {
	const { modo, servicio, vigencia } = que
	const anular = modo === 'anular'
	const [texto, setTexto] = useState('')
	const [mes, setMes] = useState(vigencia?.desde.slice(5, 7) ?? (modo === 'cambiar' ? limites.mes_actual.slice(5, 7) : ''))
	const [anio, setAnio] = useState(vigencia?.desde.slice(0, 4) ?? limites.mes_actual.slice(0, 4))
	const [comentario, setComentario] = useState('')
	const [vista, setVista] = useState({}) // { clave, data, error }
	const [error, setError] = useState('')
	const [faltaComentario, setFaltaComentario] = useState(false)
	const [guardando, setGuardando] = useState(false)
	const [vuelta, setVuelta] = useState(0)

	const valido = PORCENTAJE.test(texto.trim())
	const desde = mes ? `${anio}-${mes}` : ''
	const clave = anular ? 'anular' : valido && desde ? `${texto.trim().replace(',', '.')}|${desde}` : ''
	useEffect(() => {
		if (!clave) return undefined
		let vigente = true
		const espera = setTimeout(() => {
			simularComisionRequest(idPlaza, { id_servicio: servicio.id_servicio, ...(anular ? { id_vigencia: vigencia.id } : { desde, porcentaje: Number(clave.split('|')[0]) }) })
				.then(({ data }) => { if (vigente) setVista({ clave, data }) })
				.catch((e) => { if (vigente) setVista({ clave, error: mensajeDeError(e) }) })
		}, anular ? 0 : 350)
		return () => { vigente = false; clearTimeout(espera) }
	}, [clave, vuelta]) // eslint-disable-line react-hooks/exhaustive-deps

	const lista = vista.clave === clave && clave ? vista : null
	const pide = lista?.data?.pide_comentario
	const guardar = async (e) => {
		e.preventDefault()
		e.stopPropagation()
		if (!lista?.data) return
		if (pide && !comentario.trim()) { setFaltaComentario(true); document.getElementById('comision-comentario')?.focus(); return }
		setGuardando(true)
		setError('')
		try {
			const datos = { id_servicio: servicio.id_servicio, comentario: comentario.trim() || undefined, version: lista.data.version }
			const { data } = anular ? await anularComisionRequest(idPlaza, vigencia.id, datos) : await guardarComisionRequest(idPlaza, { ...datos, desde, porcentaje: Number(clave.split('|')[0]) })
			onHecho(data, anular ? `Se anuló el ${porciento(vigencia.porcentaje)} de ${servicio.nombre}.` : `Quedó ${porciento(Number(clave.split('|')[0]))} para ${servicio.nombre} desde ${nombreMes(desde)}.`)
		} catch (err) {
			setError(mensajeDeError(err))
			setVuelta((n) => n + 1) // si alguien más cambió algo, la vista previa se vuelve a pedir
			setGuardando(false)
		}
	}
	const anios = Array.from({ length: Number(limites.mes_maximo.slice(0, 4)) - Number(limites.mes_minimo.slice(0, 4)) + 1 }, (_, i) => String(Number(limites.mes_maximo.slice(0, 4)) - i))
	const titulo = { capturar: 'Capturar porcentaje', cambiar: 'Cambiar porcentaje', corregir: `Corregir el porcentaje desde ${vigencia ? nombreMes(vigencia.desde) : ''}`, anular: `Anular ${vigencia ? porciento(vigencia.porcentaje) : ''} desde ${vigencia ? nombreMes(vigencia.desde) : ''}` }[modo]
	return (
		<Dialog open onClose={guardando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-comision">
			<form onSubmit={guardar} noValidate>
				<DialogTitle id="titulo-comision" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>{titulo}</DialogTitle>
				<DialogContent>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
						{plaza} · {servicio.nombre}. {anular ? 'No se borra: queda en el historial, y sus meses toman el porcentaje anterior, si hay.' : 'El que dice el contrato. Aplica desde el día 1 del mes que elijas y hasta que captures otro.'}
					</Typography>
					{!anular && (
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1.4fr 1fr' }, gap: 2, alignItems: 'start' }}>
							<Campo id="comision-porcentaje" etiqueta="Porcentaje" obligatorio ayuda="De 0.01 a 100, sin IVA" error={texto && !valido ? 'Solo el número, con hasta 2 decimales.' : ''} sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
								<OutlinedInput id="comision-porcentaje" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus fullWidth endAdornment={<Box component="span" sx={{ color: colores.texto2 }}>%</Box>}
									inputProps={{ inputMode: 'decimal', maxLength: 6, 'aria-invalid': Boolean(texto && !valido), 'aria-describedby': texto && !valido ? 'comision-porcentaje-error' : 'comision-porcentaje-ayuda' }} sx={{ ...estiloInput, ...tnum }} />
							</Campo>
							<Campo id="comision-mes" etiqueta="Desde el mes" obligatorio>
								<Select id="comision-mes" value={mes} onChange={(e) => setMes(e.target.value)} displayEmpty disabled={modo === 'corregir'} fullWidth size="small" sx={{ height: altos.control }} inputProps={{ 'aria-label': 'Desde el mes' }}>
									<MenuItem value="" disabled>Elige el mes</MenuItem>
									{MESES.map((m, i) => <MenuItem key={m} value={String(i + 1).padStart(2, '0')}>{m}</MenuItem>)}
								</Select>
							</Campo>
							<Campo id="comision-anio" etiqueta="Año" obligatorio>
								<Select id="comision-anio" value={anio} onChange={(e) => setAnio(e.target.value)} disabled={modo === 'corregir'} fullWidth size="small" sx={{ height: altos.control }} inputProps={{ 'aria-label': 'Año' }}>
									{anios.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
								</Select>
							</Campo>
						</Box>
					)}
					{clave && (
						<Box role="status" aria-live="polite" sx={{ mt: 2, p: 2, borderRadius: esquinas.tarjeta, bgcolor: colores.banda, border: `1px solid ${colores.linea}` }}>
							<Typography sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Qué va a cambiar</Typography>
							{!lista ? <Skeleton width="80%" aria-label="Calculando" /> : lista.error ? <Typography sx={{ color: colores.error }}>{lista.error}</Typography> : <Cambia v={lista.data} />}
						</Box>
					)}
					{lista?.data && (
						<Campo id="comision-comentario" etiqueta={pide ? 'Por qué' : 'Comentario (opcional)'} obligatorio={pide} sx={{ mt: 2 }} error={faltaComentario && pide && !comentario.trim() ? 'Escribe por qué: queda en el historial.' : ''}
							ayuda={pide ? 'Por ejemplo: según el contrato firmado en marzo. Queda en el historial.' : 'Queda en el historial.'}>
							<OutlinedInput id="comision-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth
								inputProps={{ maxLength: 500, 'aria-invalid': Boolean(faltaComentario && pide && !comentario.trim()), 'aria-describedby': faltaComentario && pide && !comentario.trim() ? 'comision-comentario-error' : 'comision-comentario-ayuda' }} />
						</Campo>
					)}
					{error && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{error}</Alert>}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<Button variant="outlined" onClick={onCerrar} disabled={guardando}>Cancelar</Button>
					<Button type="submit" variant="contained" disabled={guardando || !lista?.data}>{guardando ? 'Guardando…' : anular ? 'Anular' : 'Guardar'}</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoComision.propTypes = { que: PropTypes.object.isRequired, idPlaza: PropTypes.number.isRequired, plaza: PropTypes.string.isRequired, limites: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

const Cambia = ({ v }) => (
	<>
		<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1, ...tnum }}>
			{v.cambia.map((t) => (
				<Typography component="li" key={t.desde} sx={{ color: colores.texto2 }}>
					<Box component="span" sx={{ color: colores.tinta }}>{t.hasta === null ? `Desde ${nombreMes(t.desde)}` : t.hasta === t.desde ? nombreMes(t.desde).replace(/^./, (l) => l.toUpperCase()) : `De ${nombreMes(t.desde)} a ${nombreMes(t.hasta)}`}: {porciento(t.antes)} → {porciento(t.despues)}</Box>
					{t.monto?.pagos && <Box component="span" sx={{ display: 'block', fontSize: letra.apoyo }}>Comisión estimada de lo ya pagado: {t.monto.antes === null ? 'sin cifra' : pesos(t.monto.antes)} → {t.monto.despues === null ? 'sin cifra' : pesos(t.monto.despues)}</Box>}
					{t.monto && !t.monto.pagos && <Box component="span" sx={{ display: 'block', fontSize: letra.apoyo }}>Todavía no hay pagos cargados en esos meses.</Box>}
				</Typography>
			))}
		</Box>
		<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>{v.cambia.some((t) => t.monto?.pagos) ? `Con ${enDias(v.dias)} válidos, como en tu Tablero de Dirección. ` : ''}Los demás meses no se mueven.</Typography>
	</>
)
Cambia.propTypes = { v: PropTypes.object.isRequired }

// Estado de cada renglón del historial.
const estadoDe = (v, s) => (v.anulado_en ? ['neutro', 'Anulado'] : s.actual?.id === v.id ? ['exito', 'Vigente hoy'] : s.actual && v.desde < s.actual.desde ? ['neutro', 'Meses anteriores'] : ['info', 'Empieza después'])

const Historial = ({ s, onAccion }) => (
	<Box component="ol" aria-label={`Historial del porcentaje de ${s.nombre}`} sx={{ m: 0, mt: 1.5, p: 0, listStyle: 'none' }}>
		{s.vigencias.map((v) => {
			const [tipo, texto] = estadoDe(v, s)
			const que = `${porciento(v.porcentaje)} desde ${nombreMes(v.desde)}`
			return (
				<Box component="li" key={v.id} sx={{ py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
						<Box component="span" sx={{ color: v.anulado_en ? colores.texto3 : colores.tinta, textDecoration: v.anulado_en ? 'line-through' : 'none', ...tnum }}>{que}</Box>
						<ChipEstado tipo={tipo}>{texto}</ChipEstado>
						{!v.anulado_en && (
							<Box sx={{ ml: 'auto', mr: -1 }}>
								<Button variant="text" aria-label={`Corregir ${que}`} onClick={() => onAccion('corregir', v)} sx={{ height: 32, px: 1, minWidth: 0, fontSize: letra.apoyo, color: colores.marino }}>Corregir</Button>
								<Button variant="text" aria-label={`Anular ${que}`} onClick={() => onAccion('anular', v)} sx={{ height: 32, px: 1, minWidth: 0, fontSize: letra.apoyo, color: colores.error }}>Anular</Button>
							</Box>
						)}
					</Box>
					<Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto2, overflowWrap: 'anywhere', ...tnum }}>
						Capturado por {v.creado_por || 'alguien'}, {cuando(v.creado_en)}{v.comentario && `: “${v.comentario}”`}
						{v.anulado_en && <Box component="span" sx={{ display: 'block' }}>Anulado por {v.anulado_por || 'alguien'}, {cuando(v.anulado_en)}{v.anulado_comentario ? `: “${v.anulado_comentario}”` : ''}</Box>}
					</Typography>
				</Box>
			)
		})}
	</Box>
)
Historial.propTypes = { s: PropTypes.object.isRequired, onAccion: PropTypes.func.isRequired }

const ComisionPlaza = ({ idPlaza, plaza, servicioInicial }) => {
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [abiertos, setAbiertos] = useState({})
	const [dialogo, setDialogo] = useState(null)
	const caja = useRef(null)
	const inicial = useRef(servicioInicial)

	const cargar = useCallback(() => {
		setError('')
		comisionPlazaRequest(idPlaza).then(({ data }) => setDatos(data)).catch((e) => setError(mensajeDeError(e, 'No se pudieron cargar los porcentajes.')))
	}, [idPlaza])
	useEffect(cargar, [cargar])
	// Si se llegó del Tablero de Dirección, lleva aquí y deja el foco en el botón de ese servicio.
	useEffect(() => {
		if (!datos || !inicial.current) return
		const boton = document.getElementById(`comision-capturar-${inicial.current}`)
		inicial.current = null
		caja.current?.scrollIntoView({ block: 'center' })
		boton?.focus({ preventScroll: true })
	}, [datos])

	if (error && !datos) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>{error}</Alert>
	if (!datos) return <Box aria-busy="true" aria-label="Cargando los porcentajes"><Skeleton width="70%" /><Skeleton variant="rounded" height={72} sx={{ mt: 1 }} /></Box>
	return (
		<Box ref={caja}>
			<Typography sx={{ color: colores.texto2, mb: 2 }}>Cuánto cobra la empresa de cada pago válido, según el contrato. Cada mes usa el porcentaje que tenía vigente: cambiarlo no mueve los meses anteriores. Con él se estima la comisión en el Tablero de Dirección.</Typography>
			{aviso && <Alert severity="success" role="status" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
			{datos.servicios.length === 0 && <Typography sx={{ color: colores.texto2 }}>Esta plaza todavía no tiene servicios. Agrega uno arriba.</Typography>}
			<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
				{datos.servicios.map((s) => {
					const abrir = (modo, vigencia) => { setAviso(''); setDialogo({ modo, servicio: s, vigencia }) }
					const hay = s.vigencias.some((v) => !v.anulado_en)
					return (
						<Box component="li" key={s.id_servicio} sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 2 }}>
							<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
								<Box sx={{ minWidth: 0 }}>
									<Typography component="h4" sx={{ fontWeight: 500, color: colores.tinta }}>{s.nombre}</Typography>
									<Typography sx={{ color: s.actual ? colores.tinta : colores.texto2, ...tnum }}>{s.actual ? `${porciento(s.actual.porcentaje)} desde ${nombreMes(s.actual.desde)}` : 'Sin porcentaje capturado'}</Typography>
									{s.proxima && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{s.actual ? 'Cambia a' : 'Empieza con'} {porciento(s.proxima.porcentaje)} en {nombreMes(s.proxima.desde)}</Typography>}
								</Box>
								<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
									{s.vigencias.length > 0 && <Button variant="text" onClick={() => setAbiertos((a) => ({ ...a, [s.id_servicio]: !a[s.id_servicio] }))} aria-expanded={Boolean(abiertos[s.id_servicio])} sx={{ height: altos.control, color: colores.marino }}>{abiertos[s.id_servicio] ? 'Ocultar historial' : `Historial (${s.vigencias.length})`}</Button>}
									<Button id={`comision-capturar-${s.id_servicio}`} variant="text" onClick={() => abrir(hay ? 'cambiar' : 'capturar')} sx={{ height: altos.control, color: colores.marino }} aria-label={`${hay ? 'Cambiar' : 'Capturar'} el porcentaje de ${s.nombre}`}>{hay ? 'Cambiar' : 'Capturar'}</Button>
								</Box>
							</Box>
							{s.aviso_fichas && <Alert severity="info" sx={{ mt: 1.5 }}>{s.aviso_fichas}</Alert>}
							{abiertos[s.id_servicio] && <Historial s={s} onAccion={abrir} />}
						</Box>
					)
				})}
			</Box>
			{dialogo && <DialogoComision que={dialogo} idPlaza={idPlaza} plaza={plaza} limites={datos} onCerrar={() => setDialogo(null)} onHecho={(nuevo, texto) => { setDatos(nuevo); setAviso(texto); setDialogo(null) }} />}
		</Box>
	)
}
ComisionPlaza.propTypes = { idPlaza: PropTypes.number.isRequired, plaza: PropTypes.string.isRequired, servicioInicial: PropTypes.number }

export default ComisionPlaza

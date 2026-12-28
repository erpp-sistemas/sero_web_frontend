// S22-a: desde qué día es obligatorio checar entrada y salida (solo Superadmin). Mientras no haya fecha, a nadie se le reclama en ninguna pantalla.
// Gestores de campo: por servicio de la plaza. Personal de oficina: una sola fecha para toda la empresa. Misma forma que el porcentaje de comisión:
// nada se edita ni se borra, y lo que se ve antes de guardar lo calcula el servidor (…/checada/simular).
import { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, OutlinedInput, Radio, RadioGroup, Skeleton, Typography } from '@mui/material'
import { altos, colores, esquinas, letra } from '../../../tema/nombres'
import { Pill } from '../../../components/piezas'
import { anularChecadaRequest, checadaPlazaRequest, guardarChecadaRequest, simularChecadaRequest } from '../../../api/catalogoAdmin'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { Campo, ChipEstado } from '../../usuarios/componentes/comunes'
import { estiloInput } from '../../usuarios/componentes/utilidades'

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const enUTC = (f) => new Date(`${f}T00:00:00Z`)
const largo = (f) => new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(enUTC(f)).replace(',', '')
const cuando = (f) => new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(f))
const enDias = (dias) => {
	const d = [...dias].map(Number)
	if (d.length === 7) return 'todos los días'
	if (d.length > 2 && d[d.length - 1] - d[0] === d.length - 1) return `de ${DIAS[d[0] - 1]} a ${DIAS[d[d.length - 1] - 1]}`
	const n = d.map((x) => DIAS[x - 1])
	return n.length === 1 ? `solo los ${n[0]}` : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
}
const regla = (v) => (v.obligatorio ? `Obligatorio desde el ${largo(v.desde)}, ${enDias(v.dias)}` : `Deja de ser obligatorio desde el ${largo(v.desde)}`)
const nombreGrupo = (g) => (g.grupo === 'oficina' ? 'Personal de oficina' : `Gestores de ${g.nombre}`)
const tnum = { fontVariantNumeric: 'tabular-nums' }
const unas = (n) => Math.round(n)

// --- Qué va a cambiar, en frases.
const Cambia = ({ v, grupo, plaza }) => {
	const quienes = grupo.grupo === 'oficina' ? `${v.personas} personas de oficina de toda la empresa` : `${v.personas} ${v.personas === 1 ? 'gestor' : 'gestores'} de ${plaza}`
	const e = v.ejemplo
	const partes = e ? [[e.sin_entrada, 'sin entrada'], [e.sin_salida, 'sin salida'], [e.sin_visitas ?? 0, 'con entrada pero sin visitas']].filter(([n]) => unas(n) > 0).map(([n, t]) => `${unas(n)} ${t}`) : []
	return (
		<Box sx={{ display: 'grid', gap: 1, ...tnum }}>
			<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 0.5 }}>
				{v.cambia.map((t) => (
					<Typography component="li" key={t.desde} sx={{ color: colores.tinta }}>
						{t.hasta === null ? `Desde el ${largo(t.desde)}` : t.hasta === t.desde ? `El ${largo(t.desde)}` : `Del ${largo(t.desde)} al ${largo(t.hasta)}`}, {t.despues
							? `checar es obligatorio, ${enDias(t.despues)}${t.antes ? ` (antes, ${enDias(t.antes)})` : ''}.`
							: 'checar ya no es obligatorio.'}
					</Typography>
				))}
			</Box>
			{v.personas !== null && <Typography sx={{ color: colores.texto2 }}>Aplica hoy a {quienes}. No cuentan las cuentas de prueba o de sistema ni quien no lleva registro de jornada.</Typography>}
			{e && (
				<Typography sx={{ color: colores.texto2 }}>
					{unas(e.incidencias_al_dia) > 0
						? `Si checan como en ${MESES[Number(e.mes.slice(5, 7)) - 1]}, saldrían unas ${unas(e.incidencias_al_dia)} checadas por revisar cada día${partes.length ? `: ${partes.join(', ')}` : ''}.`
						: `Si checan como en ${MESES[Number(e.mes.slice(5, 7)) - 1]}, casi no habría checadas por revisar.`}
					{unas(e.sin_nada) > 0 && ` Aparte, ${unas(e.sin_nada) === 1 ? 'una persona al día no checó' : `unas ${unas(e.sin_nada)} personas al día no checaron`}${grupo.grupo === 'oficina' ? '' : unas(e.sin_nada) === 1 ? ' ni hizo visitas' : ' ni hicieron visitas'}.`}
				</Typography>
			)}
			{!e && v.cambia.some((t) => t.despues) && v.personas > 0 && (
				<Alert severity="warning">
					{v.ultima_checada ? `La última checada de estas personas es del ${largo(v.ultima_checada)}.` : 'Estas personas no tienen checadas en los últimos 6 meses.'} Antes de guardar, confirma que {grupo.grupo === 'oficina' ? 'el checador manda' : 'la app manda'} sus datos: si no, todas saldrían sin checar.
				</Alert>
			)}
			{v.pasado && <Typography sx={{ color: colores.aviso }}>Cambia días que ya pasaron. {v.cambia.some((t) => t.despues) ? 'Hazlo solo si las personas ya lo sabían.' : 'Lo que faltaba de esos días deja de marcarse.'}</Typography>}
		</Box>
	)
}
Cambia.propTypes = { v: PropTypes.object.isRequired, grupo: PropTypes.object.isRequired, plaza: PropTypes.string.isRequired }

// --- Diálogo: capturar o cambiar (elige día), corregir (día fijo) o anular.
const DialogoChecada = ({ que, idPlaza, plaza, limites, onCerrar, onHecho }) => {
	const { modo, grupo, vigencia } = que
	const anular = modo === 'anular'
	const [obligatorio, setObligatorio] = useState(vigencia?.obligatorio ?? true)
	const [desde, setDesde] = useState(vigencia?.desde ?? '')
	const [dias, setDias] = useState(vigencia?.dias ?? grupo.actual?.dias ?? limites.dias_inicial)
	const [comentario, setComentario] = useState('')
	const [vista, setVista] = useState({}) // { clave, data, error }
	const [error, setError] = useState('')
	const [faltaComentario, setFaltaComentario] = useState(false)
	const [guardando, setGuardando] = useState(false)
	const [vuelta, setVuelta] = useState(0)

	const quienes = { grupo: grupo.grupo, ...(grupo.id_servicio ? { id_servicio: grupo.id_servicio } : {}) }
	const completo = /^20\d{2}-\d{2}-\d{2}$/.test(desde) && (!obligatorio || dias)
	const clave = anular ? 'anular' : completo ? `${desde}|${obligatorio}|${obligatorio ? dias : ''}` : ''
	const cambio = { desde, obligatorio, ...(obligatorio ? { dias } : {}) }
	useEffect(() => {
		if (!clave) return undefined
		let vigente = true
		const espera = setTimeout(() => {
			simularChecadaRequest(idPlaza, { ...quienes, ...(anular ? { id_vigencia: vigencia.id } : cambio) })
				.then(({ data }) => { if (vigente) setVista({ clave, data }) })
				.catch((e) => { if (vigente) setVista({ clave, error: mensajeDeError(e) }) })
		}, anular ? 0 : 350)
		return () => { vigente = false; clearTimeout(espera) }
	}, [clave, vuelta]) // eslint-disable-line react-hooks/exhaustive-deps

	const lista = vista.clave === clave && clave ? vista : null
	const pide = Boolean(lista?.data?.pide_comentario)
	const faltaPorQue = faltaComentario && pide && !comentario.trim()
	const guardar = async (e) => {
		e.preventDefault()
		e.stopPropagation()
		if (!lista?.data) return
		if (pide && !comentario.trim()) { setFaltaComentario(true); document.getElementById('checada-comentario')?.focus(); return }
		setGuardando(true)
		setError('')
		try {
			const datos = { ...quienes, comentario: comentario.trim() || undefined, version: lista.data.version }
			const { data } = anular ? await anularChecadaRequest(idPlaza, vigencia.id, datos) : await guardarChecadaRequest(idPlaza, { ...datos, ...cambio })
			onHecho(data, anular ? `Se anuló la fecha del ${largo(vigencia.desde)} de ${nombreGrupo(grupo)}.` : `${nombreGrupo(grupo)}: ${regla(cambio).replace(/^./, (l) => l.toLowerCase())}.`)
		} catch (err) {
			setError(mensajeDeError(err))
			setVuelta((n) => n + 1) // si alguien más cambió algo, la vista previa se vuelve a pedir
			setGuardando(false)
		}
	}
	const titulo = { capturar: '¿Desde cuándo es obligatorio checar?', cambiar: 'Cambiar desde otra fecha', corregir: `Corregir lo del ${vigencia ? largo(vigencia.desde) : ''}`, anular: `Anular la fecha del ${vigencia ? largo(vigencia.desde) : ''}` }[modo]
	return (
		<Dialog open onClose={guardando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-checada">
			<form onSubmit={guardar} noValidate>
				<DialogTitle id="titulo-checada" sx={{ fontSize: letra.subtitulo, fontWeight: 500, pb: 0.5 }}>{titulo}</DialogTitle>
				<DialogContent>
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
						{nombreGrupo(grupo)}{grupo.grupo === 'oficina' ? ', toda la empresa' : `, ${plaza}`}. {anular ? 'No se borra: queda en el historial y esos días vuelven a como estaban antes.' : 'Los días anteriores a la fecha no cuentan.'}
					</Typography>
					{!anular && (
						<Box sx={{ display: 'grid', gap: 2 }}>
							{(modo !== 'capturar' || vigencia) && (
								<RadioGroup row aria-label="Qué cambia" value={obligatorio ? 'si' : 'no'} onChange={(e) => setObligatorio(e.target.value === 'si')}>
									<FormControlLabel value="si" control={<Radio size="small" />} label="Es obligatorio checar" />
									<FormControlLabel value="no" control={<Radio size="small" />} label="Deja de ser obligatorio" />
								</RadioGroup>
							)}
							<Campo id="checada-desde" etiqueta="Desde qué día" obligatorio ayuda={modo === 'corregir' ? 'Para mover la fecha, anula esta y captura otra.' : undefined}>
								<OutlinedInput id="checada-desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} disabled={modo === 'corregir'} autoFocus={modo !== 'corregir'}
									inputProps={{ min: limites.desde_minimo, max: limites.desde_maximo }} sx={{ ...estiloInput, ...tnum, width: { xs: '100%', sm: 220 } }} />
							</Campo>
							{obligatorio && (
								<Box>
									<Typography id="checada-dias" sx={{ mb: 0.75, color: colores.tinta }}>Qué días se trabajan</Typography>
									<Box role="group" aria-labelledby="checada-dias" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
										{DIAS.map((n, i) => {
											const d = String(i + 1)
											const activo = dias.includes(d)
											return <Pill key={d} type="button" activo={activo} texto={n.replace(/^./, (l) => l.toUpperCase())} onClick={() => setDias(activo ? dias.replace(d, '') : [...dias, d].sort().join(''))} />
										})}
									</Box>
									<Typography sx={{ mt: 0.75, fontSize: letra.nota, color: dias ? colores.texto3 : colores.error }}>{dias ? 'Los demás días nadie tiene que checar. Los feriados tampoco cuentan.' : 'Elige al menos un día.'}</Typography>
								</Box>
							)}
						</Box>
					)}
					{clave && (
						<Box role="status" aria-live="polite" sx={{ mt: 2, p: 2, borderRadius: esquinas.control, bgcolor: colores.banda, border: `1px solid ${colores.linea}` }}>
							<Typography sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Qué va a cambiar</Typography>
							{!lista ? <Skeleton width="80%" aria-label="Calculando" /> : lista.error ? <Typography sx={{ color: colores.error }}>{lista.error} <Button variant="text" size="small" onClick={() => { setVista({}); setVuelta((n) => n + 1) }}>Reintentar</Button></Typography> : <Cambia v={lista.data} grupo={grupo} plaza={plaza} />}
						</Box>
					)}
					{lista?.data && (
						<Campo id="checada-comentario" etiqueta={pide ? 'Por qué' : 'Comentario (opcional)'} obligatorio={pide} sx={{ mt: 2 }} error={faltaPorQue ? 'Escribe por qué: queda en el historial.' : ''}
							ayuda={pide ? 'Por ejemplo: la app nueva se retrasó una semana. Queda en el historial.' : 'Por ejemplo: arranque con la app nueva. Queda en el historial.'}>
							<OutlinedInput id="checada-comentario" value={comentario} onChange={(e) => setComentario(e.target.value)} multiline minRows={2} fullWidth
								inputProps={{ maxLength: 500, 'aria-invalid': faltaPorQue, 'aria-describedby': faltaPorQue ? 'checada-comentario-error' : 'checada-comentario-ayuda' }} />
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
DialogoChecada.propTypes = { que: PropTypes.object.isRequired, idPlaza: PropTypes.number.isRequired, plaza: PropTypes.string.isRequired, limites: PropTypes.object.isRequired, onCerrar: PropTypes.func.isRequired, onHecho: PropTypes.func.isRequired }

const estadoDe = (v, g) => (v.anulado_en ? ['neutro', 'Anulada'] : g.actual?.id === v.id ? ['exito', 'Vigente hoy'] : g.actual && v.desde < g.actual.desde ? ['neutro', 'Días anteriores'] : ['info', 'Empieza después'])

const Historial = ({ g, onAccion }) => (
	<Box component="ol" aria-label={`Historial de ${nombreGrupo(g)}`} sx={{ m: 0, mt: 1.5, p: 0, listStyle: 'none' }}>
		{g.vigencias.map((v) => {
			const [tipo, texto] = estadoDe(v, g)
			return (
				<Box component="li" key={v.id} sx={{ py: 1.25, borderTop: `1px solid ${colores.linea}` }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
						<Box component="span" sx={{ color: v.anulado_en ? colores.texto3 : colores.tinta, textDecoration: v.anulado_en ? 'line-through' : 'none', ...tnum }}>{regla(v)}</Box>
						<ChipEstado tipo={tipo}>{texto}</ChipEstado>
						{!v.anulado_en && (
							<Box sx={{ ml: 'auto', mr: -1 }}>
								<Button variant="text" aria-label={`Corregir: ${regla(v)}`} onClick={() => onAccion('corregir', v)} sx={{ height: 32, px: 1, minWidth: 0, fontSize: letra.apoyo, color: colores.marino }}>Corregir</Button>
								<Button variant="text" aria-label={`Anular: ${regla(v)}`} onClick={() => onAccion('anular', v)} sx={{ height: 32, px: 1, minWidth: 0, fontSize: letra.apoyo, color: colores.error }}>Anular</Button>
							</Box>
						)}
					</Box>
					<Typography component="div" sx={{ fontSize: letra.apoyo, color: colores.texto2, overflowWrap: 'anywhere', ...tnum }}>
						Capturada por {v.creado_por || 'alguien'}, {cuando(v.creado_en)}{v.comentario && `: “${v.comentario}”`}
						{v.anulado_en && <Box component="span" sx={{ display: 'block' }}>Anulada por {v.anulado_por || 'alguien'}, {cuando(v.anulado_en)}{v.anulado_comentario ? `: “${v.anulado_comentario}”` : ''}</Box>}
					</Typography>
				</Box>
			)
		})}
	</Box>
)
Historial.propTypes = { g: PropTypes.object.isRequired, onAccion: PropTypes.func.isRequired }

const ChecadaPlaza = ({ idPlaza, plaza }) => {
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState('')
	const [abiertos, setAbiertos] = useState({})
	const [dialogo, setDialogo] = useState(null)

	const cargar = useCallback(() => {
		setError('')
		checadaPlazaRequest(idPlaza).then(({ data }) => setDatos(data)).catch((e) => setError(mensajeDeError(e, 'No se pudieron cargar las fechas.')))
	}, [idPlaza])
	useEffect(cargar, [cargar])

	if (error && !datos) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={cargar}>Reintentar</Button>}>{error}</Alert>
	if (!datos) return <Box aria-busy="true" aria-label="Cargando las fechas"><Skeleton width="70%" /><Skeleton variant="rounded" height={72} sx={{ mt: 1 }} /></Box>
	return (
		<Box>
			<Typography sx={{ color: colores.texto2, mb: 2 }}>Mientras no captures una fecha, nadie tiene que checar y SERO no le reclama a nadie. Desde ese día, lo que falte se marca en Hoy en campo, Desempeño, el Tablero de Gerente y Asistencia.</Typography>
			{aviso && <Alert severity="success" role="status" onClose={() => setAviso('')} sx={{ mb: 2 }}>{aviso}</Alert>}
			<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
				{datos.grupos.map((g) => {
					const abrir = (modo, vigencia) => { setAviso(''); setDialogo({ modo, grupo: g, vigencia }) }
					const hay = g.vigencias.some((v) => !v.anulado_en)
					const nombre = nombreGrupo(g)
					return (
						<Box component="li" key={g.clave} sx={{ borderTop: `1px solid ${colores.linea}`, py: 2, '&:last-of-type': { pb: 0 } }}>
							<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
								<Box sx={{ minWidth: 0, flex: '1 1 240px' }}>
									<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>{nombre}</Typography>
									<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{g.grupo === 'oficina' ? 'Checan en el checador. La fecha vale para toda la empresa, no solo para esta plaza.' : 'Checan en la app.'}</Typography>
									<Typography sx={{ mt: 0.5, color: g.actual ? colores.tinta : colores.texto2, ...tnum }}>{g.actual ? regla(g.actual) : 'Hoy no es obligatorio'}</Typography>
									{g.proxima && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{regla(g.proxima)}</Typography>}
								</Box>
								<Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
									{g.vigencias.length > 0 && <Button variant="text" onClick={() => setAbiertos((a) => ({ ...a, [g.clave]: !a[g.clave] }))} aria-expanded={Boolean(abiertos[g.clave])} sx={{ height: altos.control, color: colores.marino }}>{abiertos[g.clave] ? 'Ocultar historial' : `Historial (${g.vigencias.length})`}</Button>}
									<Button variant="text" onClick={() => abrir(hay ? 'cambiar' : 'capturar')} sx={{ height: altos.control, color: colores.marino }} aria-label={`${hay ? 'Cambiar' : 'Capturar'} la fecha de ${nombre}`}>{hay ? 'Cambiar' : 'Capturar'}</Button>
								</Box>
							</Box>
							{abiertos[g.clave] && <Historial g={g} onAccion={abrir} />}
						</Box>
					)
				})}
			</Box>
			{dialogo && <DialogoChecada que={dialogo} idPlaza={idPlaza} plaza={plaza} limites={datos} onCerrar={() => setDialogo(null)} onHecho={(nuevo, texto) => { setDatos(nuevo); setAviso(texto); setDialogo(null) }} />}
		</Box>
	)
}
ChecadaPlaza.propTypes = { idPlaza: PropTypes.number.isRequired, plaza: PropTypes.string.isRequired }

export default ChecadaPlaza

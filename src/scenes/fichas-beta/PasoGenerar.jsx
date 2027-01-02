// S18 Fichas (beta), paso 3: generar. El porcentaje lo escribe quien genera, cada vez; si no es el último que se usó, dice por qué. Antes de guardar se ve el resumen.
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, FormControlLabel, InputAdornment, LinearProgress, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import { avanceEntregaRequest, avisarListasRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Tarjeta } from '../../components/piezas'
import { colores, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { Campo } from '../usuarios/componentes/comunes'
import DialogoGenerar from './DialogoGenerar'
import { cobroDe, enLista, fichas, leerPorcentaje, nombreMes, nombresDe, numero, pesos, plural, porciento, tnum, useAvance } from './comun'
import { conMayuscula, seHace, soloMes, vivas } from './pasos'

// Mientras se comprueban las fotos. Al cerrarse, se vuelve a leer el mes y se pasa solo a Entregar.
const EnCurso = ({ e, onEntrega, onCambio }) => {
	const [a, setA] = useState(e)
	const fallo = e.estado === 'con_fallas' && !e.haciendo
	useAvance(!fallo, () => avanceEntregaRequest(e.id_entrega), (x) => { setA(x); if (!x.haciendo || !seHace(x)) onCambio() })
	if (fallo) return <Alert severity="warning" action={<Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => onEntrega(e.id_entrega)}>Ver qué falta</Button>}>{e.fallas > 0 ? `${plural(e.fallas, 'ficha no salió', 'fichas no salieron')}. ` : ''}La entrega se cierra cuando todas estén completas.</Alert>
	return (
		<Box>
			<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>Se está revisando que las fotos existan. Van {numero(a.congeladas ?? 0)} de {fichas(e.fichas)}. Puedes salir de la pantalla: sigue sola.</Typography>
			<LinearProgress variant="determinate" value={((a.congeladas ?? 0) / e.fichas) * 100} aria-label="Avance de la revisión de las fotos" />
		</Box>
	)
}
EnCurso.propTypes = { e: PropTypes.object.isRequired, onEntrega: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired }

// Quien no genera: quién sí, y cómo avisarle.
const SinPermiso = ({ ctx, d }) => {
	const [aviso, setAviso] = useState({})
	const avisar = async () => {
		setAviso({ pidiendo: true })
		try { setAviso({ personas: (await avisarListasRequest(ctx, d.mes)).data.personas }) } catch (e) { setAviso({ error: mensajeDeError(e, 'No se pudo avisar.') }) }
	}
	if (!d.pueden_generar?.length) return <Typography sx={{ color: colores.texto2 }}>Todavía nadie puede generarlas en esta plaza. Pide a un administrador que le dé el permiso a alguien.</Typography>
	const una = d.pueden_generar.length === 1
	return (
		<>
			<Typography sx={{ color: colores.tinta, mb: 1.5 }}>Las genera el gerente. En esta plaza {una ? 'puede hacerlo' : 'pueden hacerlo'}: {enLista(d.pueden_generar)}.</Typography>
			{aviso.personas && <Alert severity="success" role="status">{aviso.personas.length === 1 ? 'Ya se le avisó a' : 'Ya se les avisó a'} {enLista(aviso.personas)}.</Alert>}
			{!aviso.personas && !d.real.puede && <Typography sx={{ color: colores.texto2 }}>{d.real.motivo.texto}</Typography>}
			{!aviso.personas && d.real.puede && <Button variant="contained" disabled={Boolean(aviso.pidiendo)} onClick={avisar}>{aviso.pidiendo ? 'Avisando…' : una ? 'Avisarle que ya están listas' : 'Avisarles que ya están listas'}</Button>}
			{aviso.error && <Alert severity="error" sx={{ mt: 1.5 }}>{aviso.error}</Alert>}
		</>
	)
}
SinPermiso.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired }

const PasoGenerar = ({ ctx, d, procesosServicio, escrito, onEscribir, poner, puede, onEncender, onCambio, onEntrega }) => {
	const listas = useMemo(() => d.cuentas.filter((f) => !f.falta.length), [d])
	const faltan = d.cuentas.length - listas.length
	const [intento, setIntento] = useState(false)
	const [confirmar, setConfirmar] = useState(false)
	const todas = !listas.length || escrito.todas
	const van = todas ? d.cuentas : listas
	const n = leerPorcentaje(escrito.porcentaje)
	const cobro = useMemo(() => (n ? cobroDe(van, n) : null), [van, n])
	const actuales = vivas(d)
	const enCurso = actuales.find(seHace)
	const mes = nombreMes(d.mes)
	const marco = (titulo, hijos) => <Tarjeta id="paso-generar" data-ayuda="fichas-generar" titulo={titulo}>{hijos}</Tarjeta>
	if (enCurso) return marco(`Las fichas de ${mes} se están generando`, <EnCurso e={enCurso} onEntrega={onEntrega} onCambio={onCambio} />)
	if (!van.length) return marco(actuales.length ? `Las fichas de ${mes} ya se generaron` : 'Todavía no hay fichas que generar', actuales.length ? <Button variant="contained" onClick={() => poner({ paso: 'entregar', ver: null }, { nuevo: true })}>Seguir a Entregar</Button> : null)
	const titulo = van.length === 1 ? `¿Generamos la ficha de ${mes}?` : `¿Generamos las ${fichas(van.length)} de ${mes}?`
	if (!puede('fichas_beta', 'create')) return marco(titulo, <SinPermiso ctx={ctx} d={d} />)
	if (!d.real.puede) return marco(titulo, <><Typography sx={{ color: colores.texto2 }}>{d.real.motivo.texto}</Typography>{onEncender && d.real.motivo.codigo === 'apagada' && <Button variant="outlined" sx={{ mt: 1.5 }} onClick={onEncender}>Encender la generación</Button>}</>)

	const { propuesto, origen } = d.porcentaje
	const distinto = Boolean(n) && propuesto !== null && Math.abs(propuesto - n) > 0.001
	const motivo = escrito.motivo.trim()
	const sinMotivo = distinto && motivo.length < 5
	const revisadas = listas.length - d.conteos.sin_revisar
	const seguir = () => {
		if (n && !sinMotivo) { setConfirmar(true); return }
		setIntento(true)
		document.getElementById(n ? 'motivo' : 'porcentaje')?.focus()
	}
	return marco(titulo, (
		<>
			<Box data-ayuda="fichas-porcentaje" sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-start' }}>
				<Campo id="porcentaje" etiqueta="¿Qué porcentaje de honorarios se cobra?" error={escrito.porcentaje && !n ? 'Escribe un número mayor que 0 y hasta 100, con dos decimales como máximo.' : intento && !n ? 'Falta el porcentaje.' : ''} sx={{ flex: '0 1 320px' }}>
					<TextField id="porcentaje" size="small" value={escrito.porcentaje} onChange={(e) => onEscribir({ porcentaje: e.target.value.slice(0, 7), origen: 'escrito' })} error={Boolean((escrito.porcentaje || intento) && !n)} autoComplete="off" sx={{ width: 140 }}
						InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} inputProps={{ inputMode: 'decimal' }} />
				</Campo>
				{propuesto !== null && (
					<Box sx={{ pt: { sm: '28px' }, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5 }}>
						<Typography sx={{ color: colores.texto2, ...tnum }}>{origen === 'ultimo' ? `El último que se usó aquí es ${porciento(propuesto)}.` : `Hasta ahora se ha cobrado ${porciento(propuesto)}.`}</Typography>
						{propuesto !== n && <Button size="small" variant="outlined" onClick={() => onEscribir({ porcentaje: String(propuesto), origen })}>Usar {porciento(propuesto)}</Button>}
					</Box>
				)}
			</Box>
			{distinto && (
				<Campo id="motivo" etiqueta={`La última vez se cobró ${porciento(propuesto)}. Escribe por qué ahora es distinto: se le avisa a dirección.`} error={intento && sinMotivo ? 'Escríbelo con 5 letras o más.' : ''} sx={{ mt: 2, maxWidth: 640 }}>
					<TextField id="motivo" size="small" fullWidth value={escrito.motivo} onChange={(e) => onEscribir({ motivo: e.target.value.slice(0, 300) })} error={intento && sinMotivo} />
				</Campo>
			)}
			{n && <Typography role="status" sx={{ color: colores.tinta, mt: 2, ...tnum }}>Con {porciento(n)}, los honorarios son <strong>{pesos(cobro.honorarios)}</strong> más <strong>{pesos(cobro.iva)}</strong> de IVA.</Typography>}
			{faltan > 0 && (listas.length > 0 ? (
				<Box sx={{ mt: 2.5 }}>
					<Typography id="generar-cuales" sx={{ color: colores.tinta }}>{faltan === 1 ? 'A 1 ficha le falta algo. ¿Qué hacemos con ella?' : `A ${fichas(faltan)} les falta algo. ¿Qué hacemos con ellas?`}</Typography>
					<RadioGroup aria-labelledby="generar-cuales" value={todas ? 'todas' : 'listas'} onChange={(e) => onEscribir({ todas: e.target.value === 'todas' })}>
						<FormControlLabel value="listas" control={<Radio size="small" />} label="Dejarlas fuera por ahora. Se pueden generar después, cuando estén completas." />
						<FormControlLabel value="todas" control={<Radio size="small" />} label="Generarlas así. Saldrán sin lo que les falta." />
					</RadioGroup>
				</Box>
			) : <Alert severity="warning" sx={{ mt: 2 }}>A todas les falta algo. Saldrán sin eso.</Alert>)}
			<Box sx={{ my: 2.5 }}>
				<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>Antes de generar</Typography>
				{listas.length > 0 && <Typography component="div" sx={{ color: colores.texto2, ...tnum }}>{d.conteos.sin_revisar ? <>Has revisado {numero(revisadas)} de {fichas(listas.length)}. <Accion onClick={() => poner({ paso: 'revisar', ver: 'sin', pagina: null }, { nuevo: true })} sx={{ minHeight: 24 }}>{d.conteos.sin_revisar === 1 ? 'Ver la que falta' : 'Ver las que faltan'}</Accion></> : 'Ya revisaste todas las fichas.'}</Typography>}
				<Typography sx={{ color: d.mes_sin_terminar ? colores.aviso : colores.texto2 }}>{d.mes_sin_terminar ? `${conMayuscula(soloMes(d.mes))} todavía no termina: pueden llegar más pagos.` : `${conMayuscula(soloMes(d.mes))} ya terminó: no deberían llegar más pagos.`}</Typography>
				{actuales.length > 0 && <Typography sx={{ color: colores.texto2 }}>Será otra entrega de {mes}, con folios nuevos.</Typography>}
			</Box>
			<Button variant="contained" onClick={seguir}>Generar {fichas(van.length)}</Button>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 1 }}>Antes de guardar ves el resumen.</Typography>
			{confirmar && (
				<DialogoGenerar ctx={ctx} d={d} van={van} todas={todas && faltan > 0} porcentaje={n} origen={escrito.origen} motivo={distinto ? motivo : null} procesos={nombresDe(d.procesos, procesosServicio)}
					onCerrar={(cambio) => { setConfirmar(false); if (cambio) onCambio() }}
					onLista={() => { setConfirmar(false); onEscribir(null); poner({ paso: null, ver: null }); onCambio() }} />
			)}
		</>
	))
}
PasoGenerar.propTypes = {
	ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, procesosServicio: PropTypes.array.isRequired, escrito: PropTypes.object.isRequired, onEscribir: PropTypes.func.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired,
	onEncender: PropTypes.func, onCambio: PropTypes.func.isRequired, onEntrega: PropTypes.func.isRequired,
}

export default PasoGenerar

// S18 Fichas (beta) › Formato › Cambiar el formato. A la izquierda las opciones; a la derecha la ficha real de una cuenta, con la marca VISTA PREVIA.
// Es el mismo PDF que saldrá, con un mapa de ejemplo. Nada se guarda hasta confirmar.
import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Radio, RadioGroup, Skeleton, TextField, Typography } from '@mui/material'
import { cuentasFormatoRequest, guardarFormatoRequest, vistaPreviaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Tarjeta } from '../../components/piezas'
import useAlCambiarPlaza from '../../hooks/useAlCambiarPlaza'
import useDiasPagos from '../../hooks/useDiasPagos'
import { colores, esquinas, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { Campo } from '../usuarios/componentes/comunes'
import { nombreMes, plural, useLectura } from './comun'
import { faltaEnFormato } from './textos'

const RENGLONES = [['pago', 'Un renglón por pago'], ['dia', 'Un renglón por día, con la suma'], ['uno', 'Un solo renglón, con la suma']]
const DESCRIPCION = [['completa', 'Completa'], ['conceptos', 'Sin repetir conceptos'], ['no', 'No mostrarla']]
const CALIDAD = [['', 'La del servidor'], ['A', 'Alta'], ['C', 'Media'], ['B', 'Ligera']]
const FIRMAS = ['Sin firmas', 'Una firma', 'Dos firmas']
const LADOS = [['izquierda', 'Izquierda'], ['derecha', 'Derecha']]

const Grupo = ({ id, titulo, ayuda, children }) => (
	<Box role="group" aria-labelledby={id} sx={{ minWidth: 0 }}>
		<Typography id={id} component="h3" sx={{ fontWeight: 600, color: colores.tinta }}>{titulo}</Typography>
		{ayuda && <Typography sx={{ color: colores.texto2, fontSize: letra.apoyo }}>{ayuda}</Typography>}
		<Box sx={{ mt: 0.75 }}>{children}</Box>
	</Box>
)
Grupo.propTypes = { id: PropTypes.string.isRequired, titulo: PropTypes.string.isRequired, ayuda: PropTypes.string, children: PropTypes.node }
const Elegir = ({ id, valor, opciones, onCambio }) => (
	<RadioGroup aria-labelledby={id} value={valor} onChange={(e) => onCambio(e.target.value)}>
		{opciones.map(([v, t]) => <FormControlLabel key={v} value={v} label={t} control={<Radio size="small" />} />)}
	</RadioGroup>
)
Elegir.propTypes = { id: PropTypes.string.isRequired, valor: PropTypes.string.isRequired, opciones: PropTypes.array.isRequired, onCambio: PropTypes.func.isRequired }
const Texto = ({ id, etiqueta, valor, max = 80, onCambio, sx }) => <Campo id={id} etiqueta={etiqueta} sx={sx}><TextField id={id} size="small" fullWidth value={valor} onChange={(e) => onCambio(e.target.value.slice(0, max))} autoComplete="off" /></Campo>
Texto.propTypes = { id: PropTypes.string.isRequired, etiqueta: PropTypes.string.isRequired, valor: PropTypes.string.isRequired, max: PropTypes.number, onCambio: PropTypes.func.isRequired, sx: PropTypes.object }

// La ficha de una cuenta real con esas opciones. Se pide sola al abrir o cambiar de cuenta; después, con el botón: cada una tarda un par de segundos.
const Vista = ({ ctx, meses, filtros, onMes, opciones }) => {
	const cuentas = useLectura(filtros.dias ? `${ctx.idPlaza}|${ctx.idServicio}|${filtros.mes}|${filtros.dias}` : null, () => cuentasFormatoRequest(ctx, filtros), { base: 'vista', falla: 'No se pudieron leer las cuentas de ese mes.' })
	const lista = (cuentas.actual && cuentas.data?.cuentas) || []
	const [elegida, setElegida] = useState(null)
	const cuenta = lista.some((c) => c.cuenta === elegida) ? elegida : lista[0]?.cuenta ?? null
	const [v, setV] = useState({})
	const turno = useRef(0)
	const clave = JSON.stringify(opciones)
	const pedir = async () => {
		const mio = ++turno.current
		setV((x) => ({ ...x, cargando: true, error: '' }))
		try {
			const { data } = await vistaPreviaRequest(ctx, filtros, cuenta, opciones)
			if (mio !== turno.current) return
			const bytes = Uint8Array.from(atob(data.pdf), (c) => c.charCodeAt(0))
			setV({ direccion: URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), hojas: data.hojas, clave })
		} catch (e) {
			if (mio === turno.current) setV({ error: mensajeDeError(e, 'No se pudo hacer la vista previa.') })
		}
	}
	useEffect(() => { if (cuenta) pedir(); else { turno.current++; setV({}) } }, [cuenta, filtros.mes]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => () => { if (v.direccion) URL.revokeObjectURL(v.direccion) }, [v.direccion])
	const vieja = v.direccion && v.clave !== clave
	return (
		<Tarjeta id="formato-vista" titulo="Vista previa" descripcion="Así se verá la ficha de esta cuenta. El mapa es de ejemplo.">
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 1.5 }}>
				<TextField select size="small" label="Mes de ejemplo" value={filtros.mes} onChange={(e) => onMes(e.target.value)} sx={{ minWidth: 190 }}>{meses.map((m) => <MenuItem key={m.mes} value={m.mes}>{nombreMes(m.mes)}</MenuItem>)}</TextField>
				{lista.length > 0 && <TextField select size="small" label="Cuenta de ejemplo" value={cuenta} onChange={(e) => setElegida(e.target.value)} sx={{ minWidth: 240 }}>{lista.map((c) => <MenuItem key={c.cuenta} value={c.cuenta}>{`${c.cuenta}, ${plural(c.pagos, 'pago', 'pagos')}`}</MenuItem>)}</TextField>}
				{cuenta && <Button variant="outlined" disabled={v.cargando || !vieja} onClick={pedir}>{v.cargando ? 'Haciéndola…' : 'Ver con mis cambios'}</Button>}
			</Box>
			{cuentas.error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={cuentas.recargar}>Reintentar</Button>}>{cuentas.error.mensaje}</Alert>}
			{cuentas.actual && !cuentas.error && !lista.length && <Typography sx={{ color: colores.texto2 }}>Ese mes no tiene fichas completas para el ejemplo. Elige otro mes.</Typography>}
			{v.error && <Alert severity="error" action={<Button color="inherit" size="small" onClick={pedir}>Reintentar</Button>}>{v.error}</Alert>}
			{v.hojas > 1 && !vieja && <Alert severity="warning" sx={{ mb: 1.5 }}>Con estas opciones, esta ficha ocupa {v.hojas} hojas.</Alert>}
			{vieja && !v.cargando && <Typography role="status" sx={{ color: colores.aviso, fontSize: letra.apoyo, mb: 1 }}>Cambiaste algo. Toca “Ver con mis cambios” para verlo aquí.</Typography>}
			{(v.cargando || (!cuentas.actual && !cuentas.error)) && !v.direccion && <Skeleton variant="rectangular" sx={{ height: { xs: 420, md: 'min(680px, calc(100vh - 260px))' }, borderRadius: esquinas.control }} aria-label="Haciendo la vista previa" />}
			{v.direccion && <Box component="iframe" src={`${v.direccion}#navpanes=0&view=FitH`} title="Vista previa de la ficha" sx={{ width: '100%', height: { xs: 420, md: 'min(680px, calc(100vh - 260px))' }, border: `1px solid ${colores.borde}`, borderRadius: esquinas.control, display: 'block', opacity: v.cargando || vieja ? 0.5 : 1 }} />}
		</Tarjeta>
	)
}
Vista.propTypes = { ctx: PropTypes.object.isRequired, meses: PropTypes.array.isRequired, filtros: PropTypes.object.isRequired, onMes: PropTypes.func.isRequired, opciones: PropTypes.object.isRequired }

const CambiarFormato = ({ ctx, d, meses, plaza, servicio, procesosServicio, onVolver, onListo }) => {
	const { dias } = useDiasPagos(ctx)
	const procesos = useMemo(() => procesosServicio.map((p) => p.id_proceso), [procesosServicio])
	const [op, setOp] = useState(d.base)
	const [guardadas, setGuardadas] = useState(d.base.firmas) // lo escrito en las firmas no se pierde al probar sin ellas
	const poner = (cambio) => setOp((x) => ({ ...x, ...cambio }))
	const entregados = new Set(meses.filter((m) => m.entregado_en).map((m) => m.mes))
	const libres = d.meses.filter((m) => !entregados.has(m))
	const esteMes = d.meses[d.meses.length - 3]
	const [desde, setDesde] = useState(libres.includes(esteMes) ? esteMes : libres[0])
	const [motivo, setMotivo] = useState('')
	const [ejemplo, setEjemplo] = useState(meses[0]?.mes ?? null)
	const [intento, setIntento] = useState(false)
	const [confirmar, setConfirmar] = useState(false)
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const cambio = JSON.stringify(op) !== JSON.stringify(d.base) || Boolean(motivo)
	useAlCambiarPlaza(cambio, `Estás cambiando el formato de las fichas de ${servicio} en ${plaza} y todavía no lo guardas. Si cambias, se borra.`, 'Cambiar y borrarlo')
	const nFirmas = (n) => {
		const otra = (i) => guardadas[i] ?? { nombre: '', puesto: '', lado: (guardadas[0] ?? op.firmas[0])?.lado === 'izquierda' ? 'derecha' : 'izquierda' }
		const nuevas = Array.from({ length: n }, (_, i) => op.firmas[i] ?? otra(i))
		if (n === 2 && nuevas[0].lado === nuevas[1].lado) nuevas[1] = { ...nuevas[1], lado: nuevas[0].lado === 'izquierda' ? 'derecha' : 'izquierda' }
		setGuardadas((g) => Array.from({ length: Math.max(g.length, op.firmas.length) }, (_, i) => op.firmas[i] ?? g[i]))
		poner({ firmas: nuevas })
	}
	// Con dos firmas, mover una de lado mueve la otra: nunca quedan encimadas.
	const firma = (i, c) => poner({ firmas: op.firmas.map((f, j) => (j === i ? { ...f, ...c } : c.lado ? { ...f, lado: c.lado === 'izquierda' ? 'derecha' : 'izquierda' } : f)) })
	const falta = faltaEnFormato({ opciones: op, motivo })
	const guardar = async () => {
		setEnviando(true)
		setError('')
		try {
			const { data } = await guardarFormatoRequest(ctx, { desde_mes: desde, ultima: d.ultima, opciones: op, motivo: motivo.trim() })
			onListo(`Se guardó la versión ${data.version}. Se usará desde ${nombreMes(desde)}.`)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo guardar.'))
			setConfirmar(false)
			setEnviando(false)
		}
	}
	return (
		<>
			<Accion onClick={onVolver} sx={{ mb: 1 }}>‹ Formato</Accion>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 5fr) minmax(0, 7fr)' }, gap: 2, alignItems: 'start' }}>
				<Tarjeta id="formato-cambiar" data-ayuda="fichas-formato-opciones" titulo="Cambiar el formato" descripcion={`Empiezas con la última versión. Lo que guardes queda como la versión ${d.siguiente}.`}>
					<Box sx={{ display: 'grid', gap: 2.5 }}>
						<Grupo id="f-firmas" titulo="Firmas">
							<Elegir id="f-firmas" valor={String(op.firmas.length)} opciones={FIRMAS.map((t, i) => [String(i), t])} onCambio={(n) => nFirmas(Number(n))} />
							{op.firmas.map((f, i) => (
								<Box key={i} role="group" aria-labelledby={`firma-${i}`} sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5, mt: 2 }}>
									{op.firmas.length > 1 && <Typography id={`firma-${i}`} sx={{ fontWeight: 500, color: colores.tinta, gridColumn: '1 / -1' }}>{i ? 'Segunda firma' : 'Primera firma'}</Typography>}
									<Texto id={`firma-nombre-${i}`} etiqueta="Nombre" valor={f.nombre} onCambio={(nombre) => firma(i, { nombre })} />
									<Texto id={`firma-puesto-${i}`} etiqueta="Puesto" valor={f.puesto} onCambio={(puesto) => firma(i, { puesto })} />
									<Campo id={`firma-lado-${i}`} etiqueta="De qué lado"><TextField id={`firma-lado-${i}`} select size="small" fullWidth value={f.lado} onChange={(e) => firma(i, { lado: e.target.value })}>{LADOS.map(([v, t]) => <MenuItem key={v} value={v}>{t}</MenuItem>)}</TextField></Campo>
								</Box>
							))}
						</Grupo>
						<Grupo id="f-renglones" titulo="Renglones de pago" ayuda="Al juntarlos, la ficha dice cuántos pagos son y todos sus recibos."><Elegir id="f-renglones" valor={op.renglones} opciones={RENGLONES} onCambio={(renglones) => poner({ renglones })} /></Grupo>
						<Grupo id="f-descripcion" titulo="Descripción del pago"><Elegir id="f-descripcion" valor={op.descripcion} opciones={DESCRIPCION} onCambio={(descripcion) => poner({ descripcion })} /></Grupo>
						<Grupo id="f-mostrar" titulo="Qué más se muestra">
							<FormControlLabel sx={{ display: 'flex' }} label="Mostrar el total pagado" control={<Checkbox size="small" checked={op.total} onChange={(e) => poner({ total: e.target.checked })} />} />
							<FormControlLabel sx={{ display: 'flex' }} label="Mostrar el valor catastral" control={<Checkbox size="small" checked={op.valor_catastral} onChange={(e) => poner({ valor_catastral: e.target.checked })} />} />
						</Grupo>
						<Grupo id="f-textos" titulo="Arriba y abajo de la ficha">
							<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5 }}>
								<Texto id="f-empresa" etiqueta="Nombre de la empresa" valor={op.empresa} onCambio={(empresa) => poner({ empresa })} />
								<Texto id="f-titulo" etiqueta="Título de la ficha" valor={op.titulo} onCambio={(titulo) => poner({ titulo })} />
								<Texto id="f-pie" etiqueta="Texto de abajo, junto a la cuenta" max={60} valor={op.pie} onCambio={(pie) => poner({ pie })} />
								<Texto id="f-pagina" etiqueta="Página de internet" valor={op.pagina} onCambio={(pagina) => poner({ pagina })} />
							</Box>
						</Grupo>
						<Grupo id="f-calidad" titulo="Calidad de las fotos"><Elegir id="f-calidad" valor={op.calidad ?? ''} opciones={CALIDAD} onCambio={(c) => poner({ calidad: c || null })} /></Grupo>
						<Box sx={{ display: 'grid', gap: 1.5, pt: 2, borderTop: `1px solid ${colores.borde}` }}>
							<Campo id="f-desde" etiqueta="Desde qué mes aplica" ayuda="Es el mes de los pagos. Los que ya se entregaron no salen aquí."><TextField id="f-desde" select size="small" fullWidth value={desde} onChange={(e) => setDesde(e.target.value)}>{libres.map((m) => <MenuItem key={m} value={m}>{nombreMes(m)}</MenuItem>)}</TextField></Campo>
							<Campo id="f-motivo" etiqueta="¿Por qué cambia?" ayuda="Ej. El municipio pidió las dos firmas."><TextField id="f-motivo" size="small" fullWidth multiline maxRows={4} value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} /></Campo>
							{intento && falta && <Alert severity="warning">{falta}</Alert>}
							{error && <Alert severity="error">{error}</Alert>}
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
								<Button variant="contained" onClick={() => { setIntento(true); if (!falta) setConfirmar(true) }}>Guardar como versión {d.siguiente}</Button>
								<Button onClick={onVolver}>Cancelar</Button>
							</Box>
						</Box>
					</Box>
				</Tarjeta>
				<Box sx={{ minWidth: 0, position: { md: 'sticky' }, top: { md: 16 } }}>
					{ejemplo ? <Vista ctx={ctx} meses={meses} filtros={{ mes: ejemplo, dias, procesos }} onMes={setEjemplo} opciones={op} /> : <Tarjeta titulo="Vista previa"><Typography sx={{ color: colores.texto2 }}>Saldrá cuando haya pagos cargados.</Typography></Tarjeta>}
				</Box>
			</Box>
			{confirmar && (
				<Dialog open onClose={enviando ? undefined : () => setConfirmar(false)} maxWidth="xs" fullWidth aria-labelledby="formato-confirmar">
					<DialogTitle id="formato-confirmar">Guardar como versión {d.siguiente}</DialogTitle>
					<DialogContent><Typography sx={{ color: colores.texto2 }}>Se usará desde {nombreMes(desde)}. Las entregas que ya existen no cambian.</Typography></DialogContent>
					<DialogActions sx={{ px: 3, pb: 2 }}>
						<Button onClick={() => setConfirmar(false)} disabled={enviando}>Cancelar</Button>
						<Button variant="contained" onClick={guardar} disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
					</DialogActions>
				</Dialog>
			)}
		</>
	)
}
CambiarFormato.propTypes = {
	ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, meses: PropTypes.array.isRequired, plaza: PropTypes.string.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired,
	onVolver: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired,
}

export default CambiarFormato

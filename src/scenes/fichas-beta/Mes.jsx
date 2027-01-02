// S18 Fichas (beta) › Fichas del mes: cómo va el mes y el camino para terminarlo (Completar, Revisar, Generar, Entregar). Plan docs/sprints/S18-rediseno-experiencia-plan.md.
// Los días y los procesos son del mes, no de quien lo abre: los sabe el servidor. El mes, el paso y lo abierto viven en la dirección.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { Alert, AlertTitle, Box, Button, MenuItem, Skeleton, TextField, Typography } from '@mui/material'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import { eleccionRequest, mesRequest } from '../../api/fichasBeta'
import { Cifra, Tarjeta } from '../../components/piezas'
import useAlCambiarPlaza from '../../hooks/useAlCambiarPlaza'
import useContexto from '../../hooks/useContexto'
import { colores, letra } from '../../tema/nombres'
import { Accion } from '../tableros/gerente/piezas'
import { EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import CambiarDias from './CambiarDias'
import Completar from './Completar'
import PasoCompletar from './PasoCompletar'
import PasoEntregar from './PasoEntregar'
import PasoGenerar from './PasoGenerar'
import PasoRevisar from './PasoRevisar'
import Camino from './Camino'
import VerFicha from './VerFicha'
import { conQueSeCuenta, conMayuscula, estadoDePasos, mesInicial, PASOS, pasoQueSigue, queSigue, soloMes, todasDelMes } from './pasos'
import { sinPagosValidos } from './textos'
import { fichas, nombreMes, nombresDe, numero, pesos, soltar, soltarTodas, tnum, ultimoDia, useAlRegresar, useLectura } from './comun'

const SIN_ESCRIBIR = { porcentaje: '', origen: 'escrito', motivo: '', todas: false }
const CLAVES = PASOS.map(([k]) => k)
const mismaCuenta = (a, b) => a.dias === b.dias && a.procesos.join() === b.procesos.join()

const Mes = ({ ctx, meses, onAnterior, servicio, procesosServicio, mes: pedido, url, poner, puede, version, onCambio, onEncender, onEntrega }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const lista = meses.data?.meses ?? []
	const mes = lista.some((m) => m.mes === pedido) ? pedido : mesInicial(lista)
	const datos = useLectura(mes && `${base}|${mes}|${version}`, () => mesRequest(ctx, mes), { base: `${base}|${mes}`, falla: 'No se pudieron leer las fichas de ese mes.' })
	const [marcas, setMarcas] = useState({}) // lo que se marca en Entregar, sin volver a contar todo el mes
	const leido = datos.error ? null : datos.data
	const d = useMemo(() => leido && { ...leido, entregas: leido.entregas.map((e) => ({ ...e, ...marcas[e.id_entrega] })) }, [leido, marcas]) // con un error no se dejan a la vista las cifras de antes
	const leyendo = Boolean(d) && !datos.actual
	const [escrito, setEscrito] = useState({ mes: null, ...SIN_ESCRIBIR }) // lo del paso Generar: no se pierde al ir a otro paso
	const [cambiando, setCambiando] = useState(false)
	const [otro, setOtro] = useState('') // quién cambió los días mientras se trabajaba
	const [recorrido, setRecorrido] = useState([]) // la lista con la que se entró a completar o revisar: no cambia mientras se recorre
	const alCambiar = useAlRegresar(url.completar, onCambio)
	const alMarcar = useAlRegresar(url.ficha, onCambio) // el mes se vuelve a leer al cerrar, no con cada "Se ve bien"
	const [porVer, setPorVer] = useState([]) // las cuentas con las que se entró a ver fichas, en su orden
	const hechas = useRef(new Map()).current
	const desdeFicha = useRef(false) // se entró a corregir desde la ficha: al volver se regresa a ella
	const navigate = useNavigate()
	const conQueSeHacen = `${base}|${mes}|${d?.dias}|${d?.procesos}`
	useEffect(() => () => soltarTodas(hechas), [conQueSeHacen, hechas])
	const verRevision = puede('pagos_validos_beta', 'read')
	const { plaza } = useContexto()
	const deEsteMes = escrito.mes === mes ? escrito : SIN_ESCRIBIR
	useAlCambiarPlaza(Boolean(deEsteMes.porcentaje), `Escribiste un porcentaje para las fichas de ${servicio} en ${plaza?.nombre_plaza} y todavía no lo usas. Si cambias, se borra.`, 'Cambiar y borrarlo')
	const escribir = useCallback((cambios) => setEscrito((e) => (cambios ? { ...(e.mes === mes ? e : SIN_ESCRIBIR), ...cambios, mes } : { mes, ...SIN_ESCRIBIR })), [mes])
	const filtros = useMemo(() => (d && !d.entregado_antes ? { ...ctx, procesos: d.procesos, dias: d.dias, desde: `${mes}-01`, hasta: ultimoDia(mes) } : null), [ctx, d, mes])

	// Al regresar a la pantalla: si otra persona cambió con qué se cuenta, se vuelve a leer y se dice.
	const revisar = useRef(null)
	revisar.current = async () => {
		if (!d || d.entregado_antes || cambiando || document.visibilityState !== 'visible') return
		try {
			const { data } = await eleccionRequest(ctx, mes)
			if (mismaCuenta(data, d.eleccion)) return
			setOtro(data.quien ?? 'Alguien')
			onCambio()
		} catch { /* se vuelve a intentar al regresar otra vez; el servidor lo revisa de todos modos antes de generar */ }
	}
	useEffect(() => {
		const alVolver = () => revisar.current()
		window.addEventListener('focus', alVolver)
		document.addEventListener('visibilitychange', alVolver)
		return () => { window.removeEventListener('focus', alVolver); document.removeEventListener('visibilitychange', alVolver) }
	}, [])
	useEffect(() => { setOtro('') }, [mes])

	if (meses.error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={meses.recargar}>Reintentar</Button>}>{meses.error.mensaje}</Alert>
	if (!meses.data) return <EsqueletoTabla columnas={5} />
	if (!lista.length) return <EstadoPantalla icono={DescriptionOutlinedIcon} titulo="Todavía no hay pagos cargados" descripcion="Las fichas salen de los pagos que manda el municipio." />

	const revisarCuenta = (f, filas, deFicha = false) => { desdeFicha.current = deFicha; setRecorrido(filas); poner({ completar: f.cuenta }, { nuevo: true }) }
	const verFicha = (f, filas) => { setPorVer(filas.map((x) => x.cuenta)); poner({ paso: 'revisar', ficha: f.cuenta }) }
	if (url.completar && verRevision && (d ? filtros : !datos.error)) {
		if (!d) return <EsqueletoTabla columnas={4} />
		const filas = recorrido.length ? recorrido : d.cuentas
		return <Completar filtros={filtros} cuenta={url.completar} visita={filas.find((x) => x.cuenta === url.completar)?.fecha_gestion} lista={filas} textoVolver={url.ficha ? 'Volver a la ficha' : undefined} onIr={(f) => poner({ completar: f.cuenta })} onVolver={() => (desdeFicha.current ? navigate(-1) : poner({ completar: null }))} onCambio={alCambiar} />
	}
	const alMarcarEntrega = (id, m) => setMarcas((x) => ({ ...x, [id]: m }))
	const irAPaso = (k) => poner({ paso: k, ver: null, pagina: null }, { nuevo: true })
	const elegirMes = (
		<TextField select size="small" value={mes} onChange={(e) => poner({ mes: e.target.value, paso: null, ver: null, pagina: null })} sx={{ width: { xs: '100%', sm: 220 } }} SelectProps={{ renderValue: () => 'Cambiar de mes', SelectDisplayProps: { 'aria-label': `Cambiar de mes. Ahora ves ${nombreMes(mes)}` }, MenuProps: { PaperProps: { sx: { maxHeight: 420 } } } }}>
			{lista.map((m) => <MenuItem key={m.mes} value={m.mes}><Box>{conMayuscula(nombreMes(m.mes))}{m.entregado_en && <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2 }}>Ya se entregó</Box>}</Box></MenuItem>)}
		</TextField>
	)
	const marco = (titulo, descripcion, hijos) => <Tarjeta id="fichas-mes" data-ayuda="fichas-mes" titulo={titulo} descripcion={descripcion} acciones={elegirMes} sx={{ mb: 2 }}>{hijos}</Tarjeta>
	const pregunta = `¿Cómo van las fichas de ${nombreMes(mes)}?`
	if (datos.error) {
		return (
			<>
				{marco(pregunta)}
				{datos.error.status === 409
					? <EstadoPantalla icono={DescriptionOutlinedIcon} titulo={datos.error.codigo === 'sin_impreso' ? 'Aquí todavía no se pueden hacer fichas' : 'No se pudieron leer las fichas'} descripcion={datos.error.mensaje} />
					: <Alert severity="error" action={<Button color="inherit" size="small" onClick={datos.recargar}>Reintentar</Button>}><AlertTitle>No se pudieron leer las fichas</AlertTitle>{datos.error.mensaje}</Alert>}
			</>
		)
	}
	if (!d) return <>{marco(pregunta, null, <Skeleton variant="rounded" height={104} />)}<EsqueletoTabla columnas={6} /></>
	if (d.entregado_antes) return marco(`Las fichas de ${nombreMes(mes)} ya se entregaron.`, null, <Button variant="outlined" onClick={() => onAnterior(mes)}>Ver sus fichas</Button>)

	const todas = todasDelMes(d)
	const nombres = nombresDe(d.procesos, procesosServicio)
	const conQue = (
		<Box data-ayuda="fichas-dias" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, mt: 2 }}>
			<Typography sx={{ color: colores.texto2, ...tnum }}>{conQueSeCuenta({ dias: d.dias, procesos: nombres, todos: procesosServicio.every((p) => d.procesos.includes(p.id_proceso)) })}</Typography>
			{d.eleccion.puede ? <Accion onClick={() => setCambiando(true)}>Cambiar</Accion> : <Typography sx={{ color: colores.texto3, fontSize: letra.apoyo }}>Lo elige quien genera las fichas.</Typography>}
		</Box>
	)
	const dialogo = cambiando && <CambiarDias ctx={ctx} servicio={servicio} procesosServicio={procesosServicio} d={d} onCerrar={(cambio) => { setCambiando(false); if (cambio) { setOtro(''); onCambio() } }} />
	const aviso = otro && <Alert severity="info" role="status" onClose={() => setOtro('')} sx={{ mb: 2 }}>{otro} cambió los días que cuentan. {leyendo ? 'Leyendo las cifras nuevas…' : 'Las cifras ya están al día.'}</Alert>
	if (!todas.fichas) {
		return (
			<>
				{aviso}
				{marco(pregunta, null, conQue)}
				<EstadoPantalla icono={DescriptionOutlinedIcon} titulo={d.pagos_cargados.total ? `No hay pagos válidos en ${nombreMes(mes)}` : 'Todavía no hay pagos cargados'}
					descripcion={d.pagos_cargados.total ? sinPagosValidos(d.pagos_cargados.total, d.dias, d.eleccion.puede) : 'Las fichas salen de los pagos que manda el municipio.'} />
				<Box sx={{ mt: 2 }}><PasoEntregar ctx={ctx} d={d} poner={poner} puede={puede} onEntrega={onEntrega} onMarcas={alMarcarEntrega} /></Box>
				{dialogo}
			</>
		)
	}
	const { listas, incompletas, ya_entregadas: ya } = d.conteos
	const veListas = listas.fichas > 0 || !ya.fichas // ya generadas todas, un 0 no dice nada
	const paso = CLAVES.includes(url.paso) ? url.paso : pasoQueSigue(d)
	const cifra = (valor, etiqueta, monto, k, accion) => <Cifra valor={numero(valor)} etiqueta={etiqueta} detalle={pesos(monto)} onValor={valor ? () => irAPaso(k) : undefined} etiquetaValor={accion} />
	return (
		<>
			{aviso}
			{marco(pregunta, `${todas.fichas === 1 ? 'Hay 1 ficha' : `Hay ${fichas(todas.fichas)}`} con pago válido, por ${pesos(todas.monto)}.`, (
				<Box aria-busy={leyendo} sx={{ opacity: leyendo ? 0.6 : 1 }}>
					<Box data-ayuda="fichas-cifras" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(${1 + veListas + Boolean(ya.fichas)}, minmax(0, 1fr))` }, gap: 2 }}>
						{veListas && cifra(listas.fichas, listas.fichas === 1 ? 'ficha lista' : 'fichas listas', listas.monto, 'revisar', `${fichas(listas.fichas)} listas: ir a Revisar`)}
						{cifra(incompletas.fichas, incompletas.fichas === 1 ? 'con pago válido, pero le falta algo' : 'con pago válido, pero les falta algo', incompletas.monto, 'completar', `${fichas(incompletas.fichas)} a las que les falta algo: ir a Completar`)}
						{ya.fichas > 0 && cifra(ya.fichas, ya.fichas === 1 ? 'ficha ya generada' : 'fichas ya generadas', ya.monto, 'entregar', `${fichas(ya.fichas)} ya generadas: ir a Entregar`)}
					</Box>
					{conQue}
					{d.mes_sin_terminar && <Typography sx={{ color: colores.aviso, mt: 0.5 }}>{conMayuscula(soloMes(mes))} todavía no termina: pueden llegar más pagos.</Typography>}
				</Box>
			))}
			<Camino actual={paso} estado={estadoDePasos(d)} onIr={irAPaso} />
			{paso === pasoQueSigue(d) && <Typography data-ayuda="fichas-sigue" sx={{ color: colores.tinta, fontWeight: 500, mb: 2 }}>{queSigue(d)}</Typography>}
			<Box aria-busy={leyendo} sx={{ opacity: leyendo ? 0.7 : 1, pointerEvents: leyendo ? 'none' : 'auto' }}>
				{paso === 'completar' && <PasoCompletar ctx={ctx} d={d} filtros={filtros} url={url} poner={poner} puede={puede} leyendo={leyendo} onRevision={revisarCuenta} onCambio={onCambio} />}
				{paso === 'revisar' && <PasoRevisar ctx={ctx} d={d} url={url} poner={poner} puede={puede} onVer={verFicha} onRevision={revisarCuenta} />}
				{paso === 'generar' && <PasoGenerar ctx={ctx} d={d} procesosServicio={procesosServicio} escrito={deEsteMes} onEscribir={escribir} poner={poner} puede={puede} onEncender={onEncender} onCambio={onCambio} onEntrega={onEntrega} />}
				{paso === 'entregar' && <PasoEntregar ctx={ctx} d={d} poner={poner} puede={puede} onEntrega={onEntrega} onMarcas={alMarcarEntrega} />}
			</Box>
			{dialogo}
			{url.ficha && (
				<VerFicha ctx={ctx} mes={mes} cuenta={url.ficha} lista={porVer.length ? porVer : d.cuentas.filter((f) => !f.falta.length).map((f) => f.cuenta)} hechas={hechas} puede={puede} onIr={(c) => poner({ ficha: c })} onMarcada={alMarcar}
					onCorregir={(c) => { soltar(hechas, c); revisarCuenta({ cuenta: c }, d.cuentas.filter((f) => f.cuenta === c), true) }} onCerrar={() => { soltarTodas(hechas); setPorVer([]); poner({ ficha: null }) }} />
			)}
		</>
	)
}
Mes.propTypes = {
	ctx: PropTypes.object.isRequired, meses: PropTypes.object.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired, mes: PropTypes.string, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired,
	version: PropTypes.number.isRequired, onCambio: PropTypes.func.isRequired, onEncender: PropTypes.func, onEntrega: PropTypes.func.isRequired, onAnterior: PropTypes.func.isRequired,
}

export default Mes

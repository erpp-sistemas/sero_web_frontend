// S18: un mes. Qué fichas hay, con qué porcentaje se cobran, probar (no guarda nada) y generar de verdad (cuando está encendido).
import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Link as Enlace } from 'react-router-dom'
import { Alert, AlertTitle, Box, Button, Checkbox, FormControlLabel, InputAdornment, Link, MenuItem, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import { mesRequest, probarRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import SelectorDias from '../../components/pagos/SelectorDias'
import { Cifra, Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import useAlCambiarPlaza from '../../hooks/useAlCambiarPlaza'
import useContexto from '../../hooks/useContexto'
import useDiasPagos from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { Campo, ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import Completar from './Completar'
import DialogoGenerar from './DialogoGenerar'
import Interruptor from './Interruptor'
import PruebaImpresion from './PruebaImpresion'
import { sinPagosValidos } from './textos'
import { AVISO, cobroDe, cuandoFue, ESTADO_ENTREGA, fecha, fichas, folio4, alInicio, leerPorcentaje, nombreMes, nombresDe, numero, pesos, plural, porciento, textoFalta, tnum, ultimoDia, useAlRegresar, useLectura } from './comun'

const POR_PAGINA = 50
const YA = { actual: 'Entregado con el sistema anterior, solo para comparar', aqui: 'Entregado aquí' }
const FILTROS = [['', 'Todas', () => true], ['listas', 'Listas', (f) => !f.falta.length], ['incompletas', 'Les falta algo', (f) => f.falta.length > 0], ['sin_revisar', 'Fotos sin revisar', (f) => f.revision !== 'revisada']]

// El porcentaje siempre lo pone quien genera: se propone, pero el campo empieza vacío.
const Porcentaje = ({ propuesta, texto, onTexto, lista, sinCompletar, mal }) => {
	const n = leerPorcentaje(texto)
	const cobro = useMemo(() => (n ? cobroDe(lista, n) : null), [lista, n])
	const { propuesto, actual } = propuesta
	return (
		<Tarjeta id="fichas-porcentaje" data-ayuda="fichas-porcentaje" titulo="Porcentaje de honorarios" descripcion="Lo decides tú cada vez. Se guarda con las fichas que generes.">
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
				<Campo id="porcentaje" etiqueta="Porcentaje (ej. 25 o 17.5)" error={texto && !n ? 'Escribe un número mayor que 0 y hasta 100, con dos decimales como máximo.' : mal && !n ? 'Falta el porcentaje.' : ''} sx={{ width: 220 }}>
					<TextField id="porcentaje" size="small" fullWidth value={texto} onChange={(e) => onTexto(e.target.value.slice(0, 7), 'escrito')} error={Boolean((texto || mal) && !n)} autoComplete="off"
						InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} inputProps={{ inputMode: 'decimal' }} />
				</Campo>
				<Box sx={{ pt: { sm: '26px' }, flex: '1 1 260px', minWidth: 0 }}>
					{propuesto !== null && propuesto !== n && <Button variant="outlined" onClick={() => onTexto(String(propuesto), propuesta.origen)}>Usar {porciento(propuesto)}</Button>}
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: propuesto !== null && propuesto !== n ? 0.75 : 0 }}>{propuesto === null ? propuesta.texto : `Propuesta: ${porciento(propuesto)}. ${propuesta.texto}`}</Typography>
				</Box>
			</Box>
			{n && (
				<Box role="status" sx={{ mt: 2 }}>
					{lista.length === 0 && <Typography sx={{ color: colores.texto2 }}>En la prueba verás cuánto suman los honorarios y el IVA con {porciento(n)}.</Typography>}
					{lista.length > 0 && <Typography sx={{ color: colores.tinta, ...tnum }}>Con {porciento(n)}, las {fichas(lista.length)}{sinCompletar ? '' : ' listas'} suman <strong>{pesos(cobro.honorarios)}</strong> de honorarios más <strong>{pesos(cobro.iva)}</strong> de IVA: <strong>{pesos(cobro.total)}</strong>.</Typography>}
					{actual !== null && actual !== n && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso, mt: 0.5 }}>El sistema anterior usa {porciento(actual)}. Revisa que {porciento(n)} sea el que toca.</Typography>}
				</Box>
			)}
		</Tarjeta>
	)
}
Porcentaje.propTypes = { propuesta: PropTypes.object.isRequired, texto: PropTypes.string.isRequired, onTexto: PropTypes.func.isRequired, lista: PropTypes.array.isRequired, sinCompletar: PropTypes.bool, mal: PropTypes.bool }

const Cuentas = ({ cuentas, url, poner, onCompletar }) => {
	const [, , cumple] = FILTROS.find(([k]) => k === (url.ver ?? '')) ?? FILTROS[0]
	const lista = cuentas.filter(cumple)
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	return (
		<Tarjeta id="fichas-cuentas" titulo="Las fichas de este mes" descripcion="Una por cuenta, con todos sus pagos válidos del mes." sx={{ mt: 2 }}>
			<Box role="group" aria-label="Qué fichas ver" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
				{FILTROS.map(([k, t, si]) => <Pill key={k} texto={t} conteo={numero(cuentas.filter(si).length)} activo={(url.ver ?? '') === k} onClick={() => poner({ ver: k, pagina: null })} />)}
			</Box>
			{!lista.length ? <EstadoPantalla dentro icono={DescriptionOutlinedIcon} titulo="No hay fichas aquí" descripcion="Prueba con otro botón." /> : (
				<>
					<TableContainer sx={tablaEnTarjeta}>
						<Table size="small" aria-label="Fichas del mes" sx={{ ...compacta, minWidth: 760 }}>
							<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>Gestor</TableCell><TableCell>Visita</TableCell><TableCell sx={celda}>Pagos</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
							<TableBody>
								{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => (
									<TableRow key={f.cuenta} hover sx={filaSolida}>
										<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Link component={Enlace} to={`/cuenta/${encodeURIComponent(f.cuenta)}`}>{f.cuenta}</Link></TableCell>
										<TableCell>{f.gestor}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap', ...tnum }}>{fecha(f.fecha_gestion)}</TableCell>
										<TableCell sx={celda}>{numero(f.pagos)}</TableCell>
										<TableCell sx={celda}>{pesos(f.total)}</TableCell>
										<TableCell>
											<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5 }}>
												<ChipEstado tipo={f.falta.length ? 'advertencia' : 'exito'}>{textoFalta(f.falta)}</ChipEstado>
												{onCompletar && (f.falta.length > 0 || f.avisos.includes('sin_posicion')) && <Accion onClick={() => onCompletar(f, lista)} sx={{ minHeight: 24 }} aria-label={`Completar la cuenta ${f.cuenta}`}>Completar</Accion>}
											</Box>
											{f.avisos.map((a) => <Typography key={a} sx={{ fontSize: letra.nota, color: colores.texto2 }}>{AVISO[a]}</Typography>)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
					<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(p) => poner({ pagina: p > 1 ? p : null })} />
				</>
			)}
		</Tarjeta>
	)
}
Cuentas.propTypes = { cuentas: PropTypes.array.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, onCompletar: PropTypes.func }

// En qué va el mes: lo primero que se lee. Un mes puede tener más de una entrega (la segunda, con las que faltaban).
const EnQueVa = ({ mes, d, onEntrega }) => {
	const vivas = d.entregas.filter((e) => e.estado !== 'cancelada')
	if (d.anteriores.length) {
		return <Alert severity="info" sx={{ mb: 2 }}><strong>Entregado con el sistema anterior: solo para comparar.</strong> Las fichas de {nombreMes(mes)} ya se entregaron desde Fichas técnicas › Registro. Aquí puedes hacer una prueba y ver si saldrían iguales, pero no generarlas otra vez.</Alert>
	}
	if (!vivas.length) return null
	return vivas.map((e) => (
		<Alert key={e.id_entrega} severity={ESTADO_ENTREGA[e.estado][0] === 'exito' ? 'success' : ESTADO_ENTREGA[e.estado][0] === 'info' ? 'info' : 'warning'} sx={{ mb: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' }, '& .MuiAlert-message': { flex: '1 1 220px' } }} action={<Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }} onClick={() => onEntrega(e.id_entrega)}>Abrir la entrega</Button>}>
			{e.estado === 'cerrada' ? <><strong>Entrega oficial de {nombreMes(mes)}.</strong> Cerrada el {cuandoFue(e.cerrada_en)} por {e.cerrada_por}: {fichas(e.fichas)}, folios {folio4(e.folio_desde)} a {folio4(e.folio_hasta)}.</>
				: e.estado === 'reabierta' ? <><strong>La entrega de {nombreMes(mes)} está reabierta para corregirla.</strong> Al terminar hay que volver a cerrarla.</>
					: <><strong>La entrega de {nombreMes(mes)} todavía se está preparando.</strong> {e.fallas > 0 ? `${plural(e.fallas, 'ficha no salió', 'fichas no salieron')}: ábrela para completarlas.` : 'Se cierra sola cuando todas sus fichas estén hechas.'}</>}
		</Alert>
	))
}
EnQueVa.propTypes = { mes: PropTypes.string.isRequired, d: PropTypes.object.isRequired, onEntrega: PropTypes.func.isRequired }

const Mes = ({ ctx, meses, servicio, procesosServicio, mes: pedido, procesosUrl, url, poner, puede, esSuperadmin, version, onCambio, onPrueba, onEntrega }) => {
	const base = `${ctx.idPlaza}|${ctx.idServicio}`
	const preferencia = useDiasPagos(ctx)
	const { dias } = preferencia
	const todos = useMemo(() => procesosServicio.map((p) => p.id_proceso), [procesosServicio])
	const procesos = useMemo(() => { const p = (procesosUrl ?? '').split(',').map(Number).filter((x) => todos.includes(x)); return p.length ? p : todos }, [procesosUrl, todos])
	const mes = meses.data ? (meses.data.meses.some((m) => m.mes === pedido) ? pedido : meses.data.meses[0]?.mes ?? null) : null
	const filtros = { mes, dias, procesos }
	const clave = mes && dias && procesos.length ? `${base}|${mes}|${dias}|${procesos.join()}` : null
	const datos = useLectura(clave && `${clave}|${version}`, () => mesRequest(ctx, filtros), { base, falla: 'No se pudieron leer las fichas de ese mes.' })
	const d = datos.error ? null : datos.data // con un error no se dejan a la vista las cifras de otro mes
	const [pct, setPct] = useState({ clave: null, texto: '', origen: 'escrito' })
	const [intento, setIntento] = useState(false)
	const [conPdf, setConPdf] = useState(false)
	const [probando, setProbando] = useState(false)
	const [error, setError] = useState('')
	const [confirmar, setConfirmar] = useState(false)
	const [interruptor, setInterruptor] = useState(false)
	const listas = useMemo(() => (d ? d.cuentas.filter((f) => !f.falta.length) : []), [d])
	const [recorrido, setRecorrido] = useState([]) // la lista con la que se entró a completar: no cambia mientras se recorre
	const alCambiar = useAlRegresar(url.completar, onCambio)
	const puedeCompletar = puede('pagos_validos_beta', 'read')
	const { plaza } = useContexto()
	useAlCambiarPlaza(pct.clave === mes && Boolean(pct.texto), `Escribiste un porcentaje para las fichas de ${servicio} en ${plaza?.nombre_plaza} y todavía no lo usas. Si cambias, se borra.`, 'Cambiar y borrarlo')

	if (meses.error) return <Alert severity="error" action={<Button color="inherit" size="small" onClick={meses.recargar}>Reintentar</Button>}>{meses.error.mensaje}</Alert>
	if (!meses.data) return <EsqueletoTabla columnas={5} />
	if (!meses.data.meses.length) return <EstadoPantalla icono={DescriptionOutlinedIcon} titulo="Todavía no hay pagos cargados" descripcion="Las fichas salen de los pagos que manda el municipio." />

	// El porcentaje es de este mes: al cambiar de mes se vuelve a pedir.
	const texto = pct.clave === mes ? pct.texto : ''
	const porcentaje = leerPorcentaje(texto)
	const conPorcentaje = (hacer) => { if (!porcentaje) { setIntento(true); document.getElementById('porcentaje')?.focus() } else hacer() }
	const probar = async () => {
		setProbando(true)
		setError('')
		try {
			onPrueba((await probarRequest(ctx, filtros, { porcentaje, con_pdf: conPdf })).data.id)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo hacer la prueba.'))
			setProbando(false)
		}
	}
	const alternar = (id) => { const p = procesos.includes(id) ? procesos.filter((x) => x !== id) : [...procesos, id]; if (p.length) poner({ procesos: p.length === todos.length ? null : p.sort((a, b) => a - b).join(','), pagina: null }) }
	const total = d ? d.conteos.listas.fichas + d.conteos.incompletas.fichas : 0
	const encender = d && esSuperadmin && puede('fichas_beta', 'approve') && (
		<Box sx={{ mt: 1 }}>
			<Accion onClick={() => setInterruptor(true)}>{d.real.encendida ? 'Apagar la generación real' : 'Encender la generación real'} ›</Accion>
			{d.real.encendida && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Encendida desde {nombreMes(d.real.desde_mes)} por {d.real.quien}, el {cuandoFue(d.real.cuando)}.</Typography>}
		</Box>
	)
	// Está siempre que haya un mes elegido, aunque todavía no haya nada que generar: sirve para revisar la impresora antes.
	const hojaDePrueba = puede('fichas_beta', 'export') && <PruebaImpresion ctx={ctx} mes={mes} />
	const completar = (f, lista) => { setRecorrido(lista); poner({ completar: f.cuenta }, { nuevo: true }) }
	if (url.completar && puedeCompletar) {
		if (!clave || (!d && !datos.error)) return <EsqueletoTabla columnas={4} />
		const lista = recorrido.length ? recorrido : d?.cuentas ?? []
		return <Completar filtros={{ ...ctx, procesos, dias, desde: `${mes}-01`, hasta: ultimoDia(mes) }} cuenta={url.completar} visita={lista.find((x) => x.cuenta === url.completar)?.fecha_gestion} lista={lista} onIr={(f) => poner({ completar: f.cuenta })} onVolver={() => poner({ completar: null })} onCambio={alCambiar} />
	}
	const enlacePagos = (foco, mas = '') => `/pagos-validos-beta?plaza=${ctx.idPlaza}&servicio=${ctx.idServicio}&desde=${mes}-01&hasta=${ultimoDia(mes)}&dias=${dias}&procesos=${procesos.join(',')}&foco=${foco}${mas}`
	return (
		<>
			<Tarjeta aria-label="Qué mes" data-ayuda="fichas-mes" sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'flex-start' }}>
					<Campo id="mes" etiqueta="Mes de los pagos" sx={{ width: { xs: '100%', sm: 380 } }}>
						<TextField id="mes" select size="small" fullWidth value={mes} onChange={(e) => poner({ mes: e.target.value, ver: null, pagina: null })} SelectProps={{ renderValue: nombreMes, SelectDisplayProps: { 'aria-label': `Mes de los pagos: ${nombreMes(mes)}` } }}>
							{meses.data.meses.map((m) => <MenuItem key={m.mes} value={m.mes}><Box sx={{ minWidth: 0 }}>{nombreMes(m.mes)}{m.entregado_en && <Box component="span" sx={{ display: 'block', fontSize: letra.nota, color: colores.texto2, whiteSpace: 'normal' }}>{YA[m.entregado_en]}</Box>}</Box></MenuItem>)}
						</TextField>
					</Campo>
					<SelectorDias key={preferencia.clave} preferencia={preferencia} valor={dias} onCambio={preferencia.elegir} conBoton />
				</Box>
				<Box role="group" aria-labelledby="fichas-procesos">
					<Typography id="fichas-procesos" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Procesos de {servicio}</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
						{procesosServicio.map((p) => <FormControlLabel key={p.id_proceso} label={p.nombre_proceso} control={<Checkbox size="small" checked={procesos.includes(p.id_proceso)} disabled={procesos.length === 1 && procesos.includes(p.id_proceso)} onChange={() => alternar(p.id_proceso)} />} />)}
					</Box>
					<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Solo cuentan los pagos que llegaron después de una visita de estos procesos. Es el mismo cálculo de Pagos válidos (beta).</Typography>
				</Box>
			</Tarjeta>
			{d && datos.actual && <EnQueVa mes={mes} d={d} onEntrega={onEntrega} />}
			{datos.error && (datos.error.status === 409
				? <EstadoPantalla icono={DescriptionOutlinedIcon} titulo={datos.error.codigo === 'sin_impreso' ? 'Aquí todavía no se pueden hacer fichas' : 'No se pudieron leer las fichas'} descripcion={datos.error.mensaje} />
				: <Alert severity="error" action={<Button color="inherit" size="small" onClick={datos.recargar}>Reintentar</Button>}><AlertTitle>No se pudieron leer las fichas</AlertTitle>{datos.error.mensaje}</Alert>)}
			{!d && !datos.error && <><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={104} />)}</Box><EsqueletoTabla columnas={6} /></>}
			{d && (
				<Box aria-busy={!datos.actual} sx={{ opacity: datos.actual ? 1 : 0.6, pointerEvents: datos.actual ? 'auto' : 'none' }}>
					<Box data-ayuda="fichas-cifras" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 2 }}>
						<Cifra valor={numero(d.conteos.listas.fichas)} etiqueta={d.conteos.listas.fichas === 1 ? 'ficha lista: su visita tiene todo' : 'fichas listas: su visita tiene todo'} detalle={`${plural(d.conteos.listas.pagos, 'pago', 'pagos')} por ${pesos(d.conteos.listas.monto)}`} />
						<Cifra valor={numero(d.conteos.incompletas.fichas)} etiqueta={d.conteos.incompletas.fichas === 1 ? 'con pago válido, pero le falta algo' : 'con pago válido, pero les falta algo'} detalle={!d.conteos.incompletas.fichas ? 'No falta nada' : puedeCompletar ? <Accion onClick={() => { const l = d.cuentas.filter((f) => f.falta.length); completar(l[0], l) }}>Completarlas aquí ›</Accion> : 'Pide a un administrador el permiso para ver Pagos válidos (beta)'} extra={d.conteos.incompletas.fichas ? `Son ${pesos(d.conteos.incompletas.monto)}` : null} />
						<Cifra valor={numero(d.conteos.ya_entregadas.fichas)} etiqueta={d.conteos.ya_entregadas.fichas === 1 ? 'ya se entregó' : 'ya se entregaron'} detalle={d.conteos.ya_entregadas.fichas ? `Por ${pesos(d.conteos.ya_entregadas.monto)}. No se vuelven a cobrar.` : 'Ninguna de este mes'} />
					</Box>
					<Box sx={{ display: 'grid', gap: 1, mb: 2, '&:empty': { display: 'none' } }}>
						{d.mes_sin_terminar && <Alert severity="warning">{alInicio(nombreMes(mes))} todavía no termina: pueden llegar más pagos.</Alert>}
						{total > 0 && d.conteos.incompletas.fichas > 0 && <Alert severity="warning">{d.conteos.incompletas.fichas === 1 ? 'Queda 1 ficha con pago válido a la que le falta algo. Si generas ahora, saldría sin eso o se quedaría fuera.' : `Quedan ${fichas(d.conteos.incompletas.fichas)} con pago válido a las que les falta algo. Si generas ahora, saldrían sin eso o se quedarían fuera.`}</Alert>}
						{d.conteos.sin_revisar > 0 && !d.anteriores.length && <Alert severity="info" action={<Button component={Enlace} to={enlacePagos('listos', '&rev=sin')} color="inherit" size="small">Revisarlas</Button>}>{d.conteos.sin_revisar === d.conteos.listas.fichas ? `Nadie ha revisado las fotos de las ${fichas(d.conteos.sin_revisar)} listas.` : `Faltan por revisar las fotos de ${numero(d.conteos.sin_revisar)} de las ${fichas(d.conteos.listas.fichas)} listas.`}</Alert>}
					</Box>
					{!total && !d.anteriores.length ? <><EstadoPantalla icono={DescriptionOutlinedIcon} accion={encender}
						titulo={d.conteos.ya_entregadas.fichas ? `No quedan fichas por hacer en ${nombreMes(mes)}` : d.pagos_cargados.total ? `No hay pagos válidos en ${nombreMes(mes)}` : 'Todavía no hay pagos cargados'}
						descripcion={d.conteos.ya_entregadas.fichas ? 'Todas las de este mes ya se entregaron. Están en “Entregas”.' : d.pagos_cargados.total ? sinPagosValidos(d.pagos_cargados.total, dias) : 'Las fichas salen de los pagos que manda el municipio.'} />{hojaDePrueba}</> : (
						<>
							<Porcentaje propuesta={d.porcentaje} texto={texto} mal={intento} lista={listas.length ? listas : d.cuentas} sinCompletar={!listas.length} onTexto={(t, origen) => setPct({ clave: mes, texto: t, origen })} />
							<Tarjeta id="fichas-hacer" data-ayuda="fichas-hacer" titulo="Probar o generar" sx={{ mt: 2 }}>
								<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
									<Box>
										<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>Probar</Typography>
										<Typography sx={{ color: colores.texto2, mt: 0.5 }}>{d.anteriores.length ? `Hace las fichas de ${nombreMes(mes)} con los datos de hoy y las compara, una por una, con las que ya se entregaron.` : `Hace las fichas de ${nombreMes(mes)} sin guardarlas, para que veas cómo saldrían.`} No guarda nada y no gasta folios.</Typography>
										<FormControlLabel sx={{ mt: 1 }} label="Hacer también los PDF, con la marca “PRUEBA”" control={<Checkbox size="small" checked={conPdf} onChange={(e) => setConPdf(e.target.checked)} />} />
										{conPdf && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Tarda unos minutos. Puedes salir de la pantalla: sigue en “Pruebas”.</Typography>}
										<Box sx={{ mt: 1.5 }}><Button variant={d.real.puede ? 'outlined' : 'contained'} disabled={probando} onClick={() => conPorcentaje(probar)}>{probando ? 'Haciendo la prueba…' : d.anteriores.length ? 'Probar y comparar' : 'Hacer la prueba'}</Button></Box>
									</Box>
									<Box data-ayuda="fichas-generar">
										<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>Generar de verdad</Typography>
										{d.real.puede ? (
											<>
												<Typography sx={{ color: colores.texto2, mt: 0.5 }}>Hace las fichas con folio y la entrega queda cerrada: después solo se corrige si otra persona aprueba reabrirla. El siguiente folio es {folio4(d.folio_siguiente)}. Antes de guardar ves el resumen.</Typography>
												{puede('fichas_beta', 'create') ? <Box sx={{ mt: 1.5 }}><Button variant="contained" disabled={!total} onClick={() => conPorcentaje(() => setConfirmar(true))}>Generar fichas…</Button></Box> : <Typography sx={{ mt: 1, color: colores.texto3 }}>Te falta el permiso para generar fichas. Pídelo a un administrador.</Typography>}
											</>
										) : <Typography sx={{ color: colores.texto2, mt: 0.5 }}>{d.real.motivo.texto}</Typography>}
										{encender}
									</Box>
								</Box>
								{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
							</Tarjeta>
							{hojaDePrueba}
							{total > 0 && <Cuentas cuentas={d.cuentas} url={url} poner={poner} onCompletar={puedeCompletar ? completar : undefined} />}
						</>
					)}
				</Box>
			)}
			{confirmar && d && <DialogoGenerar ctx={ctx} filtros={filtros} datos={d} porcentaje={porcentaje} origen={pct.origen} procesos={nombresDe(procesos, procesosServicio)} onCerrar={(cambio) => { setConfirmar(false); if (cambio) onCambio() }} onLista={(id) => { setConfirmar(false); onCambio(); onEntrega(id) }} />}
			{interruptor && d && <Interruptor ctx={ctx} real={d.real} meses={meses.data.meses} mes={mes} siguiente={d.folio_siguiente} onCerrar={(cambio) => { setInterruptor(false); if (cambio) onCambio() }} />}
		</>
	)
}
Mes.propTypes = {
	meses: PropTypes.object.isRequired,
	ctx: PropTypes.object.isRequired, servicio: PropTypes.string.isRequired, procesosServicio: PropTypes.array.isRequired, mes: PropTypes.string, procesosUrl: PropTypes.string, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired,
	esSuperadmin: PropTypes.bool, version: PropTypes.number.isRequired, onCambio: PropTypes.func.isRequired, onPrueba: PropTypes.func.isRequired, onEntrega: PropTypes.func.isRequired,
}

export default Mes

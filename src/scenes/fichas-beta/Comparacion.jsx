// S18: el resultado de una prueba. Ficha por ficha contra lo entregado: qué cambia y por qué.
import { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined'
import { avancePruebaRequest, detenerPruebaRequest, excelPruebaRequest, pdfPruebaRequest, pruebaRequest, reintentarPruebaRequest, zipPruebaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { DATO, conQue, enMexico, fichas, folio4, nombreMes, numero, pesos, plural, porciento, textoCalidad, textoFalta, textoFormato, tnum, ultimoDia, useAvance, useDescarga, useLectura, valorDe } from './comun'
import Completar from './Completar'
import Fallas from './Fallas'
import { BotonesZip, VisorPdf } from './piezas'

const POR_PAGINA = 50
const ESTADO = {
	igual: ['exito', 'Igual', 'Sale igual que la que se entregó.'],
	distinta: ['advertencia', 'Cambia algo', 'Está en las dos, pero cambia algún dato.'],
	solo_entregada: ['error', 'Ya no sale', 'Se entregó y con estos datos no saldría.'],
	solo_nueva: ['info', 'De más', 'No se entregó y con estos datos saldría.'],
}
const folioCorto = (f) => (f ? f.split('/').at(-1) : null)
const queCambia = (r) => (r.estado === 'igual' ? 'Nada' : r.estado === 'solo_nueva' ? 'No venía en la entrega' : [...new Set(r.diferencias.map((d) => (r.estado === 'solo_entregada' ? d.porque.split(':')[0] : DATO[d.campo])))].map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', '))

const Resumen = ({ d }) => {
	const { entregado: e, nuevo: n } = d.resumen
	const filas = [['Fichas', numero(e.fichas), numero(n.fichas)], ['Pagos', numero(e.pagos), numero(n.pagos)], ['Monto pagado', pesos(e.monto), pesos(n.monto)], ['Honorarios', pesos(e.honorarios), pesos(n.honorarios)], ['IVA', pesos(e.iva), pesos(n.iva)], ['Porcentaje', e.porcentaje === null ? 'No se sabe' : porciento(e.porcentaje), porciento(n.porcentaje)]]
	const hay = d.resumen.hay_entrega
	return (
		<TableContainer sx={{ ...tablaEnTarjeta, mb: 2 }}>
			<Table size="small" aria-label="Totales" sx={{ ...compacta, minWidth: 420 }}>
				<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell>Total</TableCell>{hay && <TableCell sx={celda}>Se entregó</TableCell>}<TableCell sx={celda}>{hay ? 'Saldría ahora' : 'Saldría'}</TableCell></TableRow></TableHead>
				<TableBody>{filas.map(([a, b, c]) => <TableRow key={a}><TableCell>{a}</TableCell>{hay && <TableCell sx={celda}>{b}</TableCell>}<TableCell sx={{ ...celda, fontWeight: hay && b !== c ? 500 : 400, color: hay && b !== c ? colores.aviso : undefined }}>{c}</TableCell></TableRow>)}</TableBody>
			</Table>
		</TableContainer>
	)
}
Resumen.propTypes = { d: PropTypes.object.isRequired }

// Los folios que llevarían las fichas: la prueba no los aparta, solo revisa que salgan como los anteriores y que no se repitan.
const Folios = ({ f, fichas: n }) => {
	if (!f || !n) return null
	const mal = [
		f.nuevo.mal_formato > 0 && plural(f.nuevo.mal_formato, 'renglón saldría con otro formato', 'renglones saldrían con otro formato'),
		f.nuevo.cuentas_con_varios > 0 && plural(f.nuevo.cuentas_con_varios, 'cuenta tendría más de un folio', 'cuentas tendrían más de un folio'),
		f.repetidos > 0 && plural(f.repetidos, 'folio ya se usó', 'folios ya se usaron'),
	].filter(Boolean)
	if (mal.length) return <Alert severity="error" sx={{ mb: 2 }}>Hay un problema con los folios: {mal.join('; ')}. No generes las fichas y avisa a sistemas.</Alert>
	const comoAntes = f.entregado && !f.entregado.mal_formato && !f.entregado.cuentas_con_varios
	return (
		<Box sx={{ mb: 2 }}>
			<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Folios</Typography>
			<Typography sx={{ color: colores.texto2, ...tnum }}>{n === 1 ? `Saldría el ${folio4(f.desde)}, que nadie ha usado.` : `Saldrían del ${folio4(f.desde)} al ${folio4(f.hasta)}, que nadie ha usado.`} {comoAntes ? 'Llevan el mismo formato que los del sistema anterior y, como en lo entregado, un solo folio por cuenta en todos sus pagos.' : 'Llevan el mismo formato que los del sistema anterior y un solo folio por cuenta en todos sus pagos.'}</Typography>
		</Box>
	)
}
Folios.propTypes = { f: PropTypes.object, fichas: PropTypes.number.isRequired }

const Detalle = ({ r, conPdf, onPdf, onCompletar, onCerrar }) => (
	<PanelLateral titulo={`Cuenta ${r.cuenta}`} subtitulo={r.folio ? `Se entregó con el folio ${folioCorto(r.folio)}` : 'No venía en la entrega'} onCerrar={onCerrar}>
		<Box sx={{ mb: 2 }}><ChipEstado tipo={ESTADO[r.estado][0]}>{ESTADO[r.estado][1]}</ChipEstado><Typography sx={{ color: colores.texto2, mt: 1 }}>{ESTADO[r.estado][2]}</Typography></Box>
		{r.estado !== 'solo_nueva' && r.diferencias.map((d, i) => (
			<Box key={i} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1.5 }}>
				<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta }}>{DATO[d.campo]}</Typography>
				<Box sx={{ display: 'grid', gridTemplateColumns: '110px minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.25, mt: 0.5, overflowWrap: 'anywhere', ...tnum }}>
					<Box component="span" sx={{ color: colores.texto3 }}>Se entregó</Box><span>{valorDe(d.campo, d.entregada)}</span>
					<Box component="span" sx={{ color: colores.texto3 }}>Saldría</Box><span>{valorDe(d.campo, d.nueva)}</span>
				</Box>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.75 }}>{d.porque}.</Typography>
			</Box>
		))}
		{r.falta?.length > 0 && <Alert severity="warning" sx={{ mb: 2 }} action={onCompletar ? <Button color="inherit" size="small" onClick={onCompletar}>Completar</Button> : null}>{textoFalta(r.falta)}.</Alert>}
		{conPdf && r.estado !== 'solo_entregada' && <Button variant="outlined" onClick={onPdf}>Ver la ficha de prueba</Button>}
	</PanelLateral>
)
Detalle.propTypes = { r: PropTypes.object.isRequired, conPdf: PropTypes.bool, onPdf: PropTypes.func.isRequired, onCompletar: PropTypes.func, onCerrar: PropTypes.func.isRequired }

const Comparacion = ({ ctx, id, url, poner, puede }) => {
	const { data, error, recargar } = useLectura(id, () => pruebaRequest(id), { base: id, falla: 'No se pudo cargar la prueba.' })
	const [avance, setAvance] = useState(null)
	const [texto, setTexto] = useState('')
	const [pdf, setPdf] = useState(null)
	const [deteniendo, setDeteniendo] = useState('')
	const excel = useDescarga()
	const [reintento, setReintento] = useState({})
	const [completada, setCompletada] = useState(false)
	const d = data && { ...data, ...(avance ?? {}) }
	const generando = d?.estado === 'generando'
	useAvance(generando, () => avancePruebaRequest(id), setAvance, (d?.pdf?.total ?? 0) - (avance?.pdf?.listos ?? 0) > 500 ? 10000 : 2000)
	useEffect(() => { setAvance(null) }, [id])
	if (error) return error.status === 404 ? <EstadoPantalla icono={FactCheckOutlinedIcon} titulo="Esa prueba ya no existe" descripcion={error.mensaje} accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver tus pruebas</Button>} /> : <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={5} />

	const r = d.resumen
	const p = d.parametros
	if (d.modo !== 'comparar') return <EstadoPantalla icono={FactCheckOutlinedIcon} titulo="Esa prueba no compara nada" descripcion="Es de las fichas de un mes que se está preparando. Está en el paso Revisar de ese mes." accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver tus pruebas</Button>} />
	if (p.place_id !== ctx.idPlaza || p.service_id !== ctx.idServicio) return <EstadoPantalla icono={FactCheckOutlinedIcon} titulo="Esa prueba es de otra plaza o servicio" descripcion="Elige su plaza y su servicio en el menú y ábrela desde Pruebas." accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver tus pruebas</Button>} />
	const puedeCompletar = puede('pagos_validos_beta', 'read')
	const fallas = d.pdf?.fallas ?? []
	if (url.completar && puedeCompletar) {
		const deFallas = fallas.find((f) => f.cuenta === url.completar)
		const lista = deFallas ? fallas : d.renglones.filter((x) => x.falta?.length)
		return <Completar filtros={{ idPlaza: p.place_id, idServicio: p.service_id, procesos: p.procesos, dias: p.dias, desde: `${p.mes}-01`, hasta: ultimoDia(p.mes) }} cuenta={url.completar} visita={lista.find((x) => x.cuenta === url.completar)?.fecha_gestion} lista={lista}
			nota={deFallas ? `${deFallas.que} ${deFallas.hacer} Al volver, toca “Volver a intentar”.` : undefined} onIr={(f) => poner({ completar: f.cuenta })} onVolver={() => poner({ completar: null })} onCambio={() => setCompletada(true)} />
	}
	const completar = (f) => poner({ completar: f.cuenta, cuenta: null }, { nuevo: true })
	const reintentar = async () => {
		setReintento({ pidiendo: true })
		try { await reintentarPruebaRequest(id); setReintento({}); setAvance({ estado: 'generando', pdf: { ...d.pdf, fallas: [] } }) } catch (e) { setReintento({ error: mensajeDeError(e, 'No se pudo volver a intentar.') }) }
	}
	const hay = r.hay_entrega
	const cuantas = { distinta: r.distintas, solo_entregada: r.solo_entregada, solo_nueva: r.solo_nueva, igual: r.iguales }
	const conDiferencias = r.distintas + r.solo_entregada + r.solo_nueva
	const ver = ESTADO[url.ver] ? url.ver : url.ver === 'todas' ? 'todas' : hay && conDiferencias ? 'diferencias' : 'todas'
	const tipos = hay ? [r.distintas, r.solo_entregada, r.solo_nueva].filter(Boolean).length : 0
	const q = texto.trim().toUpperCase()
	const lista = d.renglones.filter((x) => (ver === 'todas' || (ver === 'diferencias' ? x.estado !== 'igual' : x.estado === ver)) && (!url.causa || x.diferencias.some((y) => y.causa === url.causa)) && (!q || x.cuenta.toUpperCase().includes(q)))
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	const abierta = url.cuenta ? d.renglones.find((x) => x.cuenta === url.cuenta) : null
	const nombrePdf = (cuenta) => `PRUEBA ${cuenta}.pdf`
	const detener = async () => {
		setDeteniendo('si')
		try { await detenerPruebaRequest(id); setAvance({ ...(avance ?? {}), estado: 'detenida', pdf: d.pdf }) } catch (e) { setDeteniendo(mensajeDeError(e, 'No se pudo detener.')) }
	}
	const titulo = !hay ? `${fichas(r.nuevo.fichas)} de ${nombreMes(p.mes)}` : conDiferencias ? `${numero(r.iguales)} de ${fichas(r.entregado.fichas)} salen iguales` : `Las ${fichas(r.iguales)} salen iguales`
	return (
		<>
			<Accion onClick={() => poner({ abierta: null, cuenta: null, ver: null, pagina: null, causa: null }, { nuevo: true })} sx={{ mb: 1 }}>‹ Tus pruebas</Accion>
			<Tarjeta id="comparacion-resumen" data-ayuda="fichas-resultado" titulo={titulo}
				descripcion={`Prueba de ${nombreMes(p.mes)}, hecha el ${enMexico(d.creada_en)}. ${conQue(p.dias, p.porcentaje, p.procesos_nombres)}. No se guardó nada. ${textoCalidad(p.calidad)}${textoFormato(p.formato?.version)}`}
				acciones={puede('fichas_beta', 'export') && <Button variant="outlined" disabled={excel.bajando} onClick={() => excel.bajar(() => excelPruebaRequest(id), `Comparación de fichas ${p.mes}.xlsx`)}>{excel.bajando ? 'Descargando…' : 'Descargar Excel'}</Button>}>
				{excel.error && <Alert severity="error" sx={{ mb: 2 }}>{excel.error}</Alert>}
				{!hay && <Alert severity="info" sx={{ mb: 2 }}>El sistema anterior no tiene fichas generadas de {nombreMes(p.mes)}, así que no hay con qué comparar.</Alert>}
				<Resumen d={d} />
				<Folios f={r.folios} fichas={r.nuevo.fichas} />
				{hay && r.causas.length > 0 && (
					<Box>
						<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Por qué cambian</Typography>
						<Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
							{r.causas.map((c) => <li key={c.clave}><Accion aria-pressed={url.causa === c.clave} onClick={() => poner({ causa: url.causa === c.clave ? null : c.clave, ver: null, pagina: null })}>{c.texto} ({fichas(c.fichas)}){url.causa === c.clave ? '. Ver todas' : ' ›'}</Accion></li>)}
						</Box>
						{r.solo_entregada > 0 && r.dias_para_todas > p.dias && <Typography sx={{ color: colores.texto2, mt: 1 }}>Las que ya no salen por la distancia entre la visita y el pago saldrían todas con {enDias(r.dias_para_todas)}.</Typography>}
					</Box>
				)}
			</Tarjeta>

			{completada && <Alert severity="info" sx={{ mt: 2 }}>Cambiaste datos de alguna cuenta. Esta prueba se queda como estaba: para ver el resultado nuevo, haz otra.</Alert>}
			{d.pdf && (
				<Tarjeta id="comparacion-pdf" titulo="Fichas de prueba en PDF" descripcion="Con la marca “PRUEBA” y sin folio. No son para entregar." sx={{ mt: 2 }}>
					{generando && (
						<Box sx={{ mb: 2 }}>
							<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>{numero(d.pdf.listos)} de {fichas(d.pdf.total)}</Typography>
							<LinearProgress variant="determinate" value={d.pdf.total ? (d.pdf.listos / d.pdf.total) * 100 : 0} aria-label="Avance de los PDF" />
						</Box>
					)}
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
						{!generando && d.pdf.listos > 0 && puede('fichas_beta', 'export') && <BotonesZip partes={d.partes ?? []} pedir={(n) => zipPruebaRequest(id, n)} nombre={`PRUEBA fichas ${p.mes}`} />}
						{generando && <Button variant="outlined" disabled={deteniendo === 'si'} onClick={detener}>Detener</Button>}
					</Box>
					{deteniendo.length > 2 && <Alert severity="error" sx={{ mt: 1 }}>{deteniendo}</Alert>}
					{d.estado === 'detenida' && <Typography sx={{ color: colores.texto2, mt: 1 }}>Se detuvo con {numero(d.pdf.listos)} de {fichas(d.pdf.total)}.</Typography>}
					{!generando && d.pdf.sin_mapa > 0 && <Alert severity="info" sx={{ mt: 2 }}>{plural(d.pdf.sin_mapa, 'ficha salió sin mapa', 'fichas salieron sin mapa')}: el servicio de mapas no respondió. En una entrega de verdad se intenta hasta tenerlo.</Alert>}
					{reintento.error && <Alert severity="error" sx={{ mt: 2 }}>{reintento.error}</Alert>}
					{!generando && fallas.length > 0 && <Box sx={{ mt: 2 }}><Fallas fallas={fallas} puedeCompletar={puedeCompletar} puedeReintentar ocupado={reintento.pidiendo} onCompletar={completar} onReintentar={reintentar} /></Box>}
				</Tarjeta>
			)}

			<Tarjeta id="comparacion-lista" titulo="Ficha por ficha" descripcion={hay ? 'Toca una cuenta para ver qué cambia y por qué.' : 'Las fichas que saldrían.'} sx={{ mt: 2 }}>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5, alignItems: 'center' }}>
					{tipos > 1 && <Pill texto="Todas las diferencias" conteo={numero(conDiferencias)} activo={ver === 'diferencias'} onClick={() => poner({ ver: null, causa: null, pagina: null })} />}
					{hay && Object.entries(cuantas).filter(([, n]) => n > 0).map(([k, n]) => <Pill key={k} texto={ESTADO[k][1]} conteo={numero(n)} activo={ver === k || (ver === 'diferencias' && tipos === 1 && k !== 'igual')} onClick={() => poner({ ver: k, causa: null, pagina: null })} />)}
					<TextField size="small" value={texto} onChange={(e) => { setTexto(e.target.value); if (url.pagina > 1) poner({ pagina: null }) }} placeholder="Buscar cuenta" inputProps={{ 'aria-label': 'Buscar cuenta' }} sx={{ width: 200, ml: { sm: 'auto' } }} />
				</Box>
				{!lista.length ? <EstadoPantalla dentro icono={FactCheckOutlinedIcon} titulo="No hay fichas aquí" descripcion="Prueba con otro botón o con otra cuenta." /> : (
					<>
						<TableContainer sx={tablaEnTarjeta}>
							<Table size="small" aria-label="Comparación ficha por ficha" sx={{ ...compacta, minWidth: 760 }}>
								<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell>{hay && <TableCell>Folio</TableCell>}<TableCell sx={celda}>{hay ? 'Se entregó' : 'Monto pagado'}</TableCell>{hay && <TableCell sx={celda}>Saldría</TableCell>}{hay && <TableCell>Qué cambia</TableCell>}{hay && <TableCell>Resultado</TableCell>}</TableRow></TableHead>
								<TableBody>
									{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((x) => (
										<TableRow key={x.cuenta} hover sx={filaSolida}>
											<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Accion onClick={() => poner({ cuenta: x.cuenta }, { nuevo: true })} sx={{ minHeight: 24 }}>{x.cuenta}</Accion></TableCell>
											{hay && <TableCell sx={tnum}>{folioCorto(x.folio) ?? 'Sin folio'}</TableCell>}
											<TableCell sx={celda}>{hay ? (x.total_entregada === null ? 'Nada' : pesos(x.total_entregada)) : pesos(x.total_nueva)}</TableCell>
											{hay && <TableCell sx={celda}>{x.total_nueva === null ? 'Nada' : pesos(x.total_nueva)}</TableCell>}
											{hay && <TableCell sx={{ minWidth: 180 }}>{queCambia(x)}</TableCell>}
											{hay && <TableCell><ChipEstado tipo={ESTADO[x.estado][0]}>{ESTADO[x.estado][1]}</ChipEstado></TableCell>}
										</TableRow>
									))}
								</TableBody>
							</Table>
						</TableContainer>
						<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(n) => poner({ pagina: n > 1 ? n : null })} />
					</>
				)}
			</Tarjeta>
			{abierta && <Detalle r={abierta} conPdf={Boolean(d.pdf) && !generando && !d.pdf.fallas.some((f) => f.cuenta === abierta.cuenta)} onPdf={() => setPdf(abierta.cuenta)} onCompletar={puedeCompletar ? () => completar(abierta) : undefined} onCerrar={() => poner({ cuenta: null })} />}
			{pdf && <VisorPdf titulo={`Ficha de prueba, cuenta ${pdf}`} nombre={nombrePdf(pdf)} pedir={() => pdfPruebaRequest(id, pdf)} onCerrar={() => setPdf(null)} />}
		</>
	)
}
Comparacion.propTypes = { ctx: PropTypes.object.isRequired, id: PropTypes.string.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired }

export default Comparacion

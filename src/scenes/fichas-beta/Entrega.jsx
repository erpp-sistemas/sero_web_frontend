// S18: una entrega. Avance, descarga, qué cambió desde que se hizo, regenerar una ficha (conserva su folio) y cancelar.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { avanceEntregaRequest, cambiosEntregaRequest, cancelarRequest, entregaRequest, excelEntregaRequest, pdfFichaRequest, regenerarRequest, reintentarRequest, versionesRequest, zipEntregaRequest } from '../../api/fichasBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../components/piezas/estilos'
import { enDias } from '../../hooks/useDiasPagos'
import { colores, letra } from '../../tema/nombres'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { celda } from '../tableros/gerente/comun'
import { Accion, Paginas } from '../tableros/gerente/piezas'
import { Campo, ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { DATO, ESTADO_ENTREGA, cuandoFue, fecha, fichas, folio4, nombreMes, numero, pesos, plural, porciento, textoFalta, tnum, useAvance, useDescarga, useLectura, valorDe } from './comun'
import { BotonesZip, VisorPdf } from './piezas'

const POR_PAGINA = 50
const ESTADO_FICHA = { pendiente: ['info', 'En fila'], generando: ['info', 'Haciéndose'], lista: ['exito', 'Lista'], error: ['error', 'No se pudo hacer'] }
const CAMBIO = { datos: 'Cambió algún dato que se imprime', pagos: 'Cambiaron sus pagos', ya_no_valida: 'Con los datos de hoy ya no tendría un pago válido' }
const estadoDe = (e) => ESTADO_FICHA[e] ?? ESTADO_FICHA.error

// Pide el motivo y hace algo que no se repite.
const ConMotivo = ({ titulo, texto, boton, hacer, onCerrar, onListo }) => {
	const [motivo, setMotivo] = useState('')
	const [enviando, setEnviando] = useState(false)
	const [error, setError] = useState('')
	const corto = motivo.trim().length < 5
	const guardar = async () => {
		if (corto) { setError('Escribe el motivo, con 5 letras o más.'); return }
		setEnviando(true)
		setError('')
		try { await hacer(motivo.trim()); onListo() } catch (e) { setError(mensajeDeError(e, 'No se pudo guardar.')); setEnviando(false) }
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth aria-labelledby="con-motivo">
			<DialogTitle id="con-motivo">{titulo}</DialogTitle>
			<DialogContent sx={{ display: 'grid', gap: 2 }}>
				<Typography sx={{ color: colores.texto2 }}>{texto}</Typography>
				<Campo id="motivo" etiqueta="Motivo" error={error}><TextField id="motivo" size="small" fullWidth autoFocus multiline maxRows={4} value={motivo} onChange={(e) => setMotivo(e.target.value.slice(0, 300))} error={Boolean(error)} /></Campo>
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={onCerrar} disabled={enviando}>Volver</Button><Button variant="contained" onClick={guardar} disabled={enviando}>{enviando ? 'Guardando…' : boton}</Button></DialogActions>
		</Dialog>
	)
}
ConMotivo.propTypes = { titulo: PropTypes.string.isRequired, texto: PropTypes.node.isRequired, boton: PropTypes.string.isRequired, hacer: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, onListo: PropTypes.func.isRequired }

const Ficha = ({ entrega, f, cambio, puede, onPdf, onRegenerar, onCerrar }) => {
	const { data, error } = useLectura(`${f.cuenta}|${f.version}|${f.estado}`, () => versionesRequest(entrega.id_entrega, f.cuenta), { base: f.cuenta, falla: 'No se pudieron cargar las versiones.' })
	const cancelada = entrega.estado === 'cancelada'
	const [tipo, texto] = estadoDe(f.estado)
	return (
		<PanelLateral titulo={`Cuenta ${f.cuenta}`} subtitulo={`Folio ${f.folio}`} onCerrar={onCerrar}>
			<Box sx={{ mb: 2 }}><ChipEstado tipo={tipo}>{texto}</ChipEstado>{f.fallo && <Typography sx={{ color: colores.error, mt: 1 }}>{f.fallo}</Typography>}</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: '130px minmax(0, 1fr)', columnGap: 1.5, rowGap: 0.5, mb: 2, ...tnum }}>
				{[['Monto pagado', pesos(f.total)], ['Pagos', numero(f.pagos)], ['Gestor', f.gestor], ['Visita', fecha(f.fecha_gestion)], ['Colonia', f.colonia || 'Sin colonia'], ['Al generarla', textoFalta(f.falta) === 'Lista' ? 'Su visita tenía todo' : textoFalta(f.falta)]].map(([a, b]) => <Box key={a} sx={{ display: 'contents' }}><Box component="span" sx={{ color: colores.texto3 }}>{a}</Box><span>{b}</span></Box>)}
			</Box>
			{cambio && (
				<Alert severity="warning" sx={{ mb: 2 }}>
					{CAMBIO[cambio.tipo]}.
					{cambio.campos?.map((c) => <Box key={c.campo} sx={{ mt: 0.5, overflowWrap: 'anywhere' }}><strong>{DATO[c.campo]}:</strong> salió “{valorDe(c.campo, c.antes)}” y ahora es “{valorDe(c.campo, c.ahora)}”.</Box>)}
				</Alert>
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
				{f.vigente && <Button variant="outlined" onClick={() => onPdf(null)}>Ver la ficha</Button>}
				{!cancelada && f.estado === 'lista' && puede('fichas_beta', 'update') && <Button variant="outlined" onClick={onRegenerar}>Volver a hacerla…</Button>}
			</Box>
			<Typography component="h3" sx={{ fontWeight: 500, color: colores.tinta, mb: 0.5 }}>Versiones</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1 }}>Al volver a hacerla conserva su folio. Las anteriores se guardan.</Typography>
			{error && <Alert severity="error">{error.mensaje}</Alert>}
			{data?.versiones.map((v) => (
				<Box key={v.version} sx={{ borderTop: `1px solid ${colores.linea}`, py: 1, display: 'flex', gap: 2, alignItems: 'center' }}>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Typography sx={{ color: colores.tinta }}>Versión {v.version}{v.version === f.vigente ? ', la vigente' : ''}</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>{cuandoFue(v.cuando)}, {v.quien}{v.motivo ? `. ${v.motivo}` : ''}</Typography>
						{v.fallo && <Typography sx={{ fontSize: letra.apoyo, color: colores.error }}>{v.fallo}</Typography>}
					</Box>
					{v.estado === 'lista' && <Accion onClick={() => onPdf(v.version)}>Ver</Accion>}
				</Box>
			))}
		</PanelLateral>
	)
}
Ficha.propTypes = { entrega: PropTypes.object.isRequired, f: PropTypes.object.isRequired, cambio: PropTypes.object, puede: PropTypes.func.isRequired, onPdf: PropTypes.func.isRequired, onRegenerar: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired }

const Entrega = ({ id, url, poner, puede }) => {
	const [vuelta, setVuelta] = useState(0)
	const { data: d, error, recargar } = useLectura(`${id}|${vuelta}`, () => entregaRequest(id), { base: id, falla: 'No se pudo cargar la entrega.' })
	const [avance, setAvance] = useState(null)
	const [pdf, setPdf] = useState(null) // { cuenta, version }
	const [pide, setPide] = useState(null) // 'cancelar' | 'regenerar'
	const [cambios, setCambios] = useState(null)
	const [accion, setAccion] = useState({})
	const excel = useDescarga()
	const refrescar = () => { setAvance(null); setVuelta((v) => v + 1) }
	const estado = avance?.estado ?? d?.estado
	const generando = estado === 'generando'
	useAvance(generando, () => avanceEntregaRequest(id), (a) => (a.estado === 'generando' ? setAvance(a) : refrescar()))
	if (error) return error.status === 404 ? <EstadoPantalla icono={Inventory2OutlinedIcon} titulo="Esa entrega no existe" descripcion="Puede ser de otra plaza." accion={<Button variant="outlined" onClick={() => poner({ abierta: null })}>Ver las entregas</Button>} /> : <Alert severity="error" action={<Button color="inherit" size="small" onClick={recargar}>Reintentar</Button>}>{error.mensaje}</Alert>
	if (!d) return <EsqueletoTabla columnas={6} />

	const listas = avance?.listas ?? d.listas
	const cancelada = d.estado === 'cancelada'
	const cambioDe = new Map((cambios?.cambios ?? []).map((c) => [c.cuenta, c]))
	const filtros = [['', 'Todas', () => true], ['fallas', 'No se pudieron hacer', (f) => !['pendiente', 'generando', 'lista'].includes(f.estado)], ['cambiaron', 'Cambiaron después', (f) => cambioDe.has(f.cuenta)]].map((x) => [...x, d.cuentas.filter(x[2]).length]).filter(([k, , , n]) => !k || n)
	const [ver, , cumple] = filtros.find(([k]) => k === (url.ver ?? '')) ?? filtros[0]
	const lista = d.cuentas.filter(cumple)
	const pagina = Math.min(url.pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)))
	const abierta = url.cuenta ? d.cuentas.find((f) => f.cuenta === url.cuenta) : null
	const con = async (cual, fn) => {
		setAccion({ cual })
		try { await fn(); setAccion({}) } catch (e) { setAccion({ error: mensajeDeError(e, 'No se pudo completar.') }) }
	}
	return (
		<>
			<Accion onClick={() => poner({ abierta: null, cuenta: null, ver: null, pagina: null }, { nuevo: true })} sx={{ mb: 1 }}>‹ Entregas</Accion>
			<Tarjeta id="entrega" titulo={`${fichas(d.fichas)} de ${nombreMes(d.mes)}`} descripcion={`Folios ${folio4(d.folio_desde)} a ${folio4(d.folio_hasta)}. Las generó ${d.quien} el ${cuandoFue(d.creado_en)}, con pagos hasta ${enDias(d.dias)} después de la visita.`} acciones={<ChipEstado tipo={ESTADO_ENTREGA[estado][0]}>{ESTADO_ENTREGA[estado][1]}</ChipEstado>}>
				<Box component="dl" sx={{ m: 0, mb: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, auto)' }, justifyContent: 'start', columnGap: 5, rowGap: 1.5, ...tnum }}>
					{[['Monto pagado', pesos(d.monto)], [`Honorarios (${porciento(d.porcentaje)})`, pesos(d.honorarios)], ['IVA', pesos(d.iva)]].map(([a, b]) => <div key={a}><Box component="dt" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{a}</Box><Box component="dd" sx={{ m: 0, fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{b}</Box></div>)}
				</Box>
				{cancelada && <Alert severity="info" sx={{ mb: 2 }}>La canceló {d.cancelada_por} el {cuandoFue(d.cancelada_en)}: {d.cancelada_motivo}. Sus pagos se pueden volver a generar, con folios nuevos.</Alert>}
				{generando && (
					<Box sx={{ mb: 2 }}>
						<Typography role="status" sx={{ color: colores.tinta, mb: 1, ...tnum }}>{numero(listas)} de {fichas(d.fichas)}. Puedes salir de la pantalla: sigue sola.</Typography>
						<LinearProgress variant="determinate" value={(listas / d.fichas) * 100} aria-label="Avance de las fichas" />
					</Box>
				)}
				{d.fallas > 0 && !cancelada && <Alert severity="warning" sx={{ mb: 2 }} action={puede('fichas_beta', 'create') && !generando ? <Button color="inherit" size="small" disabled={Boolean(accion.cual)} onClick={() => con('reintentar', async () => { await reintentarRequest(id); refrescar() })}>{accion.cual === 'reintentar' ? 'Pidiendo…' : 'Reintentar'}</Button> : null}>{plural(d.fallas, 'ficha no se pudo hacer', 'fichas no se pudieron hacer')}. El motivo está en cada una.</Alert>}
				{!cancelada && (
					<Box data-ayuda="fichas-descargar" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
						{puede('fichas_beta', 'export') && <BotonesZip principal total={listas} porZip={d.fichas_por_zip} pedir={(n) => zipEntregaRequest(id, n)} nombre={`Fichas ${d.mes}`} disabled={generando || !listas} />}
						{puede('fichas_beta', 'export') && <Button variant="outlined" disabled={excel.bajando} onClick={() => excel.bajar(() => excelEntregaRequest(id), `Fichas ${d.mes}.xlsx`)}>{excel.bajando ? 'Descargando…' : 'Descargar la relación (Excel)'}</Button>}
						<Button variant="outlined" disabled={Boolean(accion.cual) || generando} onClick={() => con('cambios', async () => { const { data } = await cambiosEntregaRequest(id); setCambios(data); poner({ ver: data.cambios.length ? 'cambiaron' : null, pagina: null }) })}>{accion.cual === 'cambios' ? 'Revisando…' : 'Buscar cambios'}</Button>
						{puede('fichas_beta', 'deactivate') && !generando && <Accion onClick={() => setPide('cancelar')} sx={{ ml: { sm: 'auto' } }}>Cancelar la entrega…</Accion>}
					</Box>
				)}
				{(accion.error || excel.error) && <Alert severity="error" sx={{ mt: 2 }}>{accion.error || excel.error}</Alert>}
				{cambios && <Alert severity={cambios.cambios.length ? 'warning' : 'success'} sx={{ mt: 2 }}>{cambios.cambios.length ? cambios.cambios.length === 1 ? '1 ficha cambió desde que se hizo. Ábrela para ver qué cambió y, si hace falta, volver a hacerla.' : `${numero(cambios.cambios.length)} fichas cambiaron desde que se hicieron. Abre cada una para ver qué cambió y, si hace falta, volver a hacerla.` : `Ninguna de las ${numero(cambios.revisadas)} fichas ha cambiado desde que se hicieron.`}</Alert>}
			</Tarjeta>
			<Tarjeta id="entrega-lista" titulo="Ficha por ficha" descripcion="Toca una cuenta para ver su ficha, volver a hacerla o ver sus versiones." sx={{ mt: 2 }}>
				{filtros.length > 1 && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>{filtros.map(([k, t, , n]) => <Pill key={k} texto={t} conteo={numero(n)} activo={k === ver} onClick={() => poner({ ver: k, pagina: null })} />)}</Box>}
				<TableContainer sx={tablaEnTarjeta}>
					<Table size="small" aria-label="Fichas de la entrega" sx={{ ...compacta, minWidth: 680 }}>
						<TableHead><TableRow sx={{ bgcolor: colores.banda }}><TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell><TableCell>Folio</TableCell><TableCell>Gestor</TableCell><TableCell sx={celda}>Monto pagado</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
						<TableBody>
							{lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((f) => (
								<TableRow key={f.cuenta} hover sx={filaSolida}>
									<TableCell sx={{ ...fijaIzquierda, whiteSpace: 'nowrap', ...tnum }}><Accion onClick={() => poner({ cuenta: f.cuenta }, { nuevo: true })} sx={{ minHeight: 24 }}>{f.cuenta}</Accion></TableCell>
									<TableCell sx={tnum}>{folio4(f.consecutivo)}{f.version > 1 ? `, versión ${f.version}` : ''}</TableCell>
									<TableCell>{f.gestor}</TableCell>
									<TableCell sx={celda}>{pesos(f.total)}</TableCell>
									<TableCell>{cambioDe.has(f.cuenta) ? <ChipEstado tipo="advertencia">Cambió después</ChipEstado> : <ChipEstado tipo={estadoDe(f.estado)[0]}>{estadoDe(f.estado)[1]}</ChipEstado>}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</TableContainer>
				<Paginas pagina={pagina} porPagina={POR_PAGINA} total={lista.length} que="fichas" onPagina={(n) => poner({ pagina: n > 1 ? n : null })} />
			</Tarjeta>
			{abierta && <Ficha entrega={d} f={abierta} cambio={cambioDe.get(abierta.cuenta)} puede={puede} onPdf={(version) => setPdf({ cuenta: abierta.cuenta, version, folio: folio4(abierta.consecutivo) })} onRegenerar={() => setPide('regenerar')} onCerrar={() => poner({ cuenta: null })} />}
			{pdf && <VisorPdf titulo={`Folio ${pdf.folio}, cuenta ${pdf.cuenta}${pdf.version ? `, versión ${pdf.version}` : ''}`} nombre={`${pdf.folio}_${pdf.cuenta}${pdf.version ? `_v${pdf.version}` : ''}.pdf`} pedir={() => pdfFichaRequest(id, pdf.cuenta, pdf.version)} onCerrar={() => setPdf(null)} />}
			{pide === 'regenerar' && abierta && <ConMotivo titulo={`Volver a hacer la ficha ${folio4(abierta.consecutivo)}`} texto="Sale con los datos de hoy y el mismo folio. Los pagos y el porcentaje no cambian. La de ahora se guarda como versión anterior." boton="Volver a hacerla" hacer={(m) => regenerarRequest(id, abierta.cuenta, m)} onCerrar={() => setPide(null)} onListo={() => { setPide(null); setCambios(null); refrescar() }} />}
			{pide === 'cancelar' && <ConMotivo titulo={`Cancelar la entrega de ${nombreMes(d.mes)}`} texto={`Las ${fichas(d.fichas)} dejan de contar y sus pagos se pueden volver a generar. Sus folios no se vuelven a usar. No se puede deshacer.`} boton="Cancelar la entrega" hacer={(m) => cancelarRequest(id, m)} onCerrar={() => setPide(null)} onListo={() => { setPide(null); refrescar() }} />}
		</>
	)
}
Entrega.propTypes = { id: PropTypes.string.isRequired, url: PropTypes.object.isRequired, poner: PropTypes.func.isRequired, puede: PropTypes.func.isRequired }

export default Entrega

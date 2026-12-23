// S08-c: detalle de una colonia o de un estado del semáforo. Su mapa, sus cuentas por páginas (las más urgentes primero) y "Descargar para
// asignar" con lo que se ve; si son muchas, el archivo se prepara en segundo plano.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, LinearProgress, Skeleton, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { tableroAsignarRequest, tableroCuentasRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import LimiteMapa from '../../../components/mapa/LimiteMapa'
import { enDias } from '../../../hooks/useDiasPagos'
import { colores } from '../../../tema/seroTheme'
import { ORDEN_SEMAFORO, SEMAFORO, SEMANAS, celda, errorDescarga, fecha, guardarArchivo, numero, pct, pctDe, pesos, plural, textoAdeudo, tnum } from './comun'
import MapaPuntos from './MapaPuntos'
import PanelLateral from './PanelLateral'
import { Accion, Paginas, Pill, Punto } from './piezas'

const POR_PAGINA = 50 // la del servidor

const lugar = (q) => (q === null || q === undefined ? '' : q < 0 ? `venció hace ${enDias(-q)}` : q === 0 ? 'vence hoy' : `le quedan ${enDias(q)}`)

const PanelCuentas = ({ filtro, pagina, onPagina, ctx, clave, d, onFiltro, onCerrar, puedeExportar, grande, enlaces }) => {
	const colonia = filtro.colonia ? d?.colonias.find((c) => c.colonia === filtro.colonia) : null
	const base = colonia ?? d?.total
	const claveMapa = JSON.stringify([clave, filtro])
	const claveLista = JSON.stringify([clave, filtro, pagina])
	const contenido = useRef(null)
	const tabla = useRef(null)
	const vigente = useRef(claveLista)
	vigente.current = claveLista
	const [lista, setLista] = useState(null) // { clave, cuentas, total, pagina, ve_adeudo } | { clave, error }
	const [bajando, setBajando] = useState(false)
	const [error, setError] = useState('')
	const pedir = () => {
		const mia = claveLista
		setError('')
		tableroCuentasRequest(ctx, filtro, pagina)
			.then(({ data }) => { if (vigente.current === mia) setLista({ ...data, clave: mia, filtro: claveMapa }) })
			.catch((e) => { if (vigente.current === mia) setLista({ clave: mia, filtro: claveMapa, error: mensajeDeError(e, 'No se pudieron cargar las cuentas.') }) })
	}
	useEffect(() => { pedir() }, [claveLista]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => { if (contenido.current) contenido.current.scrollTop = 0 }, [claveMapa])
	// Al pasar de página se deja la anterior, atenuada, mientras llega la nueva.
	const l = lista?.filtro === claveMapa ? lista : null
	const cambiandoPagina = Boolean(l) && l.clave !== claveLista
	const pasarA = (p) => { onPagina(p); tabla.current?.scrollIntoView({ block: 'start' }) }
	const enPagina = l ? Math.min(pagina, Math.max(1, Math.ceil((l.total ?? 0) / POR_PAGINA))) : pagina
	useEffect(() => { if (l && !l.error && l.total && enPagina !== pagina) onPagina(enPagina) }, [enPagina, pagina, l]) // eslint-disable-line react-hooks/exhaustive-deps
	const semana = SEMANAS.find((s) => s.clave === filtro.semana)
	const deQue = semana ? `Cuentas que ${semana.frase}` : filtro.color ? `Cuentas ${SEMAFORO[filtro.color].plural}` : 'Cuentas de la colonia'

	const muchas = Boolean(l?.total) && l.total > (l.descarga_directa ?? Infinity)
	const bajar = async () => {
		if (muchas) { setBajando(true); setError(await grande.pedir(ctx, filtro, filtro.colonia ?? deQue)); setBajando(false); return }
		setBajando(true)
		setError('')
		try { guardarArchivo(await tableroAsignarRequest(ctx, filtro), `cuentas-para-asignar-${ctx.dias}-dias-${d?.hoy ?? ''}.xlsx`) } catch (e) { setError(await errorDescarga(e)) } finally { setBajando(false) }
	}

	return (
		<PanelLateral titulo={filtro.colonia ?? deQue} onCerrar={onCerrar} contenido={contenido}
			subtitulo={`${filtro.colonia && (filtro.color || filtro.semana) ? `${deQue} · ` : ''}${l ? (l.error ? '' : plural(l.total, 'cuenta', 'cuentas')) : 'Cargando…'}`}>
			<>
				{colonia && (
					<Typography sx={{ fontSize: 13, color: colores.texto2, mb: 1.5, ...tnum }}>
						{numero(colonia.visitadas)} de {plural(colonia.cuentas, 'cuenta visitada', 'cuentas visitadas')} en el periodo ({pct(pctDe(colonia.visitadas, colonia.cuentas))})
						{colonia.pagos_validos > 0 && ` · ${plural(colonia.pagos_validos, 'pago válido', 'pagos válidos')}${d.ve_dinero ? ` por ${pesos(colonia.monto_valido)}` : ''}`}
						{d.adeudo?.mes && ` · adeudo ${pesos(colonia.adeudo)}`}
						{colonia.sin_posicion > 0 && ` · ${numero(colonia.sin_posicion)} sin posición`}
						{colonia.sin_posicion > 0 && enlaces.posiciones && <> <Accion onClick={() => enlaces.posiciones('sin_posicion', { colonia: colonia.colonia })} sx={{ minHeight: 24, mx: 0 }}>Corregir ›</Accion></>}
					</Typography>
				)}
				{base && filtro.colonia && (
					<Box role="group" aria-label="Estado de las cuentas" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
						<Pill activo={!filtro.color && !filtro.semana} onClick={() => onFiltro({ colonia: filtro.colonia })}>Todas · {numero(base.cuentas)}</Pill>
						{ORDEN_SEMAFORO.filter((k) => base[k] || filtro.color === k).map((k) => (
							<Pill key={k} activo={filtro.color === k || (k === 'amarillo' && Boolean(filtro.semana))} onClick={() => onFiltro({ colonia: filtro.colonia, color: k })}><Punto color={k} lado={8} />{SEMAFORO[k].texto} · {numero(base[k])}</Pill>
						))}
					</Box>
				)}
				{filtro.colonia && <LimiteMapa alto={280}><MapaPuntos ctx={ctx} filtro={filtro} clave={claveMapa} /></LimiteMapa>}
				{puedeExportar && (
					<Box sx={{ mb: 2 }}>
						<Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} disabled={!l?.total || bajando || (muchas && grande.enCurso)} onClick={bajar}>{bajando ? 'Preparando…' : 'Descargar para asignar'}</Button>
						<Typography sx={{ fontSize: 13, color: colores.texto3, mt: 0.75 }}>Un Excel con {l?.total ? `estas ${plural(l.total, 'cuenta', 'cuentas')}` : 'estas cuentas'}: eliges el gestor y la tarea de una lista y lo subes en Asignación › Manual.{muchas && ' Son muchas: se prepara aparte y te avisa aquí cuando esté; puedes seguir usando el tablero.'}</Typography>
						<DescargaGrande grande={grande} />
					</Box>
				)}
				{error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
				{l?.adeudo?.mes && <Typography sx={{ fontSize: 12, color: colores.texto3, mb: 1 }}>{textoAdeudo(l.adeudo)}</Typography>}
				<Box ref={tabla} sx={{ scrollMarginTop: 72 }} />
				{!l ? <Box aria-busy="true" aria-label="Cargando las cuentas">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={44} />)}</Box>
					: l.error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => { setLista(null); pedir() }}>Reintentar</Button>}>{l.error}</Alert>
						: l.total === 0 ? <Typography sx={{ color: colores.texto2 }}>Ninguna cuenta con este estado.</Typography> : (
							<Box aria-busy={cambiandoPagina} sx={{ opacity: cambiandoPagina ? 0.45 : 1 }}>
								<Table size="small" aria-label="Cuentas" sx={{ '& td, & th': { fontSize: 13, px: '8px', verticalAlign: 'top' }, tableLayout: 'fixed' }}>
									<TableHead><TableRow><TableCell sx={{ width: '44%' }}>Cuenta</TableCell><TableCell>Última visita</TableCell>{l.ve_adeudo && <TableCell sx={{ ...celda, width: 124 }}>Adeudo</TableCell>}</TableRow></TableHead>
									<TableBody>
										{l.cuentas.map((c) => (
											<TableRow key={c.cuenta}>
												<TableCell sx={{ overflowWrap: 'anywhere' }}>
													<Box component="span" sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}>{c.cuenta}</Box>
													<Typography sx={{ fontSize: 12, color: colores.texto2 }}>{c.domicilio || 'Sin domicilio'}</Typography>
													{!c.latitud && <Typography sx={{ fontSize: 12, color: '#9A5B00' }}>Sin posición en el mapa</Typography>}
												</TableCell>
												<TableCell>
													<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: colores.tinta }}><Punto color={c.color} lado={8} />{SEMAFORO[c.color].texto}</Box>
													{c.ultima_visita && <Typography sx={{ fontSize: 12, color: colores.texto2, ...tnum }}>{fecha(c.ultima_visita)} · {lugar(c.quedan)}</Typography>}
													{c.gestor && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>{c.gestor}</Typography>}
													{c.asignada_a && <Typography sx={{ fontSize: 12, color: colores.texto3 }}>Asignada a {c.asignada_a}</Typography>}
												</TableCell>
												{l.ve_adeudo && <TableCell sx={celda}>{pesos(c.adeudo)}</TableCell>}
											</TableRow>
										))}
									</TableBody>
								</Table>
								<Paginas pagina={enPagina} porPagina={POR_PAGINA} total={l.total} que="cuentas" onPagina={pasarA} cargando={cambiandoPagina} />
							</Box>
						)}
			</>
		</PanelLateral>
	)
}
PanelCuentas.propTypes = { filtro: PropTypes.object.isRequired, pagina: PropTypes.number.isRequired, onPagina: PropTypes.func.isRequired, grande: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired, clave: PropTypes.string, d: PropTypes.object, onFiltro: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, puedeExportar: PropTypes.bool, enlaces: PropTypes.object.isRequired }

// Cómo va el archivo grande. Sale en el panel y, con el panel cerrado, en el tablero.
export const DescargaGrande = ({ grande }) => {
	const { d } = grande
	if (!d) return null
	if (d.estado === 'lista') return <Alert severity="success" sx={{ mt: 1.5 }} onClose={grande.quitar} action={<Button color="inherit" size="small" onClick={grande.bajar}>Descargar</Button>}>Listo: {d.que} ({plural(d.filas ?? 0, 'cuenta', 'cuentas')}).</Alert>
	if (!grande.enCurso) return <Alert severity="error" sx={{ mt: 1.5 }} onClose={grande.quitar}>No se pudo preparar “{d.que}”. {d.error}</Alert>
	return (
		<Box role="status" sx={{ mt: 1.5, maxWidth: 420 }}>
			<Typography sx={{ fontSize: 13, color: colores.texto2, ...tnum }}>{d.estado === 'en_cola' ? 'En espera' : `Preparando… ${d.avance ?? 0}%`} · {d.que}</Typography>
			<LinearProgress variant={d.avance ? 'determinate' : 'indeterminate'} value={d.avance ?? 0} aria-label="Avance de la descarga" sx={{ mt: 0.5 }} />
		</Box>
	)
}
DescargaGrande.propTypes = { grande: PropTypes.object.isRequired }

export default PanelCuentas

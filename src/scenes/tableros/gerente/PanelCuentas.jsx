// S08-c: detalle de una colonia o de un estado del semáforo. Sus cuentas (las más urgentes primero) y "Descargar para asignar" con lo que se ve.
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Drawer, IconButton, Skeleton, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { tableroAsignarRequest, tableroCuentasRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { enDias } from '../../../hooks/useDiasPagos'
import { colores } from '../../../tema/seroTheme'
import { ORDEN_SEMAFORO, SEMAFORO, SEMANAS, celda, errorDescarga, fecha, guardarArchivo, numero, pct, pctDe, pesos, plural, tnum } from './comun'
import { Accion, Pill, Punto } from './piezas'

const lugar = (q) => (q === null || q === undefined ? '' : q < 0 ? `venció hace ${enDias(-q)}` : q === 0 ? 'vence hoy' : `le quedan ${enDias(q)}`)

const PanelCuentas = ({ filtro, ctx, clave, d, onFiltro, onCerrar, puedeExportar, enlaces }) => {
	const colonia = filtro.colonia ? d?.colonias.find((c) => c.colonia === filtro.colonia) : null
	const base = colonia ?? d?.total
	const claveLista = JSON.stringify([clave, filtro])
	const vigente = useRef(claveLista)
	vigente.current = claveLista
	const [lista, setLista] = useState(null) // { clave, cuentas, total, pagina, ve_adeudo } | { clave, error }
	const [masCargando, setMasCargando] = useState(false)
	const [bajando, setBajando] = useState(false)
	const [error, setError] = useState('')
	const pedir = (pagina = 1) => {
		const mia = claveLista
		if (pagina > 1) setMasCargando(true)
		setError('')
		tableroCuentasRequest(ctx, filtro, pagina)
			.then(({ data }) => { if (vigente.current === mia) setLista((l) => ({ ...data, clave: mia, cuentas: pagina > 1 && l?.clave === mia ? [...l.cuentas, ...data.cuentas] : data.cuentas })) })
			.catch((e) => { if (vigente.current === mia) { if (pagina > 1) setError(mensajeDeError(e, 'No se pudieron cargar más cuentas.')); else setLista({ clave: mia, error: mensajeDeError(e, 'No se pudieron cargar las cuentas.') }) } })
			.finally(() => { if (vigente.current === mia) setMasCargando(false) })
	}
	useEffect(() => { pedir() }, [claveLista]) // eslint-disable-line react-hooks/exhaustive-deps
	const l = lista?.clave === claveLista ? lista : null
	const semana = SEMANAS.find((s) => s.clave === filtro.semana)
	const deQue = semana ? `Cuentas que ${semana.frase}` : filtro.color ? `Cuentas ${SEMAFORO[filtro.color].plural}` : 'Cuentas de la colonia'

	const bajar = async () => {
		setBajando(true)
		setError('')
		try { guardarArchivo(await tableroAsignarRequest(ctx, filtro), `cuentas-para-asignar-${ctx.dias}-dias-${d?.hoy ?? ''}.xlsx`) } catch (e) { setError(await errorDescarga(e)) } finally { setBajando(false) }
	}

	return (
		<Drawer anchor="right" open onClose={onCerrar} PaperProps={{ 'aria-labelledby': 'panel-cuentas', role: 'dialog', sx: { width: { xs: '100%', sm: 640 }, maxWidth: '100%' } }}>
			<Box sx={{ position: 'sticky', top: 0, zIndex: 1, bgcolor: colores.blanco, borderBottom: `1px solid ${colores.linea}`, px: 3, py: 2, display: 'flex', gap: 2, alignItems: 'flex-start' }}>
				<Box sx={{ flex: 1, minWidth: 0 }}>
					<Typography id="panel-cuentas" component="h2" sx={{ fontSize: 18, fontWeight: 500, color: colores.tinta }}>{filtro.colonia ?? deQue}</Typography>
					<Typography sx={{ fontSize: 13, color: colores.texto2, ...tnum }}>{filtro.colonia && (filtro.color || filtro.semana) ? `${deQue} · ` : ''}{l && !l.error ? plural(l.total, 'cuenta', 'cuentas') : 'Cargando…'}</Typography>
				</Box>
				<IconButton onClick={onCerrar} aria-label="Cerrar" size="small"><CloseIcon /></IconButton>
			</Box>
			<Box sx={{ px: 3, py: 2 }}>
				{colonia && (
					<Typography sx={{ fontSize: 13, color: colores.texto2, mb: 1.5, ...tnum }}>
						{numero(colonia.visitadas)} de {plural(colonia.cuentas, 'cuenta visitada', 'cuentas visitadas')} en el periodo ({pct(pctDe(colonia.visitadas, colonia.cuentas))})
						{colonia.pagos_validos > 0 && ` · ${plural(colonia.pagos_validos, 'pago válido', 'pagos válidos')}${d.ve_dinero ? ` por ${pesos(colonia.monto_valido)}` : ''}`}
						{d.ve_dinero && ` · adeudo ${pesos(colonia.adeudo)}`}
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
				{puedeExportar && (
					<Box sx={{ mb: 2 }}>
						<Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} disabled={!l?.total || bajando} onClick={bajar}>{bajando ? 'Preparando…' : 'Descargar para asignar'}</Button>
						<Typography sx={{ fontSize: 13, color: colores.texto3, mt: 0.75 }}>Un Excel con {l?.total ? `estas ${plural(l.total, 'cuenta', 'cuentas')}` : 'estas cuentas'}: eliges el gestor y la tarea de una lista y lo subes en Asignación › Manual.</Typography>
					</Box>
				)}
				{error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
				{!l ? <Box aria-busy="true" aria-label="Cargando las cuentas">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={44} />)}</Box>
					: l.error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => { setLista(null); pedir() }}>Reintentar</Button>}>{l.error}</Alert>
						: l.total === 0 ? <Typography sx={{ color: colores.texto2 }}>Ninguna cuenta con este estado.</Typography> : (
							<>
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
								{l.cuentas.length < l.total && <Button variant="outlined" onClick={() => pedir(l.pagina + 1)} disabled={masCargando} sx={{ mt: 2 }}>{masCargando ? 'Cargando…' : `Ver más (${numero(l.cuentas.length)} de ${numero(l.total)})`}</Button>}
							</>
						)}
			</Box>
		</Drawer>
	)
}
PanelCuentas.propTypes = { filtro: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired, clave: PropTypes.string, d: PropTypes.object, onFiltro: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired, puedeExportar: PropTypes.bool, enlaces: PropTypes.object.isRequired }

export default PanelCuentas

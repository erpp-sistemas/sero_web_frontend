// S15 "Qué va a cambiar": sale siempre antes de guardar, para asignar, quitar y reasignar. Después de aplicar, la misma vista es el
// resultado, con Deshacer. Lo usan la vista Asignar, el panel de un gestor y el de un movimiento.
import { useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { aplicarRequest, deshacerRequest, movimientoCuentasRequest, movimientoExcelRequest, movimientoRequest, verDeshacerRequest } from '../../api/asignacionBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import EnlaceFicha from '../../components/cuenta/EnlaceFicha'
import { Pill } from '../../components/piezas'
import useAlCambiarPlaza from '../../hooks/useAlCambiarPlaza'
import useContexto from '../../hooks/useContexto'
import { colores, letra } from '../../tema/nombres'
import { nombreMes, tnum } from '../tableros/gerente/comun'
import { Paginas } from '../tableros/gerente/piezas'
import { cuandoFue, cuentas, numero, useDescarga, useLectura } from './comun'

const GENTE_A_LA_VISTA = 6
// "Gestor A −140, Gestor C −74 y 3 más"
const listaGente = (gente, signo) => `${gente.slice(0, GENTE_A_LA_VISTA).map((g) => `${g.nombre} ${signo}${numero(g.n)}`).join(', ')}${gente.length > GENTE_A_LA_VISTA ? ` y ${numero(gente.length - GENTE_A_LA_VISTA)} más` : ''}`

const enFrase = (t) => (t.startsWith('Excel') ? t : t.charAt(0).toLowerCase() + t.slice(1))
const segun = (n, uno, varios) => (n === 1 ? uno : varios)

// El adeudo del mes en curso no está cargado: la app actual no muestra ninguna cuenta hasta que se cargue (así funciona hoy).
export const AvisoAdeudo = ({ adeudo, sx }) => (adeudo?.falta ? (
	<Alert severity="warning" sx={sx}>Hoy la app no mostrará ninguna cuenta: falta cargar el adeudo de {nombreMes(adeudo.falta, true)}{adeudo.mes ? ` (el último es de ${nombreMes(adeudo.mes, true)})` : ''}. Las asignaciones sí se guardan y aparecerán cuando se cargue.</Alert>
) : null)
AvisoAdeudo.propTypes = { adeudo: PropTypes.object, sx: PropTypes.object }

const Renglon = ({ n, children }) => (
	<Box component="li" sx={{ display: 'flex', gap: 1.5, py: 0.5, ...tnum }}>
		<Box component="span" sx={{ minWidth: 56, textAlign: 'right', fontWeight: 500, color: colores.tinta, flexShrink: 0 }}>{numero(n)}</Box>
		<Box component="span" sx={{ color: colores.texto2, minWidth: 0 }}>{children}</Box>
	</Box>
)
Renglon.propTypes = { n: PropTypes.number, children: PropTypes.node }

const Lista = ({ ctx, d, version, puedeExportar }) => {
	const previa = d.estado === 'vista_previa' || d.estado === 'vencida'
	const vistas = [
		{ clave: 'cambian', texto: previa ? 'Se cambian' : 'Cambiadas', n: d.cambian.cuentas },
		{ clave: 'no_se_asignan', texto: d.operacion === 'quitar' ? 'No se quitan' : 'No se asignan', n: d.rechazadas.n + d.repetidas },
		{ clave: 'saltadas', texto: d.no_deshechas.n ? 'No se deshicieron' : 'Se saltaron', n: d.saltadas.n + d.no_deshechas.n },
	].filter((v) => v.n)
	const [elegida, setElegida] = useState(null)
	const [pagina, setPagina] = useState(1)
	const descarga = useDescarga()
	const ver = vistas.some((v) => v.clave === elegida) ? elegida : vistas[0]?.clave
	const base = `${d.id}|${ver}|${version}`
	const lista = useLectura(ver ? `${base}|${pagina}` : null, () => movimientoCuentasRequest(ctx, d.id, ver, pagina), { base, falla: 'No se pudieron cargar las cuentas.' })
	if (!ver) return null
	const l = lista.data
	return (
		<Box sx={{ mt: 3 }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 1.5 }}>
				<Box role="group" aria-label="Cuentas que se ven" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flex: 1 }}>
					{vistas.map((v) => <Pill key={v.clave} activo={v.clave === ver} texto={v.texto} conteo={numero(v.n)} onClick={() => { setElegida(v.clave); setPagina(1) }} />)}
				</Box>
				{puedeExportar && <Button size="small" startIcon={<FileDownloadOutlinedIcon />} disabled={descarga.bajando} onClick={() => descarga.bajar(() => movimientoExcelRequest(ctx, d.id, ver), `asignacion-${d.id}.xlsx`)}>{descarga.bajando ? 'Preparando…' : ver === 'no_se_asignan' ? 'Descargar con su motivo' : 'Descargar'}</Button>}
			</Box>
			{(lista.error || descarga.error) && <Alert severity="error" sx={{ mb: 1.5 }}>{lista.error?.mensaje ?? descarga.error}</Alert>}
			{!l ? !lista.error && <Box aria-busy="true" aria-label="Cargando las cuentas">{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={40} />)}</Box> : (
				<Box aria-busy={!lista.actual} sx={{ opacity: lista.actual ? 1 : 0.45 }}>
					<TableContainer>
						<Table size="small" aria-label="Cuentas del movimiento" sx={{ '& td, & th': { fontSize: letra.apoyo, px: '8px', verticalAlign: 'top' }, '& td:first-of-type, & th:first-of-type': { pl: 0 } }}>
							<TableHead><TableRow><TableCell>Cuenta</TableCell><TableCell>{ver === 'cambian' ? 'Cambio' : 'Motivo'}</TableCell></TableRow></TableHead>
							<TableBody>
								{l.filas.map((f) => (
									<TableRow key={f.fila}>
										<TableCell sx={{ whiteSpace: 'nowrap' }}>
											<Box component="span" sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}>{f.cuenta}</Box>
											{ver !== 'no_se_asignan' && <EnlaceFicha cuenta={f.cuenta} sx={{ ml: 1 }} />}
											{ver === 'no_se_asignan' && d.origen === 'excel' && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Fila {numero(f.fila)}</Typography>}
										</TableCell>
										<TableCell sx={{ overflowWrap: 'anywhere' }}>
											{ver === 'cambian' ? (
												<>
													{d.operacion === 'quitar' ? `Queda sin gestor${f.tenia ? `; la tenía ${f.tenia}` : ''}` : `${f.para}${f.tenia ? (f.tenia === f.para ? ' (ya era suya)' : `, antes ${f.tenia}`) : ''}`}
													{f.asignada_hoy && f.tenia !== f.para && <Typography sx={{ fontSize: letra.nota, color: colores.aviso }}>Asignada hoy a las {f.asignada.slice(11, 16)}: puede traerla descargada</Typography>}
													{d.operacion !== 'quitar' && !f.en_app && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>La app no la mostrará: sin adeudo en el último corte</Typography>}
												</>
											) : (
												<>
													{f.motivo ?? 'Viene repetida; se toma una vez'}
													{f.cuenta_probable && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Parece ser <Box component="span" sx={{ fontWeight: 500, color: colores.tinta }}>{f.cuenta_probable}</Box></Typography>}
												</>
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
					<Paginas pagina={pagina} porPagina={l.por_pagina} total={l.total} que="cuentas" onPagina={setPagina} cargando={!lista.actual} />
				</Box>
			)}
		</Box>
	)
}
Lista.propTypes = { ctx: PropTypes.object.isRequired, d: PropTypes.object.isRequired, version: PropTypes.number, puedeExportar: PropTypes.bool }

const DialogoDeshacer = ({ d, previa, enviando, error, onCerrar, onConfirmar }) => (
	<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-deshacer">
		<DialogTitle id="titulo-deshacer">{previa.se_deshacen ? `Deshacer en ${cuentas(previa.se_deshacen)}` : 'No hay nada que deshacer'}</DialogTitle>
		<DialogContent sx={{ '& p': { color: colores.texto2, mb: 1.5 } }}>
			{previa.se_deshacen > 0 && <Typography>{previa.regresan.length ? `Regresan como estaban: ${listaGente(previa.regresan, '+')}.${d.cambian.nuevas ? ' Las que no tenían gestor quedan sin asignar.' : ''}` : 'Quedan sin asignar, como estaban.'}</Typography>}
			{previa.visitadas > 0 && <Typography>{cuentas(previa.visitadas)} se {previa.visitadas === 1 ? 'queda' : 'quedan'} igual: ya se {previa.visitadas === 1 ? 'visitó' : 'visitaron'}.</Typography>}
			{previa.movidas > 0 && <Typography>{cuentas(previa.movidas)} se {previa.movidas === 1 ? 'queda' : 'quedan'} igual: {previa.movidas === 1 ? 'cambió' : 'cambiaron'} otra vez después.</Typography>}
			{previa.regresan.some((g) => g.estado) && <Alert severity="warning" sx={{ mb: 1.5 }}>{listaGente(previa.regresan.filter((g) => g.estado), '+')}: ya no se le asignan cuentas, pero las recibe de vuelta porque eran suyas.</Alert>}
			{previa.se_deshacen > 0 && <Typography>Quien las recibió puede traerlas descargadas en el teléfono hasta que actualice.</Typography>}
			{error && <Alert severity="error">{error}</Alert>}
		</DialogContent>
		<DialogActions sx={{ px: 3, pb: 2 }}>
			<Button variant="outlined" onClick={onCerrar} disabled={enviando}>{previa.se_deshacen ? 'Cancelar' : 'Cerrar'}</Button>
			{previa.se_deshacen > 0 && <Button variant="contained" onClick={onConfirmar} disabled={enviando}>{enviando ? 'Deshaciendo…' : `Deshacer ${numero(previa.se_deshacen)}`}</Button>}
		</DialogActions>
	</Dialog>
)
DialogoDeshacer.propTypes = { d: PropTypes.object, previa: PropTypes.object, enviando: PropTypes.bool, error: PropTypes.string, onCerrar: PropTypes.func, onConfirmar: PropTypes.func }

const Cambio = ({ ctx, id, inicial = null, puede, onCambio, onCancelar, textoCancelar = 'Cancelar' }) => {
	const [version, setVersion] = useState(0)
	const [hecho, setHecho] = useState(null) // lo que respondió aplicar
	const lectura = useLectura(inicial?.id === id && !version ? null : `${id}|${version}`, () => movimientoRequest(ctx, id), { base: String(id), falla: 'No se pudo abrir el movimiento.' })
	const d = lectura.data ?? hecho ?? (inicial?.id === id ? inicial : null)
	const [enviando, setEnviando] = useState(false)
	const [aviso, setAviso] = useState(null)
	const [previaDeshacer, setPreviaDeshacer] = useState(null)
	const [errorDeshacer, setErrorDeshacer] = useState('')
	const { plaza, servicio } = useContexto()
	const sinAplicar = d?.estado === 'vista_previa' && d.es_suyo && d.cambian.cuentas > 0
	useAlCambiarPlaza(sinAplicar, `Preparaste un cambio de asignaciones de ${servicio?.nombre_servicio} en ${plaza?.nombre_plaza} y todavía no lo aplicas. Si cambias, se descarta y las cuentas quedan como están.`, 'Cambiar y descartarlo')

	if (lectura.error && !d) return <Alert severity="error" action={lectura.error.status === 404 ? undefined : <Button color="inherit" size="small" onClick={lectura.recargar}>Reintentar</Button>}>{lectura.error.mensaje}</Alert>
	if (!d) return <Box aria-busy="true" aria-label="Cargando">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={32} />)}</Box>

	const { cambian: c, operacion } = d
	const n = c.cuentas
	const puedeEsta = d.es_suyo && puede('asignacion_beta', operacion === 'asignar' ? 'create' : 'update')
	const verbo = { asignar: 'Asignar', quitar: 'Quitar', reasignar: 'Reasignar' }[operacion]
	const deshecho = d.estado === 'deshecha' || d.estado === 'deshecha_parcial'
	const convertidas = d.rechazadas.motivos.find((m) => m.codigo === 'fecha_excel')?.n ?? 0
	const sinApp = d.para.filter((p) => !p.app)

	const aplicar = async () => {
		setEnviando(true)
		setAviso(null)
		try {
			const { data } = await aplicarRequest(ctx, id, d.preparada_en)
			setHecho(data)
			setVersion((v) => v + 1)
			setAviso({ tipo: data.saltadas.n ? 'warning' : 'success', texto: `Listo: ${cuentas(data.aplicadas)} ${operacion === 'quitar' ? 'sin gestor' : operacion === 'reasignar' ? 'con nuevo gestor' : segun(data.aplicadas, 'asignada', 'asignadas')}.${data.saltadas.n ? ` ${numero(data.saltadas.n)} se saltaron porque cambiaron mientras las revisabas.` : ''} Los gestores lo ven la próxima vez que actualicen la app.` })
			onCambio?.()
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo aplicar. No se cambió nada.') })
			setVersion((v) => v + 1)
		} finally {
			setEnviando(false)
		}
	}
	const pedirDeshacer = async () => {
		setEnviando(true)
		setErrorDeshacer('')
		try {
			setPreviaDeshacer((await verDeshacerRequest(ctx, id)).data)
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo revisar.') })
		} finally {
			setEnviando(false)
		}
	}
	const deshacer = async () => {
		setEnviando(true)
		setErrorDeshacer('')
		try {
			const { data } = await deshacerRequest(ctx, id, d.preparada_en)
			const quedan = data.visitadas + data.movidas
			setAviso({ tipo: quedan ? 'warning' : 'success', texto: `Se deshizo en ${cuentas(data.deshechas)}.${quedan ? ` ${numero(quedan)} se quedaron igual porque ya se visitaron o cambiaron otra vez.` : ''}` })
			setPreviaDeshacer(null)
			setVersion((v) => v + 1)
			onCambio?.()
		} catch (e) {
			setErrorDeshacer(mensajeDeError(e, 'No se pudo deshacer. No se cambió nada.'))
		} finally {
			setEnviando(false)
		}
	}

	const previa = d.estado === 'vista_previa'
	const reciente = previa || Boolean(aviso) // al ver un movimiento viejo, los avisos de hoy ya no aplican
	return (
		<Box>
			{aviso && <Alert severity={aviso.tipo} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			{d.estado === 'vencida' && <Alert severity="info" sx={{ mb: 2 }}>Esta revisión ya venció y no cambió nada. Vuelve a hacerla.</Alert>}
			<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{previa ? 'Qué va a cambiar' : d.estado === 'vencida' ? 'Lo que iba a cambiar' : 'Qué cambió'}</Typography>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }}>
				{cuentas(d.filas)}{d.archivo ? ` del archivo ${d.archivo}` : ''}.{d.detalle ? ` ${d.detalle}.` : ''}{d.sin_cuenta ? ` ${d.sin_cuenta === 1 ? '1 fila sin cuenta no se toma' : `${numero(d.sin_cuenta)} filas sin cuenta no se toman`}.` : ''}
				{d.aplicado_en && ` Se aplicó el ${cuandoFue(d.aplicado_en)}${d.quien ? `, por ${d.quien}` : ''}.`}
			</Typography>
			<Box component="ul" sx={{ listStyle: 'none', p: 0, my: 1.5 }}>
				{operacion === 'quitar' ? <Renglon n={n}>{previa ? segun(n, 'quedará', 'quedarán') : segun(n, 'quedó', 'quedaron')} sin gestor{d.de.length > 0 && `: ${listaGente(d.de, '−')}`}</Renglon> : (
					<>
						{c.nuevas > 0 && <Renglon n={c.nuevas}>{segun(c.nuevas, 'no tenía gestor', 'no tenían gestor')}</Renglon>}
						{c.de_gestor > 0 && <Renglon n={c.de_gestor}>{segun(c.de_gestor, 'cambia', 'cambian')} de gestor: {listaGente(d.de, '−')}</Renglon>}
						{c.renuevan > 0 && <Renglon n={c.renuevan}>{segun(c.renuevan, 'ya era suya', 'ya eran suyas')}; solo se renueva la fecha</Renglon>}
					</>
				)}
				{d.rechazadas.motivos.map((m) => <Renglon key={m.codigo} n={m.n}>{operacion === 'quitar' ? segun(m.n, 'no se quita', 'no se quitan') : segun(m.n, 'no se asigna', 'no se asignan')}: {enFrase(m.texto)}</Renglon>)}
				{d.repetidas > 0 && <Renglon n={d.repetidas}>{segun(d.repetidas, 'repetida; se toma', 'repetidas; se toman')} una vez</Renglon>}
				{d.saltadas.n > 0 && <Renglon n={d.saltadas.n}>{segun(d.saltadas.n, 'se saltó: cambió', 'se saltaron: cambiaron')} mientras se revisaba</Renglon>}
				{deshecho && <Renglon n={d.deshechas}>{segun(d.deshechas, 'se deshizo', 'se deshicieron')}{d.deshecho_en ? ` el ${cuandoFue(d.deshecho_en)}` : ''}</Renglon>}
				{d.no_deshechas.motivos.map((m) => <Renglon key={m.codigo} n={m.n}>{segun(m.n, 'no se deshizo', 'no se deshicieron')}: {enFrase(m.texto)}</Renglon>)}
			</Box>
			{operacion !== 'quitar' && n > 0 && !deshecho && d.estado !== 'vencida' && (
				<Typography sx={{ color: colores.texto2, mb: 1.5, ...tnum }}>
					{d.para.length === 1 ? (previa ? 'Recibe' : 'Recibió') : previa ? 'Reciben' : 'Recibieron'}: {listaGente(d.para, '+')}.
					{reciente && !d.adeudo_app?.falta && ` La app ${previa ? 'mostrará' : 'muestra'} ${numero(c.en_app)}${n > c.en_app ? `; ${numero(n - c.en_app)} no, porque no tienen adeudo en el último corte` : ''}.`}
				</Typography>
			)}
			{convertidas > 0 && d.estado !== 'vencida' && <Alert severity="warning" sx={{ mb: 1 }}><strong>Excel convirtió {cuentas(convertidas)} en fecha.</strong> No se asigna{convertidas === 1 ? '' : 'n'}. Abajo, en “No se asignan”, dice qué cuenta parece ser: corrígela{convertidas === 1 ? '' : 's'} en una columna de texto y vuelve a intentarlo.</Alert>}
			{n > 0 && !deshecho && reciente && (
				<Box sx={{ display: 'grid', gap: 1, mb: 2 }}>
					{c.asignadas_hoy > 0 && previa && (
						<Alert severity="warning">
							<strong>{cuentas(c.asignadas_hoy)} de las que cambian se {c.asignadas_hoy === 1 ? 'asignó' : 'asignaron'} hoy</strong> ({listaGente(d.de_hoy, '')}). El gestor anterior puede traer{c.asignadas_hoy === 1 ? 'la descargada' : 'las descargadas'} en el teléfono: avísale que actualice, o podría visitar{c.asignadas_hoy === 1 ? 'la' : 'las'}.
						</Alert>
					)}
					{operacion !== 'quitar' && sinApp.length > 0 && <Alert severity="warning">{sinApp.map((p) => p.nombre).join(', ')}: sin acceso a la app. No {sinApp.length === 1 ? 'verá' : 'verán'} estas cuentas hasta que se {sinApp.length === 1 ? 'le' : 'les'} dé en Usuarios.</Alert>}
					{operacion !== 'quitar' && <AvisoAdeudo adeudo={d.adeudo_app} />}
				</Box>
			)}
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
				{previa && puedeEsta && n > 0 && <Button variant="contained" onClick={aplicar} disabled={enviando}>{enviando ? 'Guardando…' : `${verbo} ${cuentas(n)}`}</Button>}
				{!previa && (d.estado === 'aplicada' || d.estado === 'deshecha_parcial') && puedeEsta && <Button variant="outlined" onClick={pedirDeshacer} disabled={enviando}>{enviando ? 'Revisando…' : 'Deshacer…'}</Button>}
				{onCancelar && <Button variant={previa ? 'outlined' : 'text'} onClick={onCancelar} disabled={enviando}>{previa ? textoCancelar : 'Listo'}</Button>}
			</Box>
			{previa && n === 0 && <Typography sx={{ color: colores.texto2, mt: 1 }}>No hay ninguna cuenta que cambiar.</Typography>}
			{!d.es_suyo && !previa && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: 1 }}>Solo {d.quien ?? 'quien lo hizo'} o un Superadmin puede deshacerlo.</Typography>}
			<Lista key={`${id}|${version}`} ctx={ctx} d={d} version={version} puedeExportar={puede('asignacion_beta', 'export')} />
			{previaDeshacer && <DialogoDeshacer d={d} previa={previaDeshacer} enviando={enviando} error={errorDeshacer} onCerrar={() => setPreviaDeshacer(null)} onConfirmar={deshacer} />}
		</Box>
	)
}
Cambio.propTypes = { ctx: PropTypes.object.isRequired, id: PropTypes.number.isRequired, inicial: PropTypes.object, puede: PropTypes.func.isRequired, onCambio: PropTypes.func, onCancelar: PropTypes.func, textoCancelar: PropTypes.string }

export default Cambio

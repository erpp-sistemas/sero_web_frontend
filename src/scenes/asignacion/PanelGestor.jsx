// S15 etapa c: las cuentas de un gestor (o de todos). Atajos, selección múltiple y Quitar o Reasignar, siempre con "Qué va a cambiar".
// El atajo y la página viven en la dirección; lo seleccionado se recuerda al ir a una ficha y volver.
import { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Autocomplete, Box, Button, Checkbox, Skeleton, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { cuentasExcelRequest, cuentasRequest, revisarListaRequest } from '../../api/asignacionBeta'
import { mensajeDeError } from '../../api/usuariosAdmin'
import EnlaceFicha from '../../components/cuenta/EnlaceFicha'
import { Pill } from '../../components/piezas'
import { colores, esquinas, letra } from '../../tema/nombres'
import PanelLateral from '../tableros/gerente/PanelLateral'
import { SEMAFORO, tnum } from '../tableros/gerente/comun'
import { Paginas, Punto } from '../tableros/gerente/piezas'
import Cambio from './Cambio'
import { ESTADO_PERSONA, OPERACION, cuentas, fecha, numero, plural, useDescarga, useLectura } from './comun'

const POR_PAGINA = 50
const SOLO_ANCHO = { display: { xs: 'none', sm: 'table-cell' } } // en teléfono, la visita y la asignación van debajo del domicilio
// La colonia suele venir ya dentro del domicilio.
const donde = (c) => (c.domicilio && c.colonia && !c.domicilio.toLowerCase().includes(c.colonia.toLowerCase()) ? `${c.domicilio}, ${c.colonia}` : c.domicilio || c.colonia || 'Sin domicilio')
const recordadas = new Map() // 'plaza|servicio|gestor' → Set de cuentas seleccionadas

const PanelGestor = ({ ctx, idGestor, dias, sinTocar, atajo, pagina, onUrl, opciones, puede, onCambio, onCerrar }) => {
	const todos = idGestor === 'todos'
	const clave = `${ctx.idPlaza}|${ctx.idServicio}|${idGestor}`
	const [version, setVersion] = useState(0)
	const lectura = useLectura(dias ? `${clave}|${dias}|${version}` : null, () => cuentasRequest(ctx, dias, todos ? null : idGestor), { base: clave, falla: 'No se pudieron cargar las cuentas.' })
	const [elegidas, setElegidas] = useState(() => recordadas.get(clave) ?? new Set())
	const [texto, setTexto] = useState('')
	const [destino, setDestino] = useState(null)
	const [enviando, setEnviando] = useState('')
	const [error, setError] = useState('')
	const [lote, setLote] = useState(null)
	const descarga = useDescarga()
	useEffect(() => { recordadas.set(clave, elegidas) }, [clave, elegidas])

	const d = lectura.data
	const gente = useMemo(() => new Map((d?.personas ?? []).map((p) => [p.id_usuario, p])), [d])
	const persona = todos ? null : gente.get(idGestor)
	const ATAJOS = useMemo(() => [
		{ clave: '', texto: 'Todas', si: () => true, dice: '' },
		{ clave: 'sin_tocar', texto: `Sin tocar en ${sinTocar} días`, si: (c) => c.sin_tocar !== null && c.sin_tocar > sinTocar, dice: `Hace más de ${sinTocar} días que nadie las visita ni se vuelven a asignar.` },
		{ clave: 'hoy', texto: 'Asignadas hoy', si: (c) => c.asignada?.slice(0, 10) === d?.hoy, dice: 'Para corregir lo asignado por error. El gestor puede traerlas ya descargadas en el teléfono.' },
		{ clave: 'vencidas', texto: 'Vencidas', si: (c) => c.color === 'gris', dice: `Pasaron más de ${dias} días desde su última visita: si pagan, el pago ya no es válido.` },
		{ clave: 'visitadas', texto: 'Ya visitadas', si: (c) => c.visitada_despues, dice: 'Se visitaron el día en que se asignaron o después, por cualquier gestor.' },
		{ clave: 'sin_adeudo', texto: 'Sin adeudo', si: (c) => !c.en_app, dice: 'No tienen adeudo en el último corte: la app no las muestra.' },
		...(todos ? [{ clave: 'no_vigentes', texto: 'De quien ya no puede', si: (c) => Boolean(gente.get(c.id_usuario)?.estado), dice: 'Las tiene alguien dado de baja o sin este servicio, o una cuenta de prueba o de sistema.' }] : []),
	], [sinTocar, dias, d, gente, todos])
	const actual = ATAJOS.find((a) => a.clave === atajo) ?? ATAJOS[0]
	const filtradas = useMemo(() => {
		const t = texto.trim().toLowerCase()
		return (d?.cuentas ?? []).filter((c) => actual.si(c) && (!t || c.cuenta.toLowerCase().includes(t) || c.domicilio?.toLowerCase().includes(t) || c.colonia?.toLowerCase().includes(t) || (todos && gente.get(c.id_usuario)?.nombre.toLowerCase().includes(t))))
	}, [d, actual, texto, todos, gente])
	const marcadas = useMemo(() => (d?.cuentas ?? []).filter((c) => elegidas.has(c.cuenta)), [d, elegidas]) // las que siguen aquí
	const enVista = filtradas.filter((c) => elegidas.has(c.cuenta)).length
	const ultima = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
	const enPagina = Math.min(pagina, ultima)
	const visibles = filtradas.slice((enPagina - 1) * POR_PAGINA, enPagina * POR_PAGINA)

	const marcar = (lista, si) => setElegidas((e) => { const n = new Set(e); lista.forEach((c) => (si ? n.add(c.cuenta) : n.delete(c.cuenta))); return n })
	const irA = (cambios) => onUrl(cambios)
	const revisar = async (operacion) => {
		setEnviando(operacion)
		setError('')
		try {
			const { data } = await revisarListaRequest(ctx, { operacion, cuentas: marcadas.map((c) => c.cuenta), id_usuario: operacion === 'reasignar' ? destino.id_usuario : undefined, detalle: persona ? `De ${persona.nombre}` : undefined })
			setLote(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo revisar.'))
		} finally {
			setEnviando('')
		}
	}
	const alAplicar = () => { setElegidas(new Set()); setVersion((v) => v + 1); onCambio() }

	const titulo = todos ? 'Todas las cuentas asignadas' : persona?.nombre ?? 'Cuentas del gestor'
	const puedeMover = puede('asignacion_beta', 'update')
	return (
		<PanelLateral titulo={titulo} onCerrar={onCerrar} atras={lote ? { texto: 'Volver a las cuentas', hacer: () => setLote(null) } : undefined} subtitulo={lote ? OPERACION[lote.operacion] : d ? `${cuentas(d.cuentas.length)}${todos ? ` · ${plural(gente.size, 'persona', 'personas')}` : ''}` : 'Cargando…'}>
			{lote ? <Cambio ctx={ctx} id={lote.id} inicial={lote} puede={puede} onCambio={alAplicar} onCancelar={() => setLote(null)} /> : !d ? (
				lectura.error ? <Alert severity="error" action={<Button color="inherit" size="small" onClick={lectura.recargar}>Reintentar</Button>}>{lectura.error.mensaje}</Alert>
					: <Box aria-busy="true" aria-label="Cargando las cuentas">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} height={44} />)}</Box>
			) : (
				<Box aria-busy={!lectura.actual} sx={{ opacity: lectura.actual ? 1 : 0.6 }}>
					{persona?.estado && d.cuentas.length > 0 && <Alert severity="warning" sx={{ mb: 2 }}>{ESTADO_PERSONA[persona.estado]?.texto}. {ESTADO_PERSONA[persona.estado]?.detalle}</Alert>}
					<Box role="group" aria-label="Atajos" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
						{ATAJOS.map((a) => ({ ...a, n: d.cuentas.filter(a.si).length })).filter((a) => a.n || a.clave === '' || a.clave === actual.clave || a.clave === 'hoy' || a.clave === 'sin_tocar').map((a) => (
							<Pill key={a.clave} activo={a.clave === actual.clave} texto={a.texto} conteo={numero(a.n)} onClick={() => irA({ atajo: a.clave, pagina: null })} />
						))}
					</Box>
					{actual.dice && <Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>{actual.dice}</Typography>}
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2 }}>
						<TextField size="small" value={texto} onChange={(e) => { setTexto(e.target.value); if (pagina !== 1) irA({ pagina: null }) }} placeholder={todos ? 'Cuenta, colonia, domicilio o gestor' : 'Cuenta, colonia o domicilio'} inputProps={{ 'aria-label': 'Buscar en estas cuentas' }} sx={{ flex: '1 1 220px' }} />
						{puede('asignacion_beta', 'export') && <Button startIcon={<FileDownloadOutlinedIcon />} disabled={descarga.bajando || !d.cuentas.length} onClick={() => descarga.bajar(() => cuentasExcelRequest(ctx, dias, todos ? null : idGestor), `cuentas-asignadas${todos ? '' : `-${idGestor}`}.xlsx`)}>{descarga.bajando ? 'Preparando…' : 'Descargar todas'}</Button>}
					</Box>
					{(error || descarga.error) && <Alert severity="error" sx={{ mb: 2 }}>{error || descarga.error}</Alert>}
					{puedeMover && filtradas.length > 0 && (
						<Box role="region" aria-label="Selección" sx={{ position: 'sticky', top: 72, zIndex: 1, bgcolor: marcadas.length ? colores.seleccion : colores.banda, border: `1px solid ${marcadas.length ? colores.marino : colores.linea}`, borderRadius: esquinas.control, px: 1.5, py: 1, mb: 1 }}>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
								<Checkbox size="small" sx={{ p: 0.5, ml: -0.5 }} checked={enVista === filtradas.length} indeterminate={enVista > 0 && enVista < filtradas.length} onChange={() => marcar(filtradas, enVista !== filtradas.length)} inputProps={{ 'aria-label': `Seleccionar las ${numero(filtradas.length)} de esta lista` }} />
								<Typography role="status" sx={{ fontSize: letra.apoyo, color: colores.tinta, flex: 1, minWidth: 150, ...tnum }}>
									{marcadas.length ? <><strong>{plural(marcadas.length, 'seleccionada', 'seleccionadas')}</strong>{marcadas.length > enVista && ` (${numero(marcadas.length - enVista)} fuera de esta lista)`}</> : `Seleccionar las ${numero(filtradas.length)} de esta lista`}
								</Typography>
								{marcadas.length > 0 && <Button size="small" onClick={() => setElegidas(new Set())}>Quitar selección</Button>}
							</Box>
							{marcadas.length > 0 && (
								<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
									<Autocomplete size="small" options={(opciones?.gestores ?? []).filter((g) => g.id_usuario !== idGestor)} getOptionLabel={(g) => g.nombre} isOptionEqualToValue={(a, b) => a.id_usuario === b.id_usuario} value={destino} onChange={(_, v) => setDestino(v)} noOptionsText="Ningún gestor activo con ese nombre"
										renderInput={(p) => <TextField {...p} placeholder="Reasignar a…" inputProps={{ ...p.inputProps, 'aria-label': 'Reasignar a' }} />} sx={{ flex: '1 1 200px', '& .MuiInputBase-root': { bgcolor: colores.tarjeta } }} />
									<Button variant="contained" disabled={!destino || Boolean(enviando)} onClick={() => revisar('reasignar')}>{enviando === 'reasignar' ? 'Revisando…' : 'Reasignar'}</Button>
									<Button variant="outlined" disabled={Boolean(enviando)} onClick={() => revisar('quitar')} title="Quitarle estas cuentas al gestor">{enviando === 'quitar' ? 'Revisando…' : 'Dejar sin gestor'}</Button>
								</Box>
							)}
						</Box>
					)}
					{filtradas.length === 0 ? <Typography sx={{ color: colores.texto2, py: 2 }}>{texto ? 'Ninguna cuenta coincide con lo que buscas.' : actual.clave ? 'Ninguna cuenta en este atajo.' : 'No tiene cuentas asignadas.'}</Typography> : (
						<>
							<Table size="small" aria-label="Cuentas asignadas" sx={{ '& td, & th': { fontSize: letra.apoyo, px: '8px', verticalAlign: 'top' }, tableLayout: 'fixed' }}>
								<TableHead><TableRow>{puedeMover && <TableCell sx={{ width: 44 }}><span style={{ position: 'absolute', clip: 'rect(0 0 0 0)' }}>Elegir</span></TableCell>}<TableCell>Cuenta</TableCell><TableCell sx={{ width: 164, ...SOLO_ANCHO }}>Última visita</TableCell><TableCell sx={{ width: 124, ...SOLO_ANCHO }}>Asignada</TableCell></TableRow></TableHead>
								<TableBody>
									{visibles.map((c) => {
										const si = elegidas.has(c.cuenta)
										const hoy = c.asignada?.slice(0, 10) === d.hoy
										const visita = (
											<>
												{c.color ? <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, color: colores.tinta }}><Punto color={c.color} lado={8} />{SEMAFORO[c.color].texto}</Box> : 'Sin dato'}
												{c.ultima_visita && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, ...tnum }}>{fecha(c.ultima_visita)}{c.visitada_despues ? ', ya asignada' : ''}</Typography>}
											</>
										)
										const asignada = (
											<>
												{hoy ? <Box component="span" sx={{ color: colores.aviso, fontWeight: 500 }}>Hoy, {c.asignada.slice(11, 16)}</Box> : fecha(c.asignada) || 'Sin fecha'}
												{!hoy && c.sin_tocar !== null && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{c.sin_tocar === 0 ? 'tocada hoy' : `${plural(c.sin_tocar, 'día', 'días')} sin tocar`}</Typography>}
											</>
										)
										return (
											<TableRow key={c.cuenta} selected={si}>
												{puedeMover && <TableCell sx={{ pr: '0 !important' }}><Checkbox size="small" sx={{ p: 0.5, mt: -0.5 }} checked={si} onChange={() => marcar([c], !si)} inputProps={{ 'aria-label': `Seleccionar la cuenta ${c.cuenta}` }} /></TableCell>}
												<TableCell sx={{ overflowWrap: 'anywhere' }}>
													<Box component="span" sx={{ fontWeight: 500, color: colores.tinta, ...tnum }}>{c.cuenta}</Box> <EnlaceFicha cuenta={c.cuenta} sx={{ ml: 0.5 }} />
													<Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>{donde(c)}</Typography>
													{todos && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{gente.get(c.id_usuario)?.nombre}</Typography>}
													{!c.en_app && <Typography sx={{ fontSize: letra.nota, color: colores.aviso }}>Sin adeudo en el último corte</Typography>}
													<Box sx={{ display: { xs: 'grid', sm: 'none' }, gridTemplateColumns: '1fr 1fr', gap: 1, mt: 0.5, ...tnum }}><Box>{visita}</Box><Box>Asignada: {asignada}</Box></Box>
												</TableCell>
												<TableCell sx={SOLO_ANCHO}>{visita}</TableCell>
												<TableCell sx={{ ...tnum, ...SOLO_ANCHO }}>{asignada}</TableCell>
											</TableRow>
										)
									})}
								</TableBody>
							</Table>
							<Paginas pagina={enPagina} porPagina={POR_PAGINA} total={filtradas.length} que="cuentas" onPagina={(p) => irA({ pagina: p > 1 ? p : null })} />
						</>
					)}
				</Box>
			)}
		</PanelLateral>
	)
}
PanelGestor.propTypes = {
	ctx: PropTypes.object.isRequired, idGestor: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired, dias: PropTypes.number, sinTocar: PropTypes.number.isRequired, atajo: PropTypes.string, pagina: PropTypes.number.isRequired,
	onUrl: PropTypes.func.isRequired, opciones: PropTypes.object, puede: PropTypes.func.isRequired, onCambio: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired,
}

export default PanelGestor

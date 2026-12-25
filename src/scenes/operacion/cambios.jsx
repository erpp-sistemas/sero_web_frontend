// S05-H5.13-e Cambios de evidencia (desde 2026-12-10 en Administracion › Auditoría de evidencia, pestaña "Cambios").
// docs/sprints/S05-H5.13-H5.12-plan.md (1.5). Fotos y ubicaciones cambiadas desde la web: se aplican al guardar y aquí
// se revisan, con marcas que no bloquean (ubicación movida más de 500 m, más de 20 cambios de una persona en un día,
// cambio hecho más de 14 días después de la visita). Un clic abre el cambio en un panel (PanelCambio). Fotos con operacion_fotos.read, ubicaciones con
// operacion_ubicacion.read; exportar con operacion.export (el Excel lo arma el navegador).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Box, Button, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { colores, fuentes, letra } from '../../tema/nombres'
import { Pill, Tarjeta } from '../../components/piezas'
import { compacta, filaSolida, tablaAlFinal } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionCambiosRequest } from '../../api/operacion'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { cuandoTexto, numero } from './componentes/utilidades'
import PanelCambio from './componentes/PanelCambio'

const dos = (n) => String(n).padStart(2, '0')
const fechaLocal = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const atajos = () => {
	const hoy = new Date()
	const hace = (dias) => fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias))
	return [
		{ clave: '7', texto: 'Últimos 7 días', desde: hace(6), hasta: fechaLocal(hoy) },
		{ clave: 'mes', texto: 'Este mes', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: fechaLocal(hoy) },
		{ clave: 'anterior', texto: 'Mes anterior', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)), hasta: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 0)) },
	]
}
// 2026-12-10: nombres que no se confunden (ver AYUDA_TIPOS).
const TIPOS = [{ clave: '', texto: 'Todo' }, { clave: 'foto', texto: 'Fotos de la visita' }, { clave: 'ubicacion', texto: 'Ubicación de la visita' }, { clave: 'posicion', texto: 'Posición del predio' }]
const AYUDA_TIPOS = 'La ubicación de la visita es dónde estaba el gestor al registrarla; la posición del predio es dónde está la casa (la que ve la app).'
// S05-H5.14: las posiciones de predios agregan los orígenes sugerencia, corrección desde una visita y fuera de la web.
const ORIGENES = [{ clave: '', texto: 'Todos' }, { clave: 'individual', texto: 'Individual' }, { clave: 'carga', texto: 'Carga masiva' }, { clave: 'copia', texto: 'Fachada de otra visita' }, { clave: 'deshacer', texto: 'Deshacer' }, { clave: 'sugerencia', texto: 'Sugerencia', tipo: 'posicion' }, { clave: 'visita', texto: 'Desde una visita', tipo: 'posicion' }, { clave: 'externo', texto: 'Fuera de la web', tipo: 'posicion' }]
const TEXTO_ORIGEN = { individual: 'Individual', carga: 'Carga masiva', copia: 'Fachada de otra visita', deshacer: 'Deshacer', sugerencia: 'Posición sugerida', visita: 'Desde una visita', externo: 'Fuera de la web' }
const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

const estadoDe = (c) => {
	if (c.deshecho) return { tipo: 'neutro', texto: 'Deshecho' }
	if (c.estado === 'aplicada' || c.estado === 'aprobada') return { tipo: 'exito', texto: 'Aplicado' }
	if (c.estado === 'pendiente') return { tipo: 'advertencia', texto: 'Sin aplicar' }
	if (c.estado === 'descartada') return { tipo: 'neutro', texto: 'Descartado' }
	return { tipo: 'error', texto: 'Rechazado' }
}

const Grupo = ({ etiqueta, children }) => (
	<Box role="group" aria-label={etiqueta} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
		<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3, fontWeight: 500, mr: 0.5 }}>{etiqueta}</Typography>
		{children}
	</Box>
)
Grupo.propTypes = { etiqueta: PropTypes.string, children: PropTypes.node }

// Panel de cambios (Administracion › Auditoría de evidencia, pestaña "Cambios"). Antes era la pantalla /operacion/cambios.
export const PanelCambios = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null), [plaza, servicio, proceso])
	const accesos = useMemo(atajos, [])
	const [busqueda, setBusqueda] = useSearchParams()
	const filtros = {
		desde: busqueda.get('desde') || accesos[0].desde,
		hasta: busqueda.get('hasta') || accesos[0].hasta,
		persona: busqueda.get('persona') || '',
		tipo: busqueda.get('tipo') || '',
		origen: busqueda.get('origen') || '',
		revisar: busqueda.get('revisar') === '1',
	}
	const clave = contexto ? JSON.stringify([contexto, filtros]) : ''
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState(null)
	const [exportando, setExportando] = useState(false)
	const puedeVer = puede('auditoria_evidencia', 'read')

	const cambiar = (cambios) => {
		const siguiente = { ...filtros, ...cambios }
		const p = { ...(busqueda.get('vista') ? { vista: busqueda.get('vista') } : {}), desde: siguiente.desde, hasta: siguiente.hasta }
		if (siguiente.persona) p.persona = siguiente.persona
		if (siguiente.tipo) p.tipo = siguiente.tipo
		if (siguiente.origen) p.origen = siguiente.origen
		if (siguiente.revisar) p.revisar = '1'
		setBusqueda(p, { replace: true })
	}

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		setError(null)
		try {
			const { data } = await operacionCambiosRequest(contexto, filtros)
			if (vigente.current === pedida) setDatos({ clave: pedida, data })
		} catch (e) {
			if (vigente.current === pedida) setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudieron cargar los cambios.') })
		}
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	const d = datos?.clave === clave ? datos.data : null

	// El cambio abierto vive en la dirección (?panel=tipo-id). Si al actualizar ya no cumple el filtro, el panel sigue abierto.
	const panel = busqueda.get('panel') ?? ''
	const abrirPanel = (cual) => setBusqueda((previa) => {
		const p = new URLSearchParams(previa)
		if (cual) p.set('panel', cual)
		else p.delete('panel')
		return p
	}, { replace: true })
	const ultimo = useRef(null)
	const elegido = d?.cambios.find((c) => `${c.tipo}-${c.id}` === panel)
	if (elegido) ultimo.current = elegido
	const abierto = panel && ultimo.current && `${ultimo.current.tipo}-${ultimo.current.id}` === panel ? ultimo.current : null

	const exportar = async () => {
		setExportando(true)
		try {
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Cambios')
			hoja.columns = [
				{ header: 'Cuándo', key: 'cuando', width: 20 }, { header: 'Quién', key: 'hecho_por', width: 28 }, { header: 'Tipo', key: 'tipo', width: 10 },
				{ header: 'Qué cambió', key: 'que', width: 36 }, { header: 'Gestor', key: 'gestor', width: 28 }, { header: 'Cuenta', key: 'cuenta', width: 16 },
				{ header: 'Visita', key: 'fecha_gestion', width: 20 }, { header: 'Motivo', key: 'motivo', width: 30 }, { header: 'Comentario', key: 'comentario', width: 40 },
				{ header: 'Origen', key: 'origen_texto', width: 14 }, { header: 'Carga', key: 'id_lote', width: 8 }, { header: 'Estado', key: 'estado_texto', width: 12 },
				{ header: 'Metros', key: 'metros', width: 10 }, { header: 'Para revisar', key: 'marcas_texto', width: 50 },
			]
			d.cambios.forEach((c) => hoja.addRow({
				...c, origen_texto: TEXTO_ORIGEN[c.origen] ?? c.origen, estado_texto: estadoDe(c).texto, marcas_texto: c.marcas.map((m) => m.texto).join(' · '),
			}))
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = `cambios-recientes-${filtros.desde}-a-${filtros.hasta}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} finally {
			setExportando(false)
		}
	}

	const acciones = (
		<>
			{puede('auditoria_evidencia', 'export') && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={!d || !d.cambios.length || exportando}>{exportando ? 'Exportando…' : 'Exportar'}</Button>
			)}
		</>
	)

	const atajo = accesos.find((a) => a.desde === filtros.desde && a.hasta === filtros.hasta)?.clave ?? null
	const barraFiltros = (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				<Grupo etiqueta="Fechas">
					{accesos.map((a) => <Pill key={a.clave} activo={atajo === a.clave} texto={a.texto} onClick={() => cambiar({ desde: a.desde, hasta: a.hasta })} />)}
					<TextField type="date" size="small" label="Desde" value={filtros.desde} onChange={(e) => e.target.value && cambiar({ desde: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ width: 150 }} />
					<TextField type="date" size="small" label="Hasta" value={filtros.hasta} onChange={(e) => e.target.value && cambiar({ hasta: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ width: 150 }} />
				</Grupo>
				<TextField select size="small" label="Persona" value={filtros.persona} onChange={(e) => cambiar({ persona: e.target.value })} sx={{ minWidth: 220 }} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}>
					<MenuItem value="">Todas</MenuItem>
					{(d?.personas ?? []).map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
				</TextField>
			</Box>
			<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
				{(d?.tipos?.length ?? 0) > 1 && (
					<Grupo etiqueta="Tipo">
						{TIPOS.filter((t) => !t.clave || (d?.tipos ?? []).includes(t.clave)).map((t) => <Pill key={t.clave} activo={filtros.tipo === t.clave} texto={t.texto} onClick={() => cambiar({ tipo: t.clave })} />)}
					</Grupo>
				)}
				<Grupo etiqueta="Origen">
					{ORIGENES.filter((o) => !o.tipo || (d?.tipos ?? []).includes(o.tipo)).map((o) => <Pill key={o.clave} activo={filtros.origen === o.clave} texto={o.texto} onClick={() => cambiar({ origen: o.clave })} />)}
				</Grupo>
				<Pill activo={filtros.revisar} texto={`Solo para revisar${d ? ` (${numero(d.para_revisar)})` : ''}`} onClick={() => cambiar({ revisar: !filtros.revisar })} />
			</Box>
		</Box>
	)

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={5} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a la auditoría de evidencia" descripcion="Pide a un administrador el permiso “Administracion › Auditoría de evidencia”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else if (error) {
		contenido = (
			<Tarjeta aria-label="Lista de cambios">
				{barraFiltros}
				<EstadoPantalla
					dentro
					icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
					titulo={error.status === 409 ? 'Operación aún no está disponible en esta plaza' : error.status === 400 ? 'Revisa las fechas' : 'No se pudieron cargar los cambios'}
					descripcion={error.mensaje}
					accion={error.status >= 500 || error.status === 0 ? <Button variant="outlined" onClick={cargar}>Reintentar</Button> : null}
				/>
			</Tarjeta>
		)
	} else if (!d) contenido = <Tarjeta aria-label="Lista de cambios">{barraFiltros}<EsqueletoTabla dentro columnas={5} /></Tarjeta>
	else if (d.cambios.length === 0) {
		contenido = (
			<Tarjeta aria-label="Lista de cambios">
				{barraFiltros}
				<EstadoPantalla dentro icono={HistoryOutlinedIcon} titulo={filtros.revisar ? 'Nada para revisar' : 'No hay cambios en estas fechas'} descripcion={filtros.revisar ? 'Ningún cambio tiene marcas en este filtro.' : 'Cuando alguien cambie una foto, una ubicación o la posición de un predio, aparecerá aquí.'} />
			</Tarjeta>
		)
	} else {
		contenido = (
			<Tarjeta aria-label="Lista de cambios">
				{barraFiltros}
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>
					{numero(d.total)} {d.total === 1 ? 'cambio' : 'cambios'} · {numero(d.para_revisar)} para revisar{d.truncado ? ' · se muestran los 2,000 más recientes: acota las fechas' : ''}.
					{' '}Marcas: movida más de {numero(d.umbrales.metros)} m, más de {numero(d.umbrales.cambios_dia)} cambios de una persona en un día, hecho más de {numero(d.umbrales.dias)} días después de la visita. No bloquean.
				</Typography>
				<TableContainer sx={{ ...tablaAlFinal, maxHeight: '70vh' }}>
					{/* Revisión UX 2026-12 (#4): 5 columnas (dos datos en cada una) para que quepa a 1024 px sin desplazar de lado. */}
					<Table size="small" stickyHeader aria-label="Cambios recientes" sx={{ minWidth: 680, ...compacta }}>
						<TableHead>
							<TableRow>
								<TableCell>Cuándo · quién</TableCell><TableCell>Gestor · cuenta</TableCell><TableCell>Qué cambió</TableCell>
								<TableCell>Motivo · origen</TableCell><TableCell>Estado</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{d.cambios.map((c) => {
								const estado = estadoDe(c)
								return (
									<TableRow
										key={`${c.tipo}-${c.id}`}
										hover
										sx={{ ...filaSolida, cursor: 'pointer' }}
										onClick={() => abrirPanel(`${c.tipo}-${c.id}`)}
									>
										<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>
											<Tooltip title={`${c.cuando.slice(0, 10)} ${c.cuando.slice(11, 19)} (hora de México)`}><span>{cuandoTexto(c.cuando)}</span></Tooltip>
											<Box sx={{ color: colores.texto2, whiteSpace: 'normal' }}>{c.hecho_por ?? '—'}</Box>
										</TableCell>
										<TableCell>
											<Box sx={{ minWidth: 0 }}>{c.tipo === 'posicion' ? 'Posición del predio' : c.gestor ?? '—'}</Box>
											<Box sx={{ ...mono, color: colores.texto2, whiteSpace: 'nowrap' }}>{c.cuenta}</Box>
											{c.tipo !== 'posicion' && <Box sx={{ fontSize: letra.nota, color: colores.texto3, whiteSpace: 'nowrap' }}>visita {c.tipo === 'foto' ? cuandoTexto(c.fecha_gestion).slice(0, 5) : cuandoTexto(c.fecha_gestion)}</Box>}
										</TableCell>
										<TableCell sx={{ minWidth: 160 }}>
											{c.que}
											{['posicion', 'ubicacion'].includes(c.tipo) && (c.antes || c.despues) && (
												<Box sx={{ ...mono, color: colores.texto3 }}>
													{c.antes ? `${c.antes.latitud.toFixed(6)}, ${c.antes.longitud.toFixed(6)}` : (c.tipo === 'ubicacion' ? 'sin ubicación' : 'sin posición')} →{' '}<wbr />{c.despues ? `${c.despues.latitud.toFixed(6)}, ${c.despues.longitud.toFixed(6)}` : (c.tipo === 'ubicacion' ? 'sin ubicación' : 'sin posición')}
												</Box>
											)}
										</TableCell>
										<TableCell sx={{ maxWidth: 220 }}>
											{c.motivo ?? '—'}
											{c.comentario && <Box sx={{ color: colores.texto3, fontSize: letra.nota, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.comentario}>“{c.comentario}”</Box>}
											<Box sx={{ color: colores.texto3, fontSize: letra.nota }}>{TEXTO_ORIGEN[c.origen] ?? c.origen}{c.id_lote ? ` · #${c.id_lote}` : ''}</Box>
										</TableCell>
										<TableCell>
											<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
												<ChipEstado tipo={estado.tipo}>{estado.texto}</ChipEstado>
												{c.marcas.map((m) => <ChipEstado key={m.tipo} tipo="advertencia">{m.texto}</ChipEstado>)}
											</Box>
										</TableCell>
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</TableContainer>
			</Tarjeta>
		)
	}

	return (
		<>
			<Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', mb: 2, flexWrap: 'wrap' }}>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, flex: 1, minWidth: 280 }}>
					Fotos de la visita, ubicaciones de la visita y posiciones de predios cambiadas desde la web. Se aplican al guardar; aquí se revisan. {AYUDA_TIPOS}
				</Typography>
				{puedeVer && acciones}
			</Box>
			{contenido}
			{abierto && contexto && (
				<PanelCambio key={panel} cambio={abierto} estado={estadoDe(abierto)} contexto={contexto} motivosDeshacer={datos?.data.motivos_deshacer ?? []} onCerrar={() => abrirPanel('')} onCambio={cargar} />
			)}
		</>
	)
}

// La ruta vieja /operacion/cambios lleva a la Auditoría de evidencia (con sus filtros); ahí se ve "sin permiso" si no lo tiene.
const RedirigirCambios = () => {
	const [busqueda] = useSearchParams()
	return <Navigate to={`/administracion/auditoria-evidencia?vista=cambios${busqueda.toString() ? `&${busqueda.toString()}` : ''}`} replace />
}

export default RedirigirCambios

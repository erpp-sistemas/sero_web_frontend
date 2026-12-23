// Revisión UX 2026-12: el Control de ubicaciones vive ahora en Administración › Auditoría de evidencia (pestaña
// "Control de ubicaciones", permiso auditoria_evidencia). La ruta vieja /operacion/ubicaciones/control redirige ahí.
// S05-H5.9 Control de ubicaciones (antes /operacion/ubicaciones/control?desde&hasta). Plan:
// docs/sprints/S05-H5.9-ubicacion-gestiones-plan.md (2.6). Correcciones de ubicación del periodo por gestor, motivo,
// quién las hizo y fuente, con alertas para detectar abusos (S05-H5.13: aplicadas y deshechas, sin aprobación). Permiso operacion_ubicacion.read;
// exportar con operacion_ubicacion.export.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, ButtonBase, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import { colores, esquinas, fuentes, letra, pesoLetra } from '../../tema/nombres'
import useMisPermisos from '../../hooks/useMisPermisos'
import useContexto from '../../hooks/useContexto'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { operacionReporteUbicacionRequest } from '../../api/operacion'
import { ChipEstado, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import { distanciaTexto, numero, textoCorreccion } from './componentes/utilidades'

const dos = (n) => String(n).padStart(2, '0')
const fechaLocal = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const fechaCompleta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '')
const atajos = () => {
	const hoy = new Date()
	return [
		{ clave: 'mes', texto: 'Este mes', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: fechaLocal(hoy) },
		{ clave: 'anterior', texto: 'Mes anterior', desde: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)), hasta: fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 0)) },
	]
}
// S05-H5.13: las correcciones se aplican al guardar; una deshecha deja de valer (queda en el historial).
const estadoDe = (c) => {
	if (c.deshecha) return { tipo: 'neutro', texto: 'Deshecha' }
	if (c.aplicada) return { tipo: 'exito', texto: 'Aplicada' }
	if (c.estado === 'pendiente') return { tipo: 'advertencia', texto: 'Sin aplicar (modelo anterior)' }
	if (c.estado === 'descartada') return { tipo: 'neutro', texto: 'Descartada' }
	return { tipo: 'error', texto: 'Rechazada' }
}
const punto = (lat, lon) => (lat && lon ? `${lat.toFixed(6)}, ${lon.toFixed(6)}` : 'sin ubicación')
const celdaNumero = { textAlign: 'right', fontFeatureSettings: '"tnum"', whiteSpace: 'nowrap' }
const compacta = { '& td, & th': { height: 32, py: '6px', px: '12px', fontSize: letra.apoyo } }
const mono = { fontFamily: fuentes.mono, fontSize: letra.nota }

const Pill = ({ activo, texto, onClick }) => (
	<ButtonBase onClick={onClick} aria-pressed={activo} sx={{ height: 32, px: 1.5, borderRadius: esquinas.pildora, fontSize: letra.apoyo, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2 }}>
		{texto}
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, texto: PropTypes.string, onClick: PropTypes.func }

const TablaGrupo = ({ titulo, filas, conVisitas = false }) => (
	<Box component="section" sx={{ minWidth: 0 }}>
		<Typography variant="h3" component="h3" sx={{ color: colores.tinta, mb: 1 }}>{titulo}</Typography>
		{filas.length === 0 ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Sin correcciones.</Typography> : (
			<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
				<Table size="small" aria-label={titulo} sx={compacta}>
					<TableHead>
						<TableRow>
							<TableCell>{titulo.replace('Por ', '').replace(/^./, (c) => c.toUpperCase())}</TableCell>
							{conVisitas && <TableCell sx={celdaNumero}>Visitas</TableCell>}
							<TableCell sx={celdaNumero}>Correcciones</TableCell>
							<TableCell sx={celdaNumero}>Aplicadas</TableCell>
							{conVisitas && <TableCell sx={celdaNumero}>% corregidas</TableCell>}
							<TableCell sx={celdaNumero}>Deshechas</TableCell>
							<TableCell sx={celdaNumero}>Con domicilio</TableCell>
							<TableCell sx={celdaNumero}>De lejos a junto al domicilio</TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{filas.map((f) => (
							<TableRow key={String(f.clave)} hover>
								<TableCell sx={{ fontWeight: 500 }}>{f.nombre}</TableCell>
								{conVisitas && <TableCell sx={celdaNumero}>{numero(f.visitas)}</TableCell>}
								<TableCell sx={celdaNumero}>{numero(f.total)}</TableCell>
								<TableCell sx={celdaNumero}>{numero(f.aplicadas)}</TableCell>
								{conVisitas && <TableCell sx={{ ...celdaNumero, color: f.pct_corregidas > 10 ? colores.aviso : colores.tinta }}>{f.pct_corregidas === null ? '—' : `${f.pct_corregidas}%`}</TableCell>}
								<TableCell sx={celdaNumero}>{numero(f.deshechas)}</TableCell>
								<TableCell sx={celdaNumero}>{numero(f.domicilio)}</TableCell>
								<TableCell sx={{ ...celdaNumero, color: f.de_lejos_a_cerca ? colores.aviso : colores.tinta }}>{numero(f.de_lejos_a_cerca)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</TableContainer>
		)}
	</Box>
)
TablaGrupo.propTypes = { titulo: PropTypes.string.isRequired, filas: PropTypes.array.isRequired, conVisitas: PropTypes.bool }

export const PanelUbicaciones = () => {
	const navigate = useNavigate()
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio, proceso } = useContexto()
	const contexto = useMemo(() => (plaza && servicio && proceso ? { idPlaza: plaza.id_plaza, idServicio: servicio.id_servicio, idProceso: proceso.id_proceso } : null), [plaza, servicio, proceso])
	const accesos = useMemo(atajos, [])
	const [busqueda, setBusqueda] = useSearchParams()
	const desde = busqueda.get('desde') || accesos[0].desde
	const hasta = busqueda.get('hasta') || accesos[0].hasta
	const clave = contexto ? `${contexto.idPlaza}-${contexto.idServicio}-${contexto.idProceso}-${desde}-${hasta}` : ''
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState(null)
	const [exportando, setExportando] = useState(false)
	const puedeVer = puede('auditoria_evidencia', 'read')

	const cargar = useCallback(async () => {
		if (!contexto) return
		const pedida = clave
		setError(null)
		try {
			const { data } = await operacionReporteUbicacionRequest(contexto, desde, hasta)
			if (vigente.current === pedida) setDatos({ clave: pedida, data })
		} catch (e) {
			if (vigente.current === pedida) setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo cargar el reporte.') })
		}
	}, [contexto, clave, desde, hasta])

	useEffect(() => {
		if (cargandoPermisos || !puedeVer || !contexto) return
		cargar()
	}, [clave, cargandoPermisos, puedeVer]) // eslint-disable-line react-hooks/exhaustive-deps

	const d = datos?.clave === clave ? datos.data : null

	const exportar = async () => {
		setExportando(true)
		try {
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Correcciones')
			hoja.columns = [
				{ header: 'Id', key: 'id', width: 8 }, { header: 'Cuenta', key: 'cuenta', width: 16 }, { header: 'Visita', key: 'fecha_gestion', width: 20 },
				{ header: 'Gestor', key: 'gestor', width: 30 }, { header: 'Acción', key: 'accion', width: 10 }, { header: 'Motivo', key: 'motivo_texto', width: 26 },
				{ header: 'Descripción', key: 'descripcion', width: 30 }, { header: 'Fuente', key: 'fuente_texto', width: 22 },
				{ header: 'Latitud original', key: 'latitud_original', width: 14 }, { header: 'Longitud original', key: 'longitud_original', width: 14 },
				{ header: 'Latitud nueva', key: 'latitud', width: 14 }, { header: 'Longitud nueva', key: 'longitud', width: 14 },
				{ header: 'Metros desde la original', key: 'metros_desde_original', width: 12 }, { header: 'Metros al domicilio', key: 'metros_al_domicilio', width: 12 },
				{ header: 'Comentario', key: 'comentario', width: 40 }, { header: 'Hizo', key: 'hecho_por', width: 28 }, { header: 'Aplicada', key: 'cuando', width: 20 },
				{ header: 'Estado', key: 'estado_texto', width: 14 },
			]
			d.detalle.forEach((f) => hoja.addRow({ ...f, cuando: f.aplicado_en ?? f.creado_en, estado_texto: estadoDe(f).texto }))
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = `control-ubicaciones-${desde}-a-${hasta}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} finally {
			setExportando(false)
		}
	}

	const acciones = puede('auditoria_evidencia', 'export') ? (
		<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={!d || exportando}>{exportando ? 'Exportando…' : 'Exportar'}</Button>
	) : null

	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={7} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso al control de ubicaciones" descripcion="Pide a un administrador el permiso “Auditoría de evidencia · Ver”." />
	else if (!contexto) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza, servicio y proceso" descripcion="Usa el selector de la barra superior." />
	else if (error) {
		contenido = (
			<EstadoPantalla
				icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
				titulo={error.status === 409 ? 'Operación aún no está disponible en esta plaza' : error.status === 400 ? 'Revisa el periodo' : 'No se pudo cargar el reporte'}
				descripcion={error.mensaje}
				accion={error.status >= 500 || error.status === 0 ? <Button variant="outlined" onClick={cargar}>Reintentar</Button> : null}
			/>
		)
	} else if (!d) {
		contenido = (
			<>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 4, mb: 4 }}>
					{[0, 1, 2, 3].map((i) => <Box key={i}><Skeleton width={90} sx={{ fontSize: letra.cifraMayor }} /><Skeleton width="70%" /></Box>)}
				</Box>
				<EsqueletoTabla columnas={7} />
			</>
		)
	}
	else if (d.totales.correcciones === 0 && d.totales.restauradas === 0) {
		contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Sin correcciones de ubicación en este periodo" descripcion="Cuando alguien corrija la ubicación de una visita, aparecerá aquí con quién la hizo." />
	} else {
		const t = d.totales
		contenido = (
			<>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' }, gap: 4, mb: 4 }}>
					{[
						[numero(t.correcciones), 'Correcciones', `${numero(t.aplicadas)} aplicadas · ${numero(t.deshechas)} deshechas`],
						[numero(t.restauradas), 'Vueltas a la original', 'aplicadas'],
						[t.mediana_metros === null ? '—' : distanciaTexto(t.mediana_metros).replace('≈ ', ''), 'Movimiento típico', 'mediana entre la original y la nueva'],
						[t.maximo_metros === null ? '—' : distanciaTexto(t.maximo_metros).replace('≈ ', ''), 'Movimiento máximo', ''],
					].map(([v, e, x]) => (
						<Box key={e}>
							<Typography sx={{ fontSize: letra.cifraMayor, fontWeight: pesoLetra.titulo, lineHeight: 1.03, letterSpacing: '-0.02em', color: colores.tinta, fontFeatureSettings: '"tnum"' }}>{v}</Typography>
							<Typography sx={{ color: colores.texto2, mt: 1 }}>{e}</Typography>
							{x && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{x}</Typography>}
						</Box>
					))}
				</Box>
				<Box component="section" aria-labelledby="titulo-alertas" sx={{ mb: 4 }}>
					<Typography id="titulo-alertas" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>Para revisar</Typography>
					{d.alertas.length === 0 ? <Typography sx={{ color: colores.texto2 }}>Nada fuera de lo normal en este periodo.</Typography> : d.alertas.map((a) => (
						<Alert key={a.texto} severity="warning" sx={{ mb: 1 }}>{a.texto}</Alert>
					))}
				</Box>
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 4, mb: 4 }}>
					<Box sx={{ gridColumn: { lg: '1 / -1' } }}><TablaGrupo titulo="Por gestor" filas={d.por_gestor} conVisitas /></Box>
					<TablaGrupo titulo="Por motivo" filas={d.por_motivo} />
					<TablaGrupo titulo="Por fuente" filas={d.por_fuente} />
					<TablaGrupo titulo="Por quien la hizo" filas={d.por_quien_pidio} />
				</Box>
				<Box component="section" aria-labelledby="titulo-detalle">
					<Typography id="titulo-detalle" variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>Correcciones</Typography>
					<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
						<Table size="small" aria-label="Correcciones del periodo" sx={{ minWidth: 680, ...compacta }}>
							<TableHead>
								<TableRow>
									<TableCell>Visita</TableCell><TableCell>Cuenta</TableCell><TableCell>Gestor</TableCell><TableCell>Corrección</TableCell>
									<TableCell>Hizo</TableCell><TableCell>Cuándo</TableCell><TableCell>Estado</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{d.detalle.map((c) => (
									<TableRow key={c.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/operacion/gestor/${c.id_gestor}?fecha=${c.fecha_gestion.slice(0, 10)}`)}>
										<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fechaCompleta(c.fecha_gestion)} {c.fecha_gestion.slice(11, 16)}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{c.cuenta}</TableCell>
										<TableCell>{c.gestor ?? '—'}</TableCell>
										<TableCell sx={{ minWidth: 200 }}>
											{textoCorreccion(c)}
											<Box sx={{ ...mono, color: colores.texto3 }}>Original: {punto(c.latitud_original, c.longitud_original)}</Box>
											{c.accion === 'corregir' && <Box sx={{ ...mono, color: colores.texto3 }}>Corregida: {punto(c.latitud, c.longitud)}</Box>}
											{c.asistencia && <ChipEstado tipo="advertencia">Cuenta para el reporte de asistencia</ChipEstado>}
										</TableCell>
										<TableCell>{c.hecho_por ?? '—'}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{fechaCompleta(c.aplicado_en ?? c.creado_en)} {(c.aplicado_en ?? c.creado_en ?? '').slice(11, 16)}</TableCell>
										<TableCell><ChipEstado tipo={estadoDe(c).tipo}>{estadoDe(c).texto}</ChipEstado></TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</TableContainer>
				</Box>
			</>
		)
	}

	return (
		<>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
				Quién corrige la ubicación de las visitas, de quién, por qué y cuánto la mueve. Sirve para detectar abusos.
			</Typography>
			{puedeVer && contexto && (
				<Box role="group" aria-label="Periodo" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 4 }}>
					{accesos.map((a) => <Pill key={a.clave} activo={a.desde === desde && a.hasta === hasta} texto={a.texto} onClick={() => setBusqueda({ vista: 'ubicaciones', desde: a.desde, hasta: a.hasta }, { replace: true })} />)}
					<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto3, ml: 1, flex: 1 }}>{fechaCompleta(desde)} – {fechaCompleta(hasta)} · por fecha de la visita</Typography>
					{acciones}
				</Box>
			)}
			{contenido}
		</>
	)
}

// La ruta vieja lleva a la pestaña nueva con el mismo periodo (o a "sin permiso" ahí mismo).
const RedirigirControl = () => {
	const [busqueda] = useSearchParams()
	const p = new URLSearchParams({ vista: 'ubicaciones' })
	for (const k of ['desde', 'hasta']) if (busqueda.get(k)) p.set(k, busqueda.get(k))
	return <Navigate to={`/administracion/auditoria-evidencia?${p.toString()}`} replace />
}

export default RedirigirControl

// S05-H5.14-d Posiciones de predios › Carga masiva. Plantilla completa: se descarga aquí mismo (ajustes del 2026-12-10).
// S05-H5.18-c: la plantilla trae columnas verdes para llenar (Latitud nueva, Longitud nueva, Usar sugerencia, Motivo, Comentario)
// y grises de referencia; la vista previa dice por fila qué se hará.
// Subir Excel o CSV → vista previa (válidas, con error, sin cambio, más
// de 500 m; vence a las 24 h) → aplicar las válidas (las que cambiaron desde la vista previa se saltan) → deshacer carga
// (solo las cuentas cuyo cambio sigue siendo el más reciente). También lista los lotes de "usar sugerencia en varias".
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import {
	Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Table, TableBody, TableCell,
	TableContainer, TableHead, TablePagination, TableRow, TextField, Typography,
} from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import {
	posicionesAplicarCargaRequest, posicionesPlantillaRequest, posicionesCargaRequest, posicionesCargasRequest, posicionesDeshacerCargaRequest, posicionesSubirCargaRequest,
} from '../../../api/posiciones'
import { Campo, ChipEstado, EsqueletoTabla } from '../../usuarios/componentes/comunes'
import { compacta, coordenadas, cuando, metrosTexto, mono } from './comun'

const MAX_MB = 15
const numero = (n) => (n === null || n === undefined ? '—' : new Intl.NumberFormat('es-MX').format(n))
const ESTADO_FILA = {
	valida: { tipo: 'info', texto: 'Válida' },
	error: { tipo: 'error', texto: 'Con error' },
	sin_cambio: { tipo: 'neutro', texto: 'Sin cambio' },
	aplicada: { tipo: 'exito', texto: 'Aplicada' },
	saltada: { tipo: 'advertencia', texto: 'Saltada' },
	deshecha: { tipo: 'neutro', texto: 'Deshecha' },
	no_deshecha: { tipo: 'advertencia', texto: 'No deshecha' },
}
const ESTADO_CARGA = {
	vista_previa: { tipo: 'info', texto: 'Vista previa' },
	aplicada: { tipo: 'exito', texto: 'Aplicada' },
	vencida: { tipo: 'neutro', texto: 'Vencida' },
	deshecha: { tipo: 'neutro', texto: 'Deshecha' },
	deshecha_parcial: { tipo: 'advertencia', texto: 'Deshecha en parte' },
}
const FILTROS = [
	{ clave: '', texto: 'Todas' }, { clave: 'valida', texto: 'Válidas' }, { clave: 'error', texto: 'Con error' }, { clave: 'sin_cambio', texto: 'Sin cambio' },
	{ clave: 'mas_de_500', texto: 'Más de 500 m' }, { clave: 'aplicada', texto: 'Aplicadas' }, { clave: 'saltada', texto: 'Saltadas' }, { clave: 'no_deshecha', texto: 'No deshechas' },
]

const Pill = ({ activo, texto, onClick }) => (
	<ButtonBase onClick={onClick} aria-pressed={activo} sx={{ height: 32, px: 1.5, borderRadius: esquinas.pildora, fontSize: letra.apoyo, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2 }}>
		{texto}
	</ButtonBase>
)
Pill.propTypes = { activo: PropTypes.bool, texto: PropTypes.string, onClick: PropTypes.func }

const DialogoDeshacerCarga = ({ carga, contexto, onCerrar, onHecho }) => {
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setComentario(''); setError('') }, [carga])
	if (!carga) return null
	const enviar = async () => {
		setEnviando(true)
		setError('')
		try {
			const { data } = await posicionesDeshacerCargaRequest(contexto, carga.id, comentario.trim() || undefined)
			onHecho(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo deshacer la carga.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-deshacer-carga">
			<DialogTitle id="titulo-deshacer-carga">Deshacer la carga {carga.id}</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 2 }}>
					Vuelven a su posición anterior las {numero(carga.aplicadas)} cuentas de esta carga, salvo las que tuvieron cambios después (esas se saltan y se listan). Los cambios originales se quedan en el historial.
				</Typography>
				<Campo id="deshacer-carga-comentario" etiqueta="Comentario (opcional)">
					<TextField id="deshacer-carga-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
				</Campo>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Deshaciendo…' : 'Deshacer carga'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoDeshacerCarga.propTypes = { carga: PropTypes.object, contexto: PropTypes.object, onCerrar: PropTypes.func, onHecho: PropTypes.func }

const DetalleCarga = ({ idCarga, contexto, puedeCargar, puedeDeshacer, puedeExportar, onCambio, onCerrar, aviso }) => {
	const [filtro, setFiltro] = useState('')
	const [pagina, setPagina] = useState(1)
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [aplicando, setAplicando] = useState(false)
	const [mensaje, setMensaje] = useState(aviso ?? null)
	const [deshacer, setDeshacer] = useState(null)
	const [exportando, setExportando] = useState(false)
	const vigente = useRef('')

	const cargar = useCallback(async () => {
		const clave = `${idCarga}|${filtro}|${pagina}`
		vigente.current = clave
		setError('')
		try {
			const { data } = await posicionesCargaRequest(contexto, idCarga, {
				...(filtro === 'mas_de_500' ? { mas_de_500: '1' } : filtro ? { estado: filtro } : {}), pagina, por_pagina: 100,
			})
			if (vigente.current === clave) setDatos(data)
		} catch (e) {
			if (vigente.current === clave) setError(mensajeDeError(e, 'No se pudo cargar la carga.'))
		}
	}, [contexto, idCarga, filtro, pagina])
	useEffect(() => { cargar() }, [cargar])
	useEffect(() => { setMensaje(aviso ?? null) }, [aviso])

	const aplicar = async () => {
		setAplicando(true)
		setMensaje(null)
		try {
			const { data } = await posicionesAplicarCargaRequest(contexto, idCarga)
			setMensaje({ tipo: data.carga.saltadas ? 'warning' : 'success', texto: `Se aplicaron ${numero(data.carga.aplicadas)} posiciones.${data.carga.saltadas ? ` ${numero(data.por_estado.saltada ?? 0)} se saltaron porque su posición cambió después de la vista previa (filtro "Saltadas").` : ''} La app las mostrará a los gestores la próxima vez que descarguen sus cuentas.` })
			setFiltro('')
			setPagina(1)
			await cargar()
			onCambio()
		} catch (e) {
			setMensaje({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo aplicar la carga.') })
			cargar()
		} finally {
			setAplicando(false)
		}
	}

	const exportar = async () => {
		setExportando(true)
		try {
			const { data } = await posicionesCargaRequest(contexto, idCarga, { por_pagina: 60000 })
			const { default: ExcelJS } = await import('exceljs')
			const libro = new ExcelJS.Workbook()
			const hoja = libro.addWorksheet('Resultado')
			hoja.columns = [
				{ header: 'Fila', key: 'fila', width: 8 }, { header: 'Cuenta', key: 'cuenta', width: 16 }, { header: 'Latitud', key: 'latitud', width: 13 },
				{ header: 'Longitud', key: 'longitud', width: 13 }, { header: 'Latitud antes', key: 'latitud_vista', width: 13 }, { header: 'Longitud antes', key: 'longitud_vista', width: 13 },
				{ header: 'Metros', key: 'metros', width: 9 }, { header: 'Motivo', key: 'motivo_texto', width: 30 }, { header: 'Comentario', key: 'comentario', width: 30 },
				{ header: 'Estado', key: 'estado_texto', width: 14 }, { header: 'Detalle', key: 'error', width: 50 },
			]
			data.filas.forEach((f) => hoja.addRow({ ...f, estado_texto: ESTADO_FILA[f.estado]?.texto ?? f.estado }))
			hoja.getRow(1).font = { bold: true }
			const buffer = await libro.xlsx.writeBuffer()
			const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
			const a = document.createElement('a')
			a.href = url
			a.download = `carga-posiciones-${idCarga}.xlsx`
			a.click()
			URL.revokeObjectURL(url)
		} catch (e) {
			setMensaje({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo descargar el resultado.') })
		} finally {
			setExportando(false)
		}
	}

	if (error && !datos) return <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>}>{error}</Alert>
	if (!datos) return <EsqueletoTabla columnas={5} filas={6} />
	const c = datos.carga
	const est = ESTADO_CARGA[c.estado] ?? ESTADO_CARGA.vencida
	return (
		<Box component="section" aria-labelledby="titulo-detalle-carga" sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 3, mb: 4 }}>
			<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
				<Typography id="titulo-detalle-carga" component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>
					{c.origen === 'sugerencia' ? `Sugerencias aplicadas · lote ${c.id}` : `Carga ${c.id} · ${c.archivo ?? ''}`}
				</Typography>
				<ChipEstado tipo={est.tipo}>{est.texto}</ChipEstado>
				<Box sx={{ flex: 1 }} />
				<Button size="small" onClick={onCerrar}>Cerrar</Button>
			</Box>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2, fontFeatureSettings: '"tnum"' }}>
				{c.usuario} · {cuando(c.creado_en)} · {numero(c.filas)} filas: {numero(c.validas)} válidas, {numero(c.errores)} con error, {numero(c.sin_cambio)} sin cambio{c.mas_de_500 ? `, ${numero(c.mas_de_500)} se mueven más de 500 m` : ''}
				{c.aplicadas !== null && ` · aplicadas ${numero(c.aplicadas)}${c.saltadas ? `, saltadas ${numero(c.saltadas)}` : ''}`}
				{c.deshechas !== null && ` · deshechas ${numero(c.deshechas)}${c.no_deshechas ? `, no deshechas ${numero(c.no_deshechas)}` : ''}`}
			</Typography>
			{mensaje && <Alert severity={mensaje.tipo} onClose={() => setMensaje(null)} sx={{ mb: 2 }}>{mensaje.texto}</Alert>}
			{c.estado === 'vista_previa' && c.mas_de_500 > 0 && (
				<Alert severity="warning" sx={{ mb: 2 }}>{numero(c.mas_de_500)} {c.mas_de_500 === 1 ? 'cuenta se mueve' : 'cuentas se mueven'} más de 500 m de su posición actual. Revísalas con el filtro “Más de 500 m” antes de aplicar.</Alert>
			)}
			<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 1.5 }}>
				{FILTROS.filter((f) => !f.clave || f.clave === 'mas_de_500' ? true : (datos.por_estado[f.clave] ?? 0) > 0).map((f) => (
					<Pill key={f.clave} activo={filtro === f.clave} texto={f.clave && f.clave !== 'mas_de_500' ? `${f.texto} (${numero(datos.por_estado[f.clave] ?? 0)})` : f.texto} onClick={() => { setFiltro(f.clave); setPagina(1) }} />
				))}
				<Box sx={{ flex: 1 }} />
				{puedeExportar && <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={exportando}>{exportando ? 'Descargando…' : 'Descargar resultado'}</Button>}
				{c.estado === 'aplicada' && puedeDeshacer && <Button variant="outlined" onClick={() => setDeshacer(c)}>Deshacer carga</Button>}
				{c.estado === 'vista_previa' && puedeCargar && (
					<Button variant="contained" onClick={aplicar} disabled={aplicando || !c.validas}>{aplicando ? 'Aplicando…' : `Aplicar ${numero(c.validas)} ${c.validas === 1 ? 'válida' : 'válidas'}`}</Button>
				)}
			</Box>
			{datos.filas.length === 0 ? (
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>Ninguna fila con este filtro.</Typography>
			) : (
				<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, maxHeight: 520 }}>
					<Table size="small" stickyHeader aria-label="Filas de la carga" sx={compacta}>
						<TableHead>
							<TableRow>
								<TableCell align="right">Fila</TableCell>
								<TableCell>Cuenta</TableCell>
								<TableCell>Qué se hará</TableCell>
								<TableCell>Antes</TableCell>
								<TableCell>Nueva</TableCell>
								<TableCell align="right">Metros</TableCell>
								<TableCell>Motivo</TableCell>
								<TableCell>Estado</TableCell>
								<TableCell>Detalle</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{datos.filas.map((f) => {
								const e = ESTADO_FILA[f.estado] ?? ESTADO_FILA.error
								return (
									<TableRow key={f.fila} hover>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{f.fila}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{f.cuenta || '—'}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap', color: f.estado === 'sin_cambio' ? colores.texto3 : colores.tinta }}>{f.que_pasa}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{f.latitud_vista === null ? '—' : coordenadas(f.latitud_vista, f.longitud_vista)}</TableCell>
										<TableCell sx={{ ...mono, whiteSpace: 'nowrap' }}>{f.latitud === null ? '—' : coordenadas(f.latitud, f.longitud)}</TableCell>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"', color: f.mas_de_500 ? colores.aviso : undefined }}>{metrosTexto(f.metros)}</TableCell>
										<TableCell>{f.motivo_texto}</TableCell>
										<TableCell><ChipEstado tipo={e.tipo}>{e.texto}</ChipEstado></TableCell>
										<TableCell sx={{ maxWidth: 320 }}>{f.estado === 'sin_cambio' ? '' : f.error ?? ''}</TableCell>
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
					<TablePagination
						component="div" count={datos.total} page={pagina - 1} rowsPerPage={100} rowsPerPageOptions={[100]} onPageChange={(_, p) => setPagina(p + 1)}
						labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${numero(count)}`}
					/>
				</TableContainer>
			)}
			<DialogoDeshacerCarga
				carga={deshacer}
				contexto={contexto}
				onCerrar={() => setDeshacer(null)}
				onHecho={async (r) => {
					setDeshacer(null)
					setMensaje({ tipo: r.no_deshechas ? 'warning' : 'success', texto: `Se deshicieron ${numero(r.deshechas)} posiciones.${r.no_deshechas ? ` ${numero(r.no_deshechas)} no se deshicieron porque tuvieron cambios después (filtro "No deshechas").` : ''}` })
					setFiltro(r.no_deshechas ? 'no_deshecha' : '')
					setPagina(1)
					await cargar()
					onCambio()
				}}
			/>
		</Box>
	)
}
DetalleCarga.propTypes = {
	idCarga: PropTypes.number.isRequired, contexto: PropTypes.object.isRequired, puedeCargar: PropTypes.bool, puedeDeshacer: PropTypes.bool,
	puedeExportar: PropTypes.bool, onCambio: PropTypes.func, onCerrar: PropTypes.func, aviso: PropTypes.object,
}

const CargaPosiciones = ({ contexto, motivos, puedeCargar, puedeCorregir, puedeExportar, onCambio, version = 0 }) => {
	const [cargas, setCargas] = useState(null)
	const [errorLista, setErrorLista] = useState('')
	const [abierta, setAbierta] = useState(null)
	const [avisoDetalle, setAvisoDetalle] = useState(null)
	const [archivo, setArchivo] = useState(null)
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [subiendo, setSubiendo] = useState(false)
	const [errorSubir, setErrorSubir] = useState('')
	const [plantilla, setPlantilla] = useState(null)
	const entrada = useRef(null)

	const cargarLista = useCallback(async () => {
		setErrorLista('')
		try {
			const { data } = await posicionesCargasRequest(contexto)
			setCargas(data.cargas)
		} catch (e) {
			setErrorLista(mensajeDeError(e, 'No se pudieron cargar las cargas.'))
		}
	}, [contexto])
	useEffect(() => { cargarLista() }, [cargarLista, version])

	const subir = async () => {
		setErrorSubir('')
		if (!archivo) { setErrorSubir('Elige un archivo.'); return }
		if (archivo.size > MAX_MB * 1024 * 1024) { setErrorSubir(`El archivo pasa de ${MAX_MB} MB.`); return }
		if (motivo === 'otro' && comentario.trim().length < 5) { setErrorSubir('Con "Otro" escribe un comentario (al menos 5 caracteres).'); return }
		setSubiendo(true)
		try {
			const { data } = await posicionesSubirCargaRequest(contexto, archivo, { motivo: motivo || undefined, comentario: comentario.trim() || undefined })
			setArchivo(null)
			if (entrada.current) entrada.current.value = ''
			setAvisoDetalle({ tipo: 'info', texto: 'Vista previa lista: todavía no se cambió nada. Revisa las filas y aplica las válidas. Vence a las 24 h.' })
			setAbierta(data.carga.id)
			cargarLista()
		} catch (e) {
			setErrorSubir(mensajeDeError(e, 'No se pudo revisar el archivo.'))
		} finally {
			setSubiendo(false)
		}
	}

	const bajarPlantilla = async (formato) => {
		setPlantilla({ estado: 'bajando', formato })
		try {
			const { data } = await posicionesPlantillaRequest(contexto, formato)
			const url = URL.createObjectURL(data)
			const a = document.createElement('a')
			a.href = url
			a.download = `posiciones-plantilla.${formato}`
			a.click()
			URL.revokeObjectURL(url)
			setPlantilla(null)
		} catch (e) {
			setPlantilla({ estado: 'error', texto: mensajeDeError(e, 'No se pudo descargar la plantilla.') })
		}
	}

	return (
		<>
			{abierta && (
				<DetalleCarga
					key={abierta}
					idCarga={abierta}
					contexto={contexto}
					puedeCargar={puedeCargar}
					puedeDeshacer={puedeCargar || puedeCorregir}
					puedeExportar={puedeExportar}
					aviso={avisoDetalle}
					onCambio={() => onCambio?.()}
					onCerrar={() => { setAbierta(null); setAvisoDetalle(null) }}
				/>
			)}

			{puedeCargar && (
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: puedeExportar ? 'minmax(0, 1fr) minmax(0, 1.3fr)' : '1fr' }, gap: 3, mb: 4 }}>
					{/* Revisión UX 2026-12 (#6): sin permiso de descargar no se muestra la sección de la plantilla. */}
					{puedeExportar && (
					<Box component="section" aria-labelledby="titulo-plantilla" sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 3 }}>
						<Typography id="titulo-plantilla" component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>1. Plantilla</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
							Llena solo las columnas verdes (LLENA ESTO): Latitud nueva y Longitud nueva, o “Sí” en Usar sugerencia. Las grises son solo referencia.
						</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
							Las filas sin cambios se ignoran; si una trae las dos cosas, gana la coordenada escrita. La plantilla anterior aún se acepta.
						</Typography>
						{puedeExportar ? (
							<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
								<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={() => bajarPlantilla('xlsx')} disabled={plantilla?.estado === 'bajando'}>
									{plantilla?.estado === 'bajando' && plantilla.formato === 'xlsx' ? 'Descargando…' : 'Descargar plantilla completa'}
								</Button>
								<Button variant="outlined" onClick={() => bajarPlantilla('csv')} disabled={plantilla?.estado === 'bajando'}>{plantilla?.estado === 'bajando' && plantilla.formato === 'csv' ? 'Descargando…' : 'CSV'}</Button>
							</Box>
						) : null}
						{plantilla?.estado === 'bajando' && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 1 }}>Todas las cuentas del servicio: tarda unos segundos.</Typography>}
						{plantilla?.estado === 'error' && <Alert severity="error" sx={{ mt: 1.5 }}>{plantilla.texto}</Alert>}
					</Box>
					)}
					<Box component="section" aria-labelledby="titulo-subir" sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, bgcolor: colores.tarjeta, p: 3 }}>
						<Typography id="titulo-subir" component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, mb: 0.5 }}>{puedeExportar ? '2. ' : ''}Subir el archivo</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 2 }}>
							Excel (.xlsx) o CSV de hasta {MAX_MB} MB y 60,000 filas, con la plantilla de la izquierda. Primero ves una vista previa que dice qué se hará con cada fila; nada cambia hasta aplicar.
						</Typography>
						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
							<Button variant="outlined" component="label">
								Elegir archivo
								<input ref={entrada} hidden type="file" accept=".xlsx,.csv" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
							</Button>
							<Typography sx={{ fontSize: letra.apoyo, color: archivo ? colores.tinta : colores.texto3 }}>{archivo ? `${archivo.name} · ${(archivo.size / 1024).toFixed(0)} KB` : 'Ningún archivo elegido'}</Typography>
						</Box>
						<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
							<Campo id="carga-motivo" etiqueta="Motivo para las filas sin motivo">
								<TextField id="carga-motivo" select size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)} SelectProps={{ displayEmpty: true }}>
									<MenuItem value="">Ninguno (cada fila trae el suyo)</MenuItem>
									{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
								</TextField>
							</Campo>
							<Campo id="carga-comentario" etiqueta="Comentario para las filas sin comentario">
								<TextField id="carga-comentario" size="small" fullWidth value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
							</Campo>
						</Box>
						{errorSubir && <Alert severity="error" sx={{ mt: 1.5 }}>{errorSubir}</Alert>}
						<Button variant={abierta ? 'outlined' : 'contained'} sx={{ mt: 2 }} onClick={subir} disabled={subiendo || !archivo}>{subiendo ? 'Revisando…' : 'Revisar archivo'}</Button>
					</Box>
				</Box>
			)}

			<Typography variant="h2" component="h2" sx={{ color: colores.tinta, mb: 1.5 }}>Cargas y sugerencias aplicadas</Typography>
			{errorLista && <Alert severity="error" action={<Button onClick={cargarLista}>Reintentar</Button>} sx={{ mb: 2 }}>{errorLista}</Alert>}
			{!cargas && !errorLista && <EsqueletoTabla columnas={5} filas={3} />}
			{cargas && cargas.length === 0 && <Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>Todavía no hay cargas en este servicio.</Typography>}
			{cargas && cargas.length > 0 && (
				<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta }}>
					<Table size="small" aria-label="Cargas" sx={compacta}>
						<TableHead>
							<TableRow>
								<TableCell align="right">Lote</TableCell>
								<TableCell>Cuándo</TableCell>
								<TableCell>Quién</TableCell>
								<TableCell>Qué</TableCell>
								<TableCell>Estado</TableCell>
								<TableCell align="right">Filas</TableCell>
								<TableCell align="right">Aplicadas</TableCell>
								<TableCell align="right">Deshechas</TableCell>
								<TableCell />
							</TableRow>
						</TableHead>
						<TableBody>
							{cargas.map((c) => {
								const e = ESTADO_CARGA[c.estado] ?? ESTADO_CARGA.vencida
								return (
									<TableRow key={c.id} hover selected={abierta === c.id}>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{c.id}</TableCell>
										<TableCell sx={{ whiteSpace: 'nowrap', fontFeatureSettings: '"tnum"' }}>{cuando(c.creado_en)}</TableCell>
										<TableCell>{c.usuario}</TableCell>
										<TableCell>{c.origen === 'sugerencia' ? 'Usar sugerencia en varias' : c.archivo}</TableCell>
										<TableCell><ChipEstado tipo={e.tipo}>{e.texto}</ChipEstado></TableCell>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{numero(c.filas)}</TableCell>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{numero(c.aplicadas)}</TableCell>
										<TableCell align="right" sx={{ fontFeatureSettings: '"tnum"' }}>{numero(c.deshechas)}</TableCell>
										<TableCell align="right"><Button size="small" sx={{ height: 28 }} onClick={() => { setAvisoDetalle(null); setAbierta(c.id) }}>Ver ›</Button></TableCell>
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</TableContainer>
			)}
		</>
	)
}
CargaPosiciones.propTypes = {
	contexto: PropTypes.object.isRequired, motivos: PropTypes.array.isRequired, puedeCargar: PropTypes.bool, puedeCorregir: PropTypes.bool,
	puedeExportar: PropTypes.bool, onCambio: PropTypes.func, version: PropTypes.number,
}

export default CargaPosiciones

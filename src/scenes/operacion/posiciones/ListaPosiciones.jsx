// S05-H5.14-c Posiciones de predios › listas "Sin posición", "Aproximadas" (punto compartido por varias cuentas) y
// "Fuera del área" (a más de 50 km del centro de la plaza). Corregir por cuenta, usar la sugerencia de visitas en una o
// varias (lote que se puede deshacer) y descargar la lista con el formato de la plantilla de carga masiva.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useSearchParams } from 'react-router-dom'
import {
	Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem,
	Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography,
} from '@mui/material'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { posicionesColoniasRequest, posicionesListaRequest, posicionesUsarSugerenciasRequest } from '../../../api/posiciones'
import { Campo, EsqueletoTabla, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { visuallyHidden } from '@mui/utils'
import { Pill, Tarjeta } from '../../../components/piezas'
import { fijaIzquierda, fijaIzquierdaEncabezado, tablaEnTarjeta } from '../../../components/piezas/estilos'
import { accionesFijas, accionesFijasEncabezado, casilla, compacta, coordenadas, filaSolida, metrosTexto, mono } from './comun'
import { descargarPlantilla } from './plantilla'
import MapaPunto from '../componentes/MapaPunto'
import { AYUDA_SUGERIDA } from './comun'
import ChipSugerida from './ChipSugerida'

const MAX_SELECCION = 2000
// Revisión UX 2026-12: cada lista dice en una línea qué es, en lenguaje de operación.
const TEXTOS = {
	sin_posicion: { vacio: 'Ninguna cuenta sin posición con estos filtros.', ayuda: () => 'La cuenta no tiene punto: la app no puede ubicarla.' },
	aproximadas: { vacio: 'Ninguna cuenta con punto compartido con estos filtros.', ayuda: () => 'Varias cuentas tienen exactamente el mismo punto. Es la posición de la calle o colonia, no la del predio.' },
	fuera_del_area: { vacio: 'Ninguna cuenta fuera de la plaza con estos filtros.', ayuda: (plaza) => `El punto cae a más de 50 km de ${plaza}. Casi seguro es un error.` },
}
// Chips con su contador (conteos_sugerencia de la API). "con" sigue funcionando en enlaces viejos.
const OPCIONES_SUGERENCIA = [
	{ clave: '', texto: 'Todas', conteo: 'todas' },
	{ clave: 'verificada', texto: 'Confiable', conteo: 'confiable' },
	{ clave: 'una_visita', texto: 'De una visita', conteo: 'de_una_visita' },
	{ clave: 'sin', texto: 'Sin sugerencia', conteo: 'sin_sugerencia' },
]

const ANCHO_CASILLA = 52
const casillaFija = { width: ANCHO_CASILLA, minWidth: ANCHO_CASILLA, maxWidth: ANCHO_CASILLA }
const sinRaya = { left: { xs: 'auto', sm: 0 }, boxShadow: 'none' }

const DialogoSugerencias = ({ filas, contexto, motivos, onCerrar, onHecho }) => {
	const [motivo, setMotivo] = useState('visitas_coinciden')
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setMotivo('visitas_coinciden'); setComentario(''); setError('') }, [filas])
	if (!filas) return null
	const lejos = filas.filter((f) => f.sugerencia?.metros > 500).length
	const enviar = async () => {
		if (motivo === 'otro' && comentario.trim().length < 5) { setError('Con "Otro" escribe un comentario (al menos 5 caracteres).'); return }
		setEnviando(true)
		setError('')
		try {
			const { data } = await posicionesUsarSugerenciasRequest(contexto, {
				cuentas: filas.map((f) => ({ cuenta: f.cuenta, lat_vista: f.posicion_vista.latitud, lon_vista: f.posicion_vista.longitud })),
				motivo,
				comentario: comentario.trim() || undefined,
			})
			onHecho(data)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo usar la sugerencia.'))
		} finally {
			setEnviando(false)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="titulo-sugerencias">
			<DialogTitle id="titulo-sugerencias">{filas.length === 1 ? `Usar la sugerencia en ${filas[0].cuenta}` : `Usar la sugerencia en ${filas.length} cuentas`}</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2, mb: 2 }}>
					La posición de {filas.length === 1 ? 'la cuenta' : 'cada cuenta'} pasa a su posición sugerida. Se aplica al guardar y se puede deshacer{filas.length > 1 ? ' (la carga completa o cuenta por cuenta)' : ''}.
				</Typography>
				{lejos > 0 && <Alert severity="warning" sx={{ mb: 2 }}>{lejos === 1 ? 'Una cuenta se mueve' : `${lejos} cuentas se mueven`} más de 500 m de su posición actual.</Alert>}
				<Campo id="sug-motivo" etiqueta="Motivo" obligatorio>
					<TextField id="sug-motivo" select size="small" fullWidth value={motivo} onChange={(e) => setMotivo(e.target.value)}>
						{motivos.map((m) => <MenuItem key={m.clave} value={m.clave}>{m.texto}</MenuItem>)}
					</TextField>
				</Campo>
				<Campo id="sug-comentario" etiqueta={motivo === 'otro' ? 'Comentario' : 'Comentario (opcional)'} obligatorio={motivo === 'otro'} sx={{ mt: 1.5 }}>
					<TextField id="sug-comentario" size="small" fullWidth multiline minRows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
				</Campo>
				{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={enviar} disabled={enviando}>{enviando ? 'Guardando…' : 'Usar sugerencia'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoSugerencias.propTypes = { filas: PropTypes.array, contexto: PropTypes.object, motivos: PropTypes.array, onCerrar: PropTypes.func, onHecho: PropTypes.func }

const ListaPosiciones = ({ tipo, contexto, motivos, puedeCorregir, puedeExportar, onCambio, version = 0, nombrePlaza = 'la plaza' }) => {
	const [busqueda, setBusqueda] = useSearchParams()
	const filtros = {
		colonia: busqueda.get('colonia') ?? '',
		cp: busqueda.get('cp') ?? '',
		cuenta: busqueda.get('buscar') ?? '',
		sugerencia: busqueda.get('sugerencia') ?? '',
		minimo: Number(busqueda.get('minimo')) || 5,
		pagina: Number(busqueda.get('pagina')) || 1,
		por_pagina: Number(busqueda.get('por_pagina')) === 100 ? 100 : 50,
	}
	const clave = JSON.stringify([contexto, tipo, filtros])
	const vigente = useRef(clave)
	vigente.current = clave
	const [datos, setDatos] = useState(null)
	const [error, setError] = useState('')
	const [colonias, setColonias] = useState([])
	const [seleccion, setSeleccion] = useState(new Map())
	const [dialogo, setDialogo] = useState(null)
	const [resultado, setResultado] = useState(null)
	const [exportando, setExportando] = useState(false)
	const [cpTexto, setCpTexto] = useState(filtros.cp)
	const [cuentaTexto, setCuentaTexto] = useState(filtros.cuenta)
	const [abierta, setAbierta] = useState(null) // cuenta con el mapa pequeño abierto
	const [conteos, setConteos] = useState(null) // se conservan mientras carga la siguiente página

	const cambiar = (cambios) => {
		const p = new URLSearchParams(busqueda)
		Object.entries({ ...cambios, ...(cambios.pagina === undefined ? { pagina: '' } : {}) }).forEach(([k, v]) => {
			const nombre = k === 'cuenta' ? 'buscar' : k
			if (v === '' || v === null || v === undefined || (k === 'minimo' && v === 5) || (k === 'pagina' && v === 1) || (k === 'por_pagina' && v === 50)) p.delete(nombre)
			else p.set(nombre, String(v))
		})
		setBusqueda(p, { replace: true })
	}

	const cargar = useCallback(async () => {
		const pedida = clave
		setError('')
		try {
			const { data } = await posicionesListaRequest(contexto, tipo, {
				...(filtros.colonia ? { colonia: filtros.colonia } : {}), ...(filtros.cp ? { cp: filtros.cp } : {}), ...(filtros.cuenta ? { cuenta: filtros.cuenta } : {}),
				...(filtros.sugerencia ? { sugerencia: filtros.sugerencia } : {}), ...(tipo === 'aproximadas' ? { minimo: filtros.minimo } : {}),
				pagina: filtros.pagina, por_pagina: filtros.por_pagina,
			})
			if (vigente.current === pedida) { setDatos({ clave: pedida, data }); if (data.conteos_sugerencia) setConteos(data.conteos_sugerencia) }
		} catch (e) {
			if (vigente.current === pedida) setError(mensajeDeError(e, 'No se pudo cargar la lista.'))
		}
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps

	// También después de cualquier cambio en la pantalla (version): una cuenta corregida sale de la lista y regresa si se deshace.
	useEffect(() => { cargar() }, [cargar, version])
	useEffect(() => { setSeleccion(new Map()); setResultado(null); setConteos(null); setAbierta(null) }, [tipo, contexto])
	useEffect(() => {
		posicionesColoniasRequest(contexto).then(({ data }) => setColonias(data.colonias.map((c) => c.colonia))).catch(() => setColonias([]))
	}, [contexto])

	const d = datos?.clave === clave ? datos.data : null
	// Por omisión, "elegir la página" marca solo las confiables; las de una visita se agregan a mano.
	const confiables = useMemo(() => (d?.filas ?? []).filter((f) => f.sugerencia?.verificada), [d])
	const todasMarcadas = confiables.length > 0 && confiables.every((f) => seleccion.has(f.cuenta))

	const marcar = (f) => {
		const n = new Map(seleccion)
		if (n.has(f.cuenta)) n.delete(f.cuenta)
		else if (n.size < MAX_SELECCION) n.set(f.cuenta, f)
		setSeleccion(n)
	}
	const marcarPagina = () => {
		const n = new Map(seleccion)
		if (todasMarcadas) confiables.forEach((f) => n.delete(f.cuenta))
		else confiables.forEach((f) => { if (n.size < MAX_SELECCION) n.set(f.cuenta, f) })
		setSeleccion(n)
	}

	const exportar = async () => {
		setExportando(true)
		try {
			const { data } = await posicionesListaRequest(contexto, tipo, {
				...(filtros.colonia ? { colonia: filtros.colonia } : {}), ...(filtros.cp ? { cp: filtros.cp } : {}), ...(filtros.cuenta ? { cuenta: filtros.cuenta } : {}),
				...(filtros.sugerencia ? { sugerencia: filtros.sugerencia } : {}), ...(tipo === 'aproximadas' ? { minimo: filtros.minimo } : {}), exportar: '1',
			})
			await descargarPlantilla(data.filas, `posiciones-${tipo.replace(/_/g, '-')}`, motivos)
		} catch (e) {
			setError(mensajeDeError(e, 'No se pudo descargar la lista.'))
		} finally {
			setExportando(false)
		}
	}

	const irACuenta = (cuenta) => {
		const p = new URLSearchParams()
		p.set('vista', 'buscar')
		p.set('cuenta', cuenta)
		setBusqueda(p)
	}

	const filtrosUi = (
		<Tarjeta aria-label="Filtros" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }}>
			<Typography sx={{ color: colores.tinta }}>{TEXTOS[tipo].ayuda(nombrePlaza)}</Typography>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<Autocomplete
					size="small" options={colonias} value={filtros.colonia || null} onChange={(_, v) => cambiar({ colonia: v ?? '' })}
					renderInput={(p) => <TextField {...p} label="Colonia" />} sx={{ width: 280 }} noOptionsText="Sin colonias"
				/>
				<TextField size="small" label="Código postal" value={cpTexto} onChange={(e) => setCpTexto(e.target.value)} onBlur={() => cpTexto !== filtros.cp && cambiar({ cp: cpTexto.trim() })} onKeyDown={(e) => e.key === 'Enter' && cambiar({ cp: cpTexto.trim() })} sx={{ width: 140 }} />
				<TextField size="small" label="Cuenta" value={cuentaTexto} onChange={(e) => setCuentaTexto(e.target.value)} onBlur={() => cuentaTexto !== filtros.cuenta && cambiar({ cuenta: cuentaTexto.trim() })} onKeyDown={(e) => e.key === 'Enter' && cambiar({ cuenta: cuentaTexto.trim() })} sx={{ width: 170 }} inputProps={{ style: mono }} />
				{tipo === 'aproximadas' && (
					<TextField select size="small" label="Cuentas en el punto" value={filtros.minimo} onChange={(e) => cambiar({ minimo: Number(e.target.value) })} sx={{ width: 170 }}>
						{[5, 10, 20, 50, 100].map((n) => <MenuItem key={n} value={n}>{n} o más</MenuItem>)}
					</TextField>
				)}
			</Box>
			<Box role="group" aria-label="Sugerencia" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
				<Typography component="span" sx={{ fontSize: letra.nota, color: colores.texto3, fontWeight: 500, mr: 0.5 }}>Posición sugerida</Typography>
				{OPCIONES_SUGERENCIA.map((o) => (
					<Pill
						key={o.clave}
						activo={filtros.sugerencia === o.clave}
						texto={o.texto}
						conteo={conteos ? `(${new Intl.NumberFormat('es-MX').format(conteos[o.conteo] ?? 0)})` : undefined}
						onClick={() => cambiar({ sugerencia: o.clave })}
					/>
				))}
			</Box>
			<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{AYUDA_SUGERIDA}</Typography>
		</Tarjeta>
	)

	// Revisión UX 2026-12 (regla b): al elegir filas, una barra arriba de la tabla con "N seleccionadas" y la acción en
	// botón principal. Sin selección, el total y la descarga.
	const unaVisita = [...seleccion.values()].filter((f) => !f.sugerencia?.verificada).length
	const barra = puedeCorregir && seleccion.size > 0 ? (
		<Box role="region" aria-label="Cuentas seleccionadas" sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 1.5, px: 2, py: 1, bgcolor: colores.seleccion, border: `1px solid ${colores.borde}`, borderRadius: esquinas.control }}>
			<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, fontWeight: 500, fontFeatureSettings: '"tnum"' }}>
				{seleccion.size} {seleccion.size === 1 ? 'seleccionada' : 'seleccionadas'}
			</Typography>
			{unaVisita > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{unaVisita} de una visita</Typography>}
			<Button size="small" onClick={() => setSeleccion(new Map())} sx={{ height: 32 }}>Quitar selección</Button>
			<Box sx={{ flex: 1 }} />
			<Button variant="contained" onClick={() => setDialogo([...seleccion.values()])}>Usar sugerencia en {seleccion.size} {seleccion.size === 1 ? 'cuenta' : 'cuentas'}</Button>
		</Box>
	) : (
		<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
			<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, fontFeatureSettings: '"tnum"', flex: 1 }}>
				{d ? `${new Intl.NumberFormat('es-MX').format(d.total)} ${d.total === 1 ? 'cuenta' : 'cuentas'}` : ''}{puedeCorregir && d?.total ? ' · Marca las casillas para usar la posición sugerida en varias a la vez' : ''}
			</Typography>
			{puedeExportar && (
				<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={exportar} disabled={exportando || !d?.total}>{exportando ? 'Descargando…' : 'Descargar esta lista'}</Button>
			)}
		</Box>
	)

	// La casilla y la cuenta se quedan a la izquierda; en teléfono, solo la cuenta.
	const izquierda = puedeCorregir ? { xs: 0, sm: `${ANCHO_CASILLA}px` } : 0
	let tabla
	if (error) tabla = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo cargar la lista" descripcion={error} accion={<Button variant="outlined" onClick={cargar}>Reintentar</Button>} />
	else if (!d) tabla = <EsqueletoTabla columnas={puedeCorregir ? 5 : 4} />
	else if (!d.filas.length) tabla = <EstadoPantalla icono={CheckCircleOutlineIcon} titulo="Nada por aquí" descripcion={TEXTOS[tipo].vacio} />
	else {
		tabla = (
			<>
			<TableContainer sx={{ ...tablaEnTarjeta, maxHeight: 640 }}>
				<Table size="small" stickyHeader aria-label="Cuentas" sx={compacta}>
					<TableHead>
						<TableRow>
							{puedeCorregir && (
								<TableCell sx={{ ...casillaFija, ...fijaIzquierdaEncabezado, ...sinRaya }}>
									<Checkbox size="small" sx={casilla} checked={todasMarcadas} indeterminate={!todasMarcadas && confiables.some((f) => seleccion.has(f.cuenta))} onChange={marcarPagina} disabled={!confiables.length} inputProps={{ 'aria-label': 'Elegir las confiables de esta página' }} />
								</TableCell>
							)}
							<TableCell sx={{ ...fijaIzquierdaEncabezado, left: izquierda }}>Cuenta</TableCell>
							<TableCell>Domicilio</TableCell>
							<TableCell>Posición actual</TableCell>
							<TableCell>Posición sugerida</TableCell>
							<TableCell sx={accionesFijasEncabezado}><Box component="span" sx={visuallyHidden}>Acciones</Box></TableCell>
						</TableRow>
					</TableHead>
					<TableBody>
						{d.filas.map((f) => (
							<Fragment key={f.cuenta}>
							<TableRow
								hover
								selected={seleccion.has(f.cuenta)}
								onClick={(e) => { if (!e.target.closest('button, input, a')) setAbierta(abierta === f.cuenta ? null : f.cuenta) }}
								aria-expanded={abierta === f.cuenta}
								sx={{ ...filaSolida, cursor: 'pointer' }}
							>
								{puedeCorregir && (
									<TableCell sx={{ ...casillaFija, ...fijaIzquierda, ...sinRaya }}>
										<Checkbox size="small" sx={casilla} checked={seleccion.has(f.cuenta)} onChange={() => marcar(f)} disabled={!f.sugerencia} inputProps={{ 'aria-label': `Elegir ${f.cuenta}` }} />
									</TableCell>
								)}
								<TableCell sx={{ ...mono, whiteSpace: 'nowrap', ...fijaIzquierda, left: izquierda }}>{f.cuenta}</TableCell>
								<TableCell sx={{ minWidth: 150, maxWidth: 260 }}>
									<Box sx={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.35 }} title={f.domicilio}>{f.domicilio || '—'}</Box>
								</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap' }}>
									<Box component="span" sx={mono}>{coordenadas(f.posicion?.latitud, f.posicion?.longitud)}</Box>
									{tipo === 'aproximadas' && <Box sx={{ fontSize: letra.nota, color: colores.texto3 }}>la comparten {f.cuentas_en_el_punto} cuentas</Box>}
									{tipo === 'fuera_del_area' && <Box sx={{ fontSize: letra.nota, color: colores.texto3 }}>a {metrosTexto(f.metros_al_centro)} del centro</Box>}
								</TableCell>
								<TableCell sx={{ whiteSpace: 'nowrap' }}>
									{f.sugerencia ? (
										<>
											<Box component="span" sx={mono}>{coordenadas(f.sugerencia.latitud, f.sugerencia.longitud)}</Box>
											<Box sx={{ mt: 0.25, display: 'flex', alignItems: 'center', gap: 1 }}>
												<ChipSugerida verificada={f.sugerencia.verificada} />
												<Box component="span" sx={{ fontSize: letra.nota, fontFeatureSettings: '"tnum"', color: f.sugerencia.metros > 500 ? colores.aviso : colores.texto3 }}>a {metrosTexto(f.sugerencia.metros)}</Box>
											</Box>
											{f.sugerencia.texto_origen && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.25, whiteSpace: 'normal', maxWidth: 300 }}>{f.sugerencia.texto_origen}</Typography>}
										</>
									) : <Box component="span" sx={{ color: colores.texto3 }}>Sin sugerencia</Box>}
								</TableCell>
								<TableCell align="right" sx={{ whiteSpace: 'nowrap', ...accionesFijas }}>
									{/* Una bajo la otra si la pantalla es angosta: deja ver más columnas */}
									<Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: 'flex-end', justifyContent: 'flex-end' }}>
									{/* Regla a: acciones de fila como texto, nunca botón relleno */}
									{puedeCorregir && f.sugerencia && <Button size="small" sx={{ height: 32, px: 1 }} onClick={() => setDialogo([f])}>Usar sugerencia</Button>}
									<Button size="small" sx={{ height: 32, px: 1 }} onClick={() => irACuenta(f.cuenta)}>{puedeCorregir ? 'Corregir ›' : 'Ver ›'}</Button>
									</Box>
								</TableCell>
							</TableRow>
							{abierta === f.cuenta && (
								<TableRow>
									<TableCell colSpan={puedeCorregir ? 6 : 5} sx={{ bgcolor: colores.banda, py: 1.5 }}>
										<Box sx={{ position: 'sticky', left: 12, width: 'min(660px, 85vw)' }}>
										<MapaPunto
											alto={220}
											domicilio={f.posicion ? { lat: f.posicion.latitud, lon: f.posicion.longitud } : null}
											sugerencia={f.sugerencia ? { lat: f.sugerencia.latitud, lon: f.sugerencia.longitud } : null}
											etiquetaMapa={`Mapa de la cuenta ${f.cuenta}`}
										/>
										<Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.75 }}>
											D = posición actual (la que ve la app){f.sugerencia ? ` · S = posición sugerida, a ${metrosTexto(f.sugerencia.metros)}` : ' · Sin posición sugerida'}{!f.posicion ? ' · La cuenta no tiene punto' : ''}
											{f.sugerencia?.texto_origen && <Box component="span" sx={{ display: 'block', color: colores.texto2 }}>S: {f.sugerencia.texto_origen}{f.sugerencia.detalle_origen ? `. ${f.sugerencia.detalle_origen}` : ''}</Box>}
										</Typography>
										</Box>
									</TableCell>
								</TableRow>
							)}
							</Fragment>
						))}
					</TableBody>
				</Table>
			</TableContainer>
				<TablePagination
					component="div" sx={{ mb: -1.5 }} count={d.total} page={filtros.pagina - 1} rowsPerPage={filtros.por_pagina} rowsPerPageOptions={[50, 100]}
					onPageChange={(_, p) => cambiar({ pagina: p + 1 })} onRowsPerPageChange={(e) => cambiar({ por_pagina: Number(e.target.value) })}
					labelRowsPerPage="Por página" labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${new Intl.NumberFormat('es-MX').format(count)}`}
				/>
			</>
		)
	}

	const enTarjeta = Boolean(!error && d?.filas.length)
	return (
		<>
			{filtrosUi}
			{resultado && (
				<Alert severity={resultado.no_aplicadas.length ? 'warning' : 'success'} onClose={() => setResultado(null)} sx={{ mb: 2 }}>
					{`Se aplicó la sugerencia en ${resultado.aplicadas} ${resultado.aplicadas === 1 ? 'cuenta' : 'cuentas'} (carga ${resultado.id_lote}; se puede deshacer en "Carga masiva").`}
					{resultado.no_aplicadas.length > 0 && (
						<Box component="ul" sx={{ m: 0, mt: 0.5, pl: 2.5 }}>
							{resultado.no_aplicadas.slice(0, 10).map((x) => <li key={`${x.cuenta}-${x.razon}`}><Box component="span" sx={mono}>{x.cuenta}</Box>: {x.razon}</li>)}
							{resultado.no_aplicadas.length > 10 && <li>y {resultado.no_aplicadas.length - 10} más</li>}
						</Box>
					)}
				</Alert>
			)}
			<Box data-ayuda="posiciones-lista">{enTarjeta ? <Tarjeta aria-label="Cuentas">{barra}{tabla}</Tarjeta> : tabla}</Box>
			<DialogoSugerencias
				filas={dialogo}
				contexto={contexto}
				motivos={motivos}
				onCerrar={() => setDialogo(null)}
				onHecho={(r) => { setDialogo(null); setResultado(r); setSeleccion(new Map()); onCambio?.() }}
			/>
		</>
	)
}
ListaPosiciones.propTypes = {
	tipo: PropTypes.oneOf(['sin_posicion', 'aproximadas', 'fuera_del_area']).isRequired,
	contexto: PropTypes.object.isRequired,
	motivos: PropTypes.array.isRequired,
	puedeCorregir: PropTypes.bool,
	puedeExportar: PropTypes.bool,
	onCambio: PropTypes.func,
	version: PropTypes.number,
	nombrePlaza: PropTypes.string,
}

export default ListaPosiciones

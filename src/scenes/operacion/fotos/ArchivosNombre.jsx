// S05-H5.16-c Fotos de las visitas › Archivos con nombre: fotos sueltas, carpeta o ZIP cuyo nombre dice la cuenta, el tipo y
// la fecha (nomenclatura "CUENTA TIPO FECHA" o la anterior cuenta_tipo_AAAAMMDD). El servidor dice a qué visita va cada
// una o por qué no; lo que falta se corrige aquí mismo. Nada se sube hasta presionar "Subir N fotos".
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import {
	Alert, Box, Button, ButtonBase, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, MenuItem,
	Radio, RadioGroup, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import IconoCarpeta from '@mui/icons-material/PhotoLibraryOutlined'
import IconoZip from '@mui/icons-material/UploadFile'
import { colores, esquinas, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionResolverFotosRequest } from '../../../api/operacion'
import { Campo, ChipEstado } from '../../usuarios/componentes/comunes'
import { numero } from '../componentes/utilidades'
import BarraSubir, { Avance } from './BarraSubir'
import FechaVisitas from './FechaVisitas'
import { archivosArrastrados, leerArchivos } from './leerArchivos'
import { ACEPTA, MAX_BYTES, ES_HEIC, TIPO_TEXTO, diaConNombre, huella, mono } from './comun'

const MAX_ARCHIVOS = 2000
const POR_LOTE_RESOLVER = 500
const POR_PAGINA = 50

// Cómo se ve cada estado (siempre con texto).
const VISTA = {
	ok: ['exito', 'Lista'],
	ya_tiene: ['advertencia', 'Ya tiene esa foto'],
	en_otra: ['advertencia', 'Usada en otra visita'],
	en_esta_visita: ['advertencia', 'Ya está en esta visita'],
	revisar_fecha: ['advertencia', 'Confirma la fecha'],
	varias_visitas: ['advertencia', 'Elige la visita'],
	sin_visita_dia: ['advertencia', 'Sin visita ese día'],
	sin_tipo: ['advertencia', 'Falta el tipo'],
	sin_cuenta: ['advertencia', 'Falta la cuenta'],
	cuenta_no_existe: ['advertencia', 'La cuenta no existe'],
	fecha_mala: ['advertencia', 'Fecha mal escrita'],
	formato: ['error', 'Formato no admitido'],
	grande: ['error', 'Más de 8 MB'],
	muy_atras: ['error', 'Visita muy antigua'],
	otro_proceso: ['error', 'Fuera de tu alcance'],
	sin_visita: ['error', 'Sin visitas'],
	ya_subida: ['neutro', 'Ya subida'],
	repetida: ['neutro', 'Repetida'],
}
const REVISAR = new Set(['ya_tiene', 'en_otra', 'en_esta_visita', 'revisar_fecha', 'varias_visitas', 'sin_visita_dia', 'sin_tipo', 'sin_cuenta', 'cuenta_no_existe', 'fecha_mala'])
const NO_SE_PUEDE = new Set(['formato', 'grande', 'muy_atras', 'otro_proceso', 'sin_visita'])
const FILTROS = [
	{ clave: 'todas', texto: 'Todas', aplica: () => true, explica: 'Todo lo que elegiste.' },
	{ clave: 'listas', texto: 'Listas', aplica: (f) => f.estado === 'ok' && !f.subida, explica: 'Encontramos la cuenta, el tipo y la visita. Se suben al presionar “Subir”.' },
	{ clave: 'revisar', texto: 'Por revisar', aplica: (f) => REVISAR.has(f.estado) && !f.subida, explica: 'Falta o no coincide un dato, o la visita ya tiene esa foto. Corrígelas, o márcalas para subirlas igual.' },
	{ clave: 'no', texto: 'No se pueden subir', aplica: (f) => NO_SE_PUEDE.has(f.estado), explica: 'El formato, el tamaño, la antigüedad de la visita o tu alcance no lo permiten.' },
	{ clave: 'subidas', texto: 'Ya subidas', aplica: (f) => f.subida || f.estado === 'ya_subida' || f.estado === 'repetida', explica: 'Ya están en su visita o se repiten en lo que elegiste: no se vuelven a subir.' },
]

export const Miniatura = ({ leer, nombre, alto = 36, ancho = 48 }) => {
	const [url, setUrl] = useState(null)
	useEffect(() => {
		let vigente = true
		let creada = null
		if (!ES_HEIC.test(nombre)) {
			leer().then((blob) => { if (vigente) { creada = URL.createObjectURL(blob); setUrl(creada) } }).catch(() => {})
		}
		return () => { vigente = false; if (creada) URL.revokeObjectURL(creada) }
	}, [leer, nombre])
	return url
		? <Box component="img" src={url} alt="" sx={{ width: ancho, height: alto, objectFit: 'cover', borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}` }} />
		: <Box sx={{ width: ancho, height: alto, borderRadius: esquinas.miniatura, bgcolor: colores.banda, border: `1px solid ${colores.linea}` }} />
}
Miniatura.propTypes = { leer: PropTypes.func.isRequired, nombre: PropTypes.string.isRequired, alto: PropTypes.number, ancho: PropTypes.number }

const textoVisita = (o) => `${diaConNombre(o.dia)} ${o.hora} · ${o.gestor} · ${o.proceso}`

const DialogoCorregir = ({ fila, onCerrar, onAplicar }) => {
	const [cuenta, setCuenta] = useState('')
	const [tipo, setTipo] = useState('')
	useEffect(() => { setCuenta(fila?.sugerencias?.[0] ?? fila?.cuenta ?? ''); setTipo(fila?.tipo ?? '') }, [fila])
	if (!fila) return null
	return (
		<Dialog open onClose={onCerrar} maxWidth="xs" fullWidth aria-labelledby="titulo-corregir">
			<DialogTitle id="titulo-corregir" sx={{ fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>Corregir los datos de la foto</DialogTitle>
			<form onSubmit={(e) => { e.preventDefault(); if (cuenta.trim() && tipo) onAplicar(fila, { cuenta: cuenta.trim(), tipo }) }}>
				<DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Typography sx={{ ...mono, color: colores.texto2, wordBreak: 'break-all' }}>{fila.nombre}</Typography>
					<Box sx={{ display: 'flex', justifyContent: 'center' }}><Miniatura leer={fila.leer} nombre={fila.nombre} ancho={240} alto={160} /></Box>
					<Campo id="corregir-cuenta" etiqueta="Cuenta (ej. 101-1-338080)">
						<TextField id="corregir-cuenta" autoFocus fullWidth size="small" value={cuenta} onChange={(e) => setCuenta(e.target.value)} />
					</Campo>
					<Campo id="corregir-tipo" etiqueta="Tipo de foto">
						<RadioGroup row id="corregir-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
							<FormControlLabel value="fachada" control={<Radio size="small" />} label="Fachada" />
							<FormControlLabel value="evidencia" control={<Radio size="small" />} label="Evidencia" />
						</RadioGroup>
					</Campo>
				</DialogContent>
				<DialogActions sx={{ px: 3, py: 2 }}>
					<Button variant="outlined" onClick={onCerrar}>Cancelar</Button>
					<Button type="submit" variant="contained" disabled={!cuenta.trim() || !tipo}>Buscar la visita</Button>
				</DialogActions>
			</form>
		</Dialog>
	)
}
DialogoCorregir.propTypes = { fila: PropTypes.object, onCerrar: PropTypes.func.isRequired, onAplicar: PropTypes.func.isRequired }

const ArchivosNombre = ({ contexto, datosCargas, carga, onCapturar, fechaVisitas, onFecha }) => {
	const [filas, setFilas] = useState([])
	const [leyendo, setLeyendo] = useState(null) // { hechas, total, paso }
	const [aviso, setAviso] = useState(null)
	const [filtro, setFiltro] = useState('todas')
	const [pagina, setPagina] = useState(0)
	const [corregir, setCorregir] = useState(null)
	const [arrastrando, setArrastrando] = useState(false)
	const inputArchivos = useRef(null)
	const inputCarpeta = useRef(null)

	const fechaRef = useRef(fechaVisitas)
	fechaRef.current = fechaVisitas

	const procesar = useCallback(async (lista) => {
		setAviso(null)
		setLeyendo({ hechas: 0, total: 0, paso: 'Leyendo los archivos…' })
		try {
			const { fotos, ignorados } = await leerArchivos(lista)
			if (!fotos.length) {
				setAviso({ tipo: 'warning', texto: 'No encontré fotos en lo que elegiste.' })
				return
			}
			const tomadas = fotos.slice(0, MAX_ARCHIVOS)
			const conHuella = []
			for (let k = 0; k < tomadas.length; k += 4) {
				setLeyendo({ hechas: k, total: tomadas.length, paso: 'Preparando las fotos' })
				conHuella.push(...await Promise.all(tomadas.slice(k, k + 4).map(async (f) => ({
					...f, sha256: ES_HEIC.test(f.nombre) || f.tamano > MAX_BYTES ? null : await huella(await f.leer()),
				}))))
			}
			const resueltas = []
			for (let k = 0; k < conHuella.length; k += POR_LOTE_RESOLVER) {
				setLeyendo({ hechas: k, total: conHuella.length, paso: 'Buscando las visitas' })
				const parte = conHuella.slice(k, k + POR_LOTE_RESOLVER)
				const { data } = await operacionResolverFotosRequest(contexto, parte.map((f, i) => ({ i, nombre: f.nombre, tamano: f.tamano, sha256: f.sha256 })), { fecha_global: fechaRef.current || undefined })
				data.archivos.forEach((r) => resueltas.push({ ...r, ...parte[r.i], estado: r.estado, incluir: r.incluir }))
			}
			setFilas(resueltas)
			setFiltro('todas')
			setPagina(0)
			const notas = []
			if (ignorados) notas.push(ignorados === 1 ? '1 archivo no es foto y se ignoró.' : `${numero(ignorados)} archivos no son fotos y se ignoraron.`)
			if (fotos.length > MAX_ARCHIVOS) notas.push(`Solo se revisan ${numero(MAX_ARCHIVOS)} a la vez; elige el resto después.`)
			if (notas.length) setAviso({ tipo: 'info', texto: notas.join(' ') })
		} catch (e) {
			setAviso({ tipo: 'error', texto: e?.response ? mensajeDeError(e, 'No se pudieron revisar las fotos.') : e?.message || 'No se pudieron leer los archivos.' })
		} finally {
			setLeyendo(null)
		}
	}, [contexto])

	const tomar = (e) => {
		const lista = [...(e.target.files ?? [])]
		e.target.value = ''
		if (lista.length) procesar(lista)
	}
	const soltar = async (e) => {
		e.preventDefault()
		setArrastrando(false)
		if (leyendo || carga.subida?.enCurso) return
		const lista = await archivosArrastrados(e.dataTransfer)
		if (lista.length) procesar(lista)
	}

	// Empezar de nuevo: limpia todo lo elegido (lo ya subido no se toca).
	const empezarDeNuevo = () => {
		setFilas([])
		setAviso(null)
		setFiltro('todas')
		setPagina(0)
		setCorregir(null)
	}
	const quitarFila = (clave) => setFilas((l) => l.filter((f) => f.clave !== clave))

	const cambiar = (clave, cambios) => setFilas((l) => l.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)))
	// Vuelve a preguntar por una fila con lo que la persona corrigió.
	const resolverDeNuevo = async (fila, cambios) => {
		setCorregir(null)
		const cuentaNueva = cambios.cuenta && cambios.cuenta !== fila.cuenta
		try {
			const { data } = await operacionResolverFotosRequest(contexto, [{
				i: 0, nombre: fila.nombre, tamano: fila.tamano, sha256: fila.sha256, cuenta: cambios.cuenta ?? fila.cuenta, tipo: cambios.tipo ?? fila.tipo,
				dia: fila.fecha_origen === 'nombre' ? fila.fecha : undefined, id_gestion: cuentaNueva ? undefined : cambios.id_gestion ?? fila.visita?.id_gestion,
			}], { fecha_global: fechaVisitas || undefined })
			const r = data.archivos[0]
			// Si la persona eligió o corrigió y quedó lista, se marca para subir.
			cambiar(fila.clave, { ...r, clave: fila.clave, i: undefined, incluir: r.estado === 'ok', nombre: fila.nombre })
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo revisar esa foto.') })
		}
	}

	// Al cambiar la fecha de las visitas se vuelve a buscar la visita de lo que aún no se sube.
	const cambiarFecha = async (nueva) => {
		onFecha(nueva)
		const pendientes = filas.filter((f) => !f.subida && !['formato', 'grande'].includes(f.estado))
		if (!pendientes.length) return
		setAviso(null)
		try {
			const rehechas = new Map()
			for (let k = 0; k < pendientes.length; k += POR_LOTE_RESOLVER) {
				const parte = pendientes.slice(k, k + POR_LOTE_RESOLVER)
				const { data } = await operacionResolverFotosRequest(contexto, parte.map((f, i) => ({
					i, nombre: f.nombre, tamano: f.tamano, sha256: f.sha256, cuenta: f.cuenta ?? undefined, tipo: f.tipo ?? undefined,
					dia: f.fecha_origen === 'nombre' ? f.fecha : undefined,
				})), { fecha_global: nueva || undefined })
				data.archivos.forEach((r) => rehechas.set(parte[r.i].clave, r))
			}
			setFilas((l) => l.map((f) => (rehechas.has(f.clave) ? { ...f, ...rehechas.get(f.clave), i: f.i, incluir: rehechas.get(f.clave).incluir } : f)))
			setAviso({ tipo: 'info', texto: `Se buscó de nuevo la visita de ${numero(pendientes.length)} ${pendientes.length === 1 ? 'foto' : 'fotos'}${nueva ? ' con la fecha elegida' : ' sin fecha para toda la carga'}.` })
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudieron revisar de nuevo las fotos.') })
		}
	}

	const elegidas = filas.filter((f) => f.incluir && f.se_puede_subir && !f.subida)
	const subir = async (motivo, comentario) => {
		setAviso(null)
		const hechas = await carga.subir({
			forma: 'nombre', motivo, comentario,
			items: elegidas.map((f) => ({
				clave: f.clave, nombre: f.nombre, tamano: f.tamano, cuenta: f.cuenta, dia: f.visita.dia, tipo: f.tipo, id_gestor: f.visita.id_gestor,
				id_proceso: f.visita.id_proceso, id_gestion: f.visita.id_gestion, sha256: f.sha256, leer: f.leer,
			})),
		})
		setFilas((l) => l.map((f) => (hechas.has(f.clave) ? { ...f, subida: true, incluir: false } : f)))
	}

	const definicion = FILTROS.find((f) => f.clave === filtro) ?? FILTROS[0]
	const filtradas = filas.filter(definicion.aplica)
	const visibles = filtradas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
	const porRevisar = filas.filter(FILTROS[2].aplica)

	return (
		<Box>
			<FechaVisitas id="fecha-visitas-archivos" valor={fechaVisitas} onCambio={cambiarFecha} deshabilitado={Boolean(leyendo) || Boolean(carga.subida?.enCurso)} />
			<Box
				onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
				onDragLeave={() => setArrastrando(false)}
				onDrop={soltar}
				sx={{ border: `1px dashed ${arrastrando ? colores.marino : colores.borde}`, bgcolor: arrastrando ? colores.seleccion : colores.tarjeta, borderRadius: esquinas.tarjeta, p: 2.5, mb: 2 }}
			>
				<Typography sx={{ color: colores.tinta, mb: 0.5 }}>Arrastra aquí las fotos, una carpeta o un ZIP.</Typography>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>El nombre de cada foto debe decir la cuenta, F o E y la fecha: <Box component="span" sx={mono}>101-1-338080 F 09-12.jpg</Box>. Sin fecha en el nombre, elige arriba la fecha de las visitas.</Typography>
				<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
					<Button variant={elegidas.length ? 'outlined' : 'contained'} startIcon={<IconoZip />} disabled={Boolean(leyendo) || carga.subida?.enCurso} onClick={() => inputArchivos.current?.click()}>Elegir fotos o ZIP</Button>
					<Button variant="outlined" startIcon={<IconoCarpeta />} disabled={Boolean(leyendo) || carga.subida?.enCurso} onClick={() => inputCarpeta.current?.click()}>Elegir carpeta</Button>
					<input ref={inputArchivos} type="file" hidden multiple accept={`${ACEPTA},.zip,application/zip`} onChange={tomar} aria-label="Fotos o ZIP con nombre" />
					<input ref={inputCarpeta} type="file" hidden multiple webkitdirectory="" onChange={tomar} aria-label="Carpeta de fotos con nombre" />
				</Box>
			</Box>

			{leyendo && (
				<Box sx={{ mb: 2 }} aria-live="polite">
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 0.5 }}>{leyendo.paso}{leyendo.total ? `: ${numero(leyendo.hechas)} de ${numero(leyendo.total)}` : ''}</Typography>
					<LinearProgress variant={leyendo.total ? 'determinate' : 'indeterminate'} value={leyendo.total ? (leyendo.hechas / leyendo.total) * 100 : 0} sx={{ height: 6, borderRadius: esquinas.pildora }} />
				</Box>
			)}
			{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			<Avance subida={carga.subida} onDetener={carga.detener} onCerrar={carga.limpiar} />

			{filas.length > 0 && (
				<>
					<Box role="group" aria-label="Filtrar fotos" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
						{FILTROS.map((f) => {
							const n = filas.filter(f.aplica).length
							const activo = filtro === f.clave
							return (
								<ButtonBase key={f.clave} aria-pressed={activo} onClick={() => { setFiltro(f.clave); setPagina(0) }}
									sx={{ height: 28, px: 1.25, gap: 0.75, borderRadius: esquinas.pildora, fontSize: letra.apoyo, border: `1px solid ${activo ? colores.marino : colores.borde}`, bgcolor: activo ? colores.seleccion : colores.tarjeta, color: activo ? colores.tinta : colores.texto2 }}>
									{f.texto}<Box component="span" sx={{ color: colores.texto3, fontFeatureSettings: '"tnum"' }}>({numero(n)})</Box>
								</ButtonBase>
							)
						})}
					</Box>
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 1.5 }}>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{definicion.explica}</Typography>
						<Button size="small" variant="outlined" sx={{ height: 32, ml: 'auto' }} disabled={Boolean(leyendo) || carga.subida?.enCurso} onClick={empezarDeNuevo}>Empezar de nuevo</Button>
						{porRevisar.length > 0 && onCapturar && (
							<Button size="small" onClick={() => onCapturar(porRevisar)}>Terminar las {numero(porRevisar.length)} por revisar en captura rápida ›</Button>
						)}
					</Box>
					<TableContainer sx={{ border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, overflowX: 'auto' }}>
						<Table size="small" stickyHeader aria-label="Fotos elegidas" sx={{ minWidth: 700, tableLayout: 'fixed', '& td, & th': { py: '6px', px: '8px', fontSize: letra.apoyo } }}>
							<TableHead>
								<TableRow>
									<TableCell sx={{ width: 40 }}><Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Subir</Box></TableCell>
									<TableCell sx={{ width: 64 }}>Foto</TableCell>
									<TableCell sx={{ width: '24%' }}>Cuenta y tipo</TableCell>
									<TableCell sx={{ width: '30%' }}>Visita</TableCell>
									<TableCell>Estado</TableCell>
								</TableRow>
							</TableHead>
							<TableBody>
								{visibles.length === 0 && <TableRow><TableCell colSpan={5} sx={{ textAlign: 'center', color: colores.texto2, py: 3 }}>Nada en este filtro.</TableCell></TableRow>}
								{visibles.map((f) => {
									const [tono, corto] = f.subida ? ['exito', 'Subida'] : VISTA[f.estado] ?? ['neutro', f.estado]
									const fijable = !f.subida && !['formato', 'grande', 'ya_subida', 'repetida'].includes(f.estado)
									return (
										<TableRow key={f.clave} hover>
											<TableCell sx={{ px: '4px' }}>
												<Checkbox size="small" checked={Boolean(f.incluir)} disabled={!f.se_puede_subir || f.subida || carga.subida?.enCurso}
													onChange={(e) => cambiar(f.clave, { incluir: e.target.checked })} inputProps={{ 'aria-label': `Subir ${f.nombre}` }} />
											</TableCell>
											<TableCell><Miniatura leer={f.leer} nombre={f.nombre} /></TableCell>
											<TableCell sx={{ verticalAlign: 'top' }}>
												<Typography sx={{ ...mono, color: colores.tinta }}>{f.cuenta ?? '—'}{f.tipo ? ` · ${TIPO_TEXTO[f.tipo]}` : ''}</Typography>
												<Typography title={f.nombre} sx={{ fontSize: letra.nota, color: colores.texto3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.nombre}</Typography>
											</TableCell>
											<TableCell sx={{ verticalAlign: 'top' }}>
												{f.opciones?.length > 1 && fijable ? (
													<TextField select size="small" fullWidth value={f.visita?.id_gestion ?? ''} onChange={(e) => resolverDeNuevo(f, { id_gestion: Number(e.target.value) })}
														SelectProps={{ displayEmpty: true }} inputProps={{ 'aria-label': `Visita de ${f.nombre}` }} sx={{ '& .MuiInputBase-root': { fontSize: letra.apoyo } }}>
														<MenuItem value="" disabled>Elige la visita</MenuItem>
														{f.opciones.map((o) => <MenuItem key={o.id_gestion} value={o.id_gestion} disabled={!o.puede}>{textoVisita(o)}</MenuItem>)}
													</TextField>
												) : f.visita ? <Typography sx={{ fontSize: letra.apoyo }}>{textoVisita(f.visita)}</Typography> : <Box component="span" sx={{ color: colores.texto3 }}>—</Box>}
											</TableCell>
											<TableCell sx={{ verticalAlign: 'top' }}>
												<ChipEstado tipo={tono}>{corto}</ChipEstado>
												{!f.subida && f.estado !== 'ok' && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, mt: 0.25 }}>{f.mensaje}</Typography>}
												{f.nota && !f.subida && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{f.nota}</Typography>}
												{f.pide_comentario && !f.subida && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Más de 90 días: pide comentario.</Typography>}
												<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
													{(f.sugerencias ?? []).map((s) => <Button key={s} size="small" sx={{ height: 28, fontSize: letra.nota }} onClick={() => resolverDeNuevo(f, { cuenta: s })}>Usar {s}</Button>)}
													{REVISAR.has(f.estado) && !f.subida && <Button size="small" sx={{ height: 28, fontSize: letra.nota }} onClick={() => setCorregir(f)}>Corregir ›</Button>}
													{!carga.subida?.enCurso && <Button size="small" sx={{ height: 28, fontSize: letra.nota }} onClick={() => quitarFila(f.clave)} aria-label={`Quitar ${f.nombre} de la lista`}>Quitar de la lista</Button>}
												</Box>
											</TableCell>
										</TableRow>
									)
								})}
							</TableBody>
						</Table>
					</TableContainer>
					{filtradas.length > POR_PAGINA && (
						<Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1.5 }}>
							<Button size="small" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>‹ Anteriores</Button>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{numero(pagina * POR_PAGINA + 1)}–{numero(Math.min(filtradas.length, (pagina + 1) * POR_PAGINA))} de {numero(filtradas.length)}</Typography>
							<Button size="small" disabled={(pagina + 1) * POR_PAGINA >= filtradas.length} onClick={() => setPagina((p) => p + 1)}>Siguientes ›</Button>
						</Box>
					)}
				</>
			)}

			<BarraSubir
				cantidad={elegidas.length}
				motivos={datosCargas?.motivos?.foto ?? []}
				motivoPorDefecto={datosCargas?.motivo_por_forma?.nombre}
				comentarioObligatorio={elegidas.some((f) => f.pide_comentario) ? 'Hay visitas de hace más de 90 días: explica en el comentario por qué se agregan.' : null}
				bloqueo={elegidas.length > (datosCargas?.max_por_lote ?? 500) ? `Una carga puede tener hasta ${numero(datosCargas?.max_por_lote ?? 500)} fotos: desmarca algunas y súbelas en dos cargas.` : null}
				ocupado={Boolean(carga.subida?.enCurso)}
				onSubir={subir}
			/>
			<DialogoCorregir fila={corregir} onCerrar={() => setCorregir(null)} onAplicar={resolverDeNuevo} />
		</Box>
	)
}

ArchivosNombre.propTypes = {
	contexto: PropTypes.object.isRequired,
	datosCargas: PropTypes.object,
	carga: PropTypes.object.isRequired,
	onCapturar: PropTypes.func,
	fechaVisitas: PropTypes.string,
	onFecha: PropTypes.func.isRequired,
}

export default ArchivosNombre

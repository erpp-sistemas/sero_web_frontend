// S05-H5.16-b Fotos de las visitas › Una por una: buscas la cuenta y ves sus visitas con sus fotos. Agregar deja las fotos
// "por subir" (se suben juntas, como una carga que se puede deshacer); reemplazar, cambiar tipo, ocultar, mover y "Hacer
// principal" se aplican al momento, igual que en el detalle del gestor, con su historial y "Deshacer".
// Con `dia` o `soloEsta` es la misma pantalla dentro de un panel: la cuenta queda fija (y con `dia`, también la fecha de las visitas).
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Autocomplete, Box, Button, IconButton, Skeleton, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import SearchIcon from '@mui/icons-material/Search'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { altos, colores, esquinas, iconos, letra } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCuentasFotosRequest, operacionFotosCuentaRequest, operacionOrdenFotoRequest } from '../../../api/operacion'
import { ChipEstado, EstadoPantalla } from '../../usuarios/componentes/comunes'
import FotosVisita from '../componentes/FotosVisita'
import HistorialCambios from '../componentes/HistorialCambios'
import VisorFotos from '../componentes/VisorFotos'
import DialogoAjusteFoto from '../componentes/DialogoAjusteFoto'
import DialogoDeshacer from '../componentes/DialogoDeshacer'
import { hora } from '../componentes/utilidades'
import { RELLENO, estiloTarjeta } from '../../../components/piezas/estilos'
import BarraSubir, { Avance } from './BarraSubir'
import { ACEPTA, TIPO_TEXTO, claveVisita, diaConNombre, huella, mono, revisarArchivo } from './comun'

// Las fotos de un tipo en una visita: las que ya están, las que están por subir y "Agregar".
// Pagos Válidos y las fichas toman las fotos por cuenta y día, no por visita.
const avisoCompartidas = (n) => `Esta cuenta tiene ${n} visitas este día: comparten las mismas fotos. La principal de cada tipo es la misma para todas.`

const FilaTipo = ({ visita, tipo, porSubir, puede, puedeAgregar, onVerFoto, onAjustar, onMover, onAgregar, onQuitar, onDeshacer }) => {
	const fotos = visita.fotos.filter((f) => f.clase === tipo)
	const filtrada = { ...visita, fotos, solo_tipo: tipo, sin_fachada: false, sin_evidencia: false }
	const quitadas = (visita.cambios ?? []).some((c) => c.quitada && c.vigente && String(c.tipo_antes ?? '').toLowerCase().includes(tipo))
	return (
		<Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: { xs: 'wrap', sm: 'nowrap' }, py: 1, borderTop: `1px solid ${colores.linea}` }}>
			<Typography sx={{ width: 90, flexShrink: 0, fontSize: letra.cuerpo, color: colores.tinta, pt: 1 }}>{TIPO_TEXTO[tipo]}</Typography>
			<Box sx={{ flex: 1, minWidth: 0, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
				{(fotos.length > 0 || quitadas) && <FotosVisita visita={filtrada} puede={puede} onVerFoto={onVerFoto} onAjustar={onAjustar} onMover={onMover} onDeshacer={onDeshacer} />}
				{porSubir.map((p) => (
					<Box key={p.clave} sx={{ position: 'relative', mt: 1 }}>
						<Box sx={{ width: 72, border: `1px dashed ${colores.marino}`, borderRadius: esquinas.miniatura, overflow: 'hidden' }}>
							<Box component="img" src={p.url} alt={`${TIPO_TEXTO[tipo]} por subir: ${p.nombre}`} sx={{ display: 'block', width: '100%', height: 54, objectFit: 'cover' }} />
							<Typography sx={{ fontSize: letra.chica, textAlign: 'center', color: colores.marino, borderTop: `1px solid ${colores.linea}` }}>Por subir</Typography>
						</Box>
						<IconButton size="small" aria-label={`Quitar ${p.nombre} de las fotos por subir`} onClick={() => onQuitar(p.clave)}
							sx={{ position: 'absolute', top: 2, right: 2, width: 32, height: 32, bgcolor: colores.velo, border: `1px solid ${colores.linea}`, '&:hover': { bgcolor: colores.tarjeta } }}>
							<CloseIcon sx={{ fontSize: iconos.chico, color: colores.marino }} />
						</IconButton>
					</Box>
				))}
				{!fotos.some((f) => !f.oculta) && !porSubir.length && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, pt: 1.5 }}>(ninguna)</Typography>}
			</Box>
			{puedeAgregar && (
				<Button size="small" startIcon={<AddPhotoAlternateOutlinedIcon />} onClick={() => onAgregar(visita, tipo)} sx={{ height: altos.control, mt: 0.5 }} aria-label={`Agregar foto de ${tipo} a la visita del ${diaConNombre(visita.dia)}`}>
					Agregar
				</Button>
			)}
		</Box>
	)
}
FilaTipo.propTypes = {
	visita: PropTypes.object.isRequired, tipo: PropTypes.string.isRequired, porSubir: PropTypes.array.isRequired, puede: PropTypes.object, puedeAgregar: PropTypes.bool,
	onVerFoto: PropTypes.func.isRequired, onAjustar: PropTypes.func.isRequired, onMover: PropTypes.func, onAgregar: PropTypes.func.isRequired, onQuitar: PropTypes.func.isRequired, onDeshacer: PropTypes.func,
}

const UnaPorUna = ({ contexto, datosCargas, carga, cuenta, onCuenta, activa = true, dia = null, soloEsta = false, onCambio, onPendientes }) => {
	const fija = Boolean(dia) || soloEsta // dentro de un panel: sin buscador ni cambiar de cuenta
	const [menuAbierto, setMenuAbierto] = useState(false) // la lista de cuentas no se queda abierta al cambiar de pestaña
	const [texto, setTexto] = useState(cuenta)
	const [opciones, setOpciones] = useState([])
	const [datos, setDatos] = useState(null)
	const [cargando, setCargando] = useState(false)
	const [error, setError] = useState('')
	const [aviso, setAviso] = useState(null)
	const [porSubir, setPorSubir] = useState([])
	const [pidiendo, setPidiendo] = useState(null) // { visita, tipo }
	const [visor, setVisor] = useState(null)
	const [ajuste, setAjuste] = useState(null)
	const [deshacer, setDeshacer] = useState(null)
	const inputRef = useRef(null)
	const vigente = useRef('')

	const buscar = useCallback(async (valor, { silencioso = false } = {}) => {
		const c = String(valor ?? '').trim()
		if (!c) return
		vigente.current = c
		if (!silencioso) { setDatos(null); setCargando(true) }
		setError('')
		try {
			const { data } = await operacionFotosCuentaRequest(contexto, c, dia ?? undefined)
			if (vigente.current === c) setDatos(data)
		} catch (e) {
			if (vigente.current === c) setError(mensajeDeError(e, 'No se pudo buscar la cuenta.'))
		} finally {
			if (vigente.current === c) setCargando(false)
		}
	}, [contexto, dia])

	// Si la dirección trae ?cuenta= (desde el detalle del gestor o Posiciones), se busca al entrar.
	useEffect(() => {
		if (cuenta && cuenta !== vigente.current) { setTexto(cuenta); buscar(cuenta) }
	}, [cuenta, buscar])

	// Autocompletado desde el cuarto carácter.
	useEffect(() => {
		const q = texto.trim()
		if (fija || q.length < 4) { setOpciones([]); return undefined }
		const t = setTimeout(async () => {
			try {
				const { data } = await operacionCuentasFotosRequest(contexto, q)
				setOpciones(data.cuentas)
			} catch {
				setOpciones([])
			}
		}, 250)
		return () => clearTimeout(t)
	}, [texto, contexto, fija])

	const elegir = (valor) => {
		const c = String(valor ?? '').trim()
		if (!c) return
		setTexto(c)
		onCuenta(c)
		buscar(c)
	}
	const recargar = useCallback(() => buscar(vigente.current, { silencioso: true }), [buscar])

	const quitar = (clave) => setPorSubir((l) => l.filter((x) => { if (x.clave === clave) URL.revokeObjectURL(x.url); return x.clave !== clave }))

	const agregar = (visita, tipo) => { setPidiendo({ visita, tipo }); inputRef.current?.click() }
	const tomar = async (e) => {
		const archivos = [...(e.target.files ?? [])]
		e.target.value = ''
		if (!pidiendo) return
		const { visita, tipo } = pidiendo
		const nuevas = []
		const rechazadas = []
		for (const f of archivos) {
			const motivo = revisarArchivo(f.name, f.size)
			if (motivo) { rechazadas.push(`${f.name}: ${motivo}`); continue }
			const sha256 = await huella(f)
			const clave = `${claveVisita(visita)}|${tipo}|${sha256 ?? `${f.name}|${f.size}`}`
			if (porSubir.some((x) => x.clave === clave) || nuevas.some((x) => x.clave === clave)) { rechazadas.push(`${f.name}: ya está en las fotos por subir.`); continue }
			nuevas.push({
				clave, visitaClave: claveVisita(visita), nombre: f.name, tamano: f.size, cuenta: visita.cuenta, dia: visita.dia, tipo,
				id_gestor: visita.id_gestor, id_proceso: visita.id_proceso, id_gestion: visita.id, sha256, url: URL.createObjectURL(f),
				pideComentario: visita.puede_fecha.pide_comentario, leer: () => Promise.resolve(f),
			})
		}
		setPorSubir((l) => [...l, ...nuevas])
		setAviso(rechazadas.length ? { tipo: 'warning', texto: rechazadas.join(' · ') } : null)
	}

	const subir = async (motivo, comentario) => {
		setAviso(null)
		const hechas = await carga.subir({ forma: 'una', motivo, comentario, items: porSubir })
		setPorSubir((l) => l.filter((x) => { if (hechas.has(x.clave)) URL.revokeObjectURL(x.url); return !hechas.has(x.clave) }))
		recargar()
		if (hechas.size) onCambio?.()
	}

	const trasCambio = (texto_) => {
		setAjuste(null)
		setDeshacer(null)
		setAviso({ tipo: 'success', texto: texto_ })
		recargar()
		onCambio?.()
	}
	const contextoDe = (v) => ({ ...contexto, idProceso: v.id_proceso })
	const mover = (visita) => async (foto, lugar, principal) => {
		setAviso(null)
		try {
			await operacionOrdenFotoRequest(contextoDe(visita), { foto: foto.id, lugar, id_usuario: visita.id_gestor, fecha: visita.dia, cuenta: visita.cuenta, id_gestion: visita.id })
			trasCambio(principal ? 'Listo: es la foto principal de su tipo en esta visita.' : 'Foto movida.')
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo mover la foto. Intenta de nuevo.') })
		}
	}

	const permisos = datos?.puede_fotos
	const listas = porSubir.length
	const cuentasPorSubir = new Set(porSubir.map((x) => x.cuenta)).size
	useEffect(() => { onPendientes?.(listas) }, [listas, onPendientes])

	return (
		<Box>
			{!fija && <Box component="form" data-ayuda="fotos-buscar" onSubmit={(e) => { e.preventDefault(); elegir(texto) }} sx={{ ...estiloTarjeta, p: RELLENO, display: 'flex', gap: 1.5, alignItems: 'flex-end', flexWrap: 'wrap', mb: 2 }}>
				<Autocomplete
					freeSolo
					open={menuAbierto && activa && opciones.length > 0}
					onOpen={() => setMenuAbierto(true)}
					onClose={() => setMenuAbierto(false)}
					size="small"
					autoHighlight={false}
					options={opciones}
					filterOptions={(x) => x}
					getOptionLabel={(o) => (typeof o === 'string' ? o : o.cuenta)}
					inputValue={texto}
					onInputChange={(_, v) => setTexto(v)}
					onChange={(_, v) => v && elegir(typeof v === 'string' ? v : v.cuenta)}
					renderOption={(props, o) => (
						<Box component="li" {...props} key={o.cuenta} sx={{ display: 'block !important' }}>
							<Typography sx={{ ...mono, color: colores.tinta }}>{o.cuenta}</Typography>
							<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{o.direccion ?? 'Sin dirección'} · última visita {diaConNombre(o.ultima_visita)}</Typography>
						</Box>
					)}
					sx={{ width: { xs: '100%', sm: 360 } }}
					renderInput={(p) => <TextField {...p} label="Cuenta (ej. 101-1-338080)" />}
				/>
				<Button type="submit" variant={listas ? 'outlined' : 'contained'} startIcon={<SearchIcon />} disabled={!texto.trim() || cargando}>Buscar</Button>
			</Box>}

			{aviso && <Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 2 }}>{aviso.texto}</Alert>}
			<Avance subida={carga.subida} onDetener={carga.detener} onCerrar={carga.limpiar} donde={fija ? '“Tus cargas de esta cuenta”, abajo' : undefined} />
			<input ref={inputRef} type="file" hidden multiple accept={ACEPTA} onChange={tomar} aria-label="Fotos para agregar" />

			{cargando && (
				<Box aria-busy="true" aria-label="Buscando la cuenta">
					<Skeleton width={220} sx={{ fontSize: letra.destacado }} />
					{[0, 1].map((i) => <Skeleton key={i} variant="rounded" height={150} sx={{ mb: 2 }} />)}
				</Box>
			)}
			{error && !cargando && <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo buscar la cuenta" descripcion={error} accion={<Button variant="outlined" onClick={() => buscar(texto)}>Reintentar</Button>} />}
			{!datos && !cargando && !error && (
				<EstadoPantalla icono={SearchIcon} titulo="Busca una cuenta" descripcion="Escribe al menos 4 caracteres de la cuenta para ver sus visitas y agregar o corregir sus fotos." />
			)}
			{datos && !cargando && (
				<>
					<Box sx={{ mt: 3, mb: 1, display: fija ? 'none' : 'block' }}>
						<Typography component="h2" sx={{ ...mono, fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta }}>{datos.cuenta}</Typography>
						{datos.direccion && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{datos.direccion}</Typography>}
					</Box>
					{datos.ajenas.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>También tiene visitas que no puedes ver aquí: {datos.ajenas.join(', ')}.</Typography>}
					{datos.visitas.length === 0 ? (
						<EstadoPantalla
							icono={SearchIcon}
							titulo={datos.existe ? (dia ? 'No puedes cambiar las fotos de esta visita' : 'Esta cuenta no tiene visitas tuyas en este servicio') : 'No encontramos esa cuenta'}
							descripcion={datos.existe ? 'Revisa el servicio elegido en el selector. Las fotos solo se pueden agregar a una visita.' : 'Revisa la cuenta; escribe al menos 4 caracteres y elígela de la lista.'}
						/>
					) : (
						<>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>
								Principal: la foto de cada tipo que usan Pagos Válidos y las fichas nuevas (la de hora más reciente del día). “Hora asignada”: la foto no traía su hora y el sistema le puso una para ordenarla.
							</Typography>
							{datos.visitas.map((v) => {
								const enFecha = v.puede_fecha.ok
								const puedeMenu = { agregar: false, editar: Boolean(enFecha && permisos.editar), ocultar: Boolean(enFecha && permisos.ocultar) }
								const clave = claveVisita(v)
								const otras = v.fotos.filter((f) => !['fachada', 'evidencia'].includes(f.clase))
								return (
									<Box component="article" key={clave} aria-label={`Visita del ${diaConNombre(v.dia)}`} sx={{ ...estiloTarjeta, p: RELLENO, mb: 2 }}>
										<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 1 }}>
											<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta, fontFeatureSettings: '"tnum"' }}>{diaConNombre(v.dia)} {hora(v.hora)}</Typography>
											<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{v.gestor} · {v.estatus_predio ?? 'Sin estatus'} · {v.proceso}</Typography>
											<ChipEstado tipo={v.estado === 'completa' ? 'exito' : 'advertencia'}>{v.estado === 'completa' ? 'Completa' : 'Incompleta'}</ChipEstado>
											{v.faltan.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>{v.faltan.join(' · ')}</Typography>}
										</Box>
										{v.comparten_fotos > 0 && <Alert severity="info" icon={false} sx={{ mb: 1 }}>{avisoCompartidas(v.comparten_fotos)}</Alert>}
										{v.es_de_hoy && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mb: 1 }}>Es de hoy: la app todavía puede mandar sus fotos.</Typography>}
										{!enFecha && <Alert severity="info" sx={{ mb: 1 }}>{v.puede_fecha.mensaje}</Alert>}
										{['fachada', 'evidencia'].map((tipo) => (
											<FilaTipo
												key={tipo}
												visita={v}
												tipo={tipo}
												porSubir={porSubir.filter((p) => p.visitaClave === clave && p.tipo === tipo)}
												puede={puedeMenu}
												puedeAgregar={Boolean(enFecha && permisos.agregar && !carga.subida?.enCurso)}
												onVerFoto={(visita, indice, fotos) => setVisor({ visita: v, indice, fotos })}
												onAjustar={(pedido) => setAjuste({ ...pedido, visita: v })}
												onMover={mover(v)}
												onAgregar={agregar}
												onQuitar={quitar}
												onDeshacer={(c) => setDeshacer({ cambio: c, cuenta: v.cuenta, visita: v })}
											/>
										))}
										{otras.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>{otras.length} {otras.length === 1 ? 'foto de otro tipo' : 'fotos de otro tipo'} en esta visita.</Typography>}
										<HistorialCambios cambios={v.cambios} onDeshacer={(c) => setDeshacer({ cambio: c, cuenta: v.cuenta, visita: v })} />
									</Box>
								)
							})}
							{datos.mas_visitas > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Hay {datos.mas_visitas} visitas más antiguas que no se muestran.</Typography>}
						</>
					)}
				</>
			)}

			<BarraSubir
				cantidad={listas}
				motivos={datosCargas?.motivos?.foto ?? []}
				motivoPorDefecto={datosCargas?.motivo_por_forma?.una}
				comentarioObligatorio={porSubir.some((p) => p.pideComentario) ? 'Hay visitas de hace más de 90 días: explica en el comentario por qué se agregan.' : null}
				ocupado={Boolean(carga.subida?.enCurso)}
				onSubir={subir}
			>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>
					{listas} {listas === 1 ? 'foto' : 'fotos'} por subir{fija ? ` a la cuenta ${cuenta}.` : ` de ${cuentasPorSubir} ${cuentasPorSubir === 1 ? 'cuenta' : 'cuentas'}. Puedes buscar otra cuenta y agregar más antes de subir.`}
				</Typography>
			</BarraSubir>

			<VisorFotos
				abierto={Boolean(visor)}
				fotos={visor?.fotos ?? []}
				indice={visor?.indice ?? 0}
				cuenta={visor?.visita.cuenta}
				onCambiar={(indice) => setVisor((x) => ({ ...x, indice }))}
				onCerrar={() => setVisor(null)}
			/>
			<DialogoAjusteFoto
				pedido={ajuste}
				contexto={ajuste ? contextoDe(ajuste.visita) : contexto}
				idUsuario={ajuste?.visita.id_gestor}
				fecha={ajuste?.visita.dia}
				pideComentario={Boolean(ajuste?.visita.puede_fecha?.pide_comentario)}
				motivos={datos?.motivos?.foto ?? []}
				onCerrar={() => setAjuste(null)}
				onHecho={trasCambio}
			/>
			<DialogoDeshacer
				pedido={deshacer}
				contexto={deshacer ? contextoDe(deshacer.visita) : contexto}
				motivos={datos?.motivos?.deshacer ?? []}
				onCerrar={() => setDeshacer(null)}
				onHecho={trasCambio}
			/>
		</Box>
	)
}

UnaPorUna.propTypes = {
	contexto: PropTypes.object.isRequired,
	datosCargas: PropTypes.object,
	carga: PropTypes.object.isRequired,
	cuenta: PropTypes.string,
	onCuenta: PropTypes.func.isRequired,
	activa: PropTypes.bool,
	dia: PropTypes.string,
	soloEsta: PropTypes.bool,
	onCambio: PropTypes.func,
	onPendientes: PropTypes.func,
}

export default UnaPorUna

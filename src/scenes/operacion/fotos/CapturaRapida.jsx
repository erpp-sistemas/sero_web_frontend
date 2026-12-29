// S05-H5.16-d Fotos de las visitas › Captura rápida, para fotos sin nombre ni texto: foto grande, cuenta, F o E, Enter y
// siguiente. Pensada para usarse solo con teclado. El avance se guarda en el navegador: si se cierra la pestaña, se
// recupera al elegir los mismos archivos. Nada se sube hasta presionar "Subir N fotos".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Alert, Box, Button, ButtonBase, FormControlLabel, IconButton, LinearProgress, MenuItem, Radio, RadioGroup, Skeleton, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import IconoCarpeta from '@mui/icons-material/PhotoLibraryOutlined'
import IconoZip from '@mui/icons-material/UploadFile'
import { colores, esquinas, iconos, letra, sombras } from '../../../tema/nombres'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCuentasFotosRequest, operacionGestoresFotosRequest, operacionResolverFotosRequest } from '../../../api/operacion'
import { Campo, ChipEstado, EstadoPantalla } from '../../usuarios/componentes/comunes'
import { numero } from '../componentes/utilidades'
import { Tarjeta } from '../../../components/piezas'
import BarraSubir, { Avance } from './BarraSubir'
import { archivosArrastrados, leerArchivos } from './leerArchivos'
import { Miniatura } from './ArchivosNombre'
import FechaVisitas from './FechaVisitas'
import { horaDeCamara } from './horaCamara'
import { ACEPTA, ES_HEIC, MAX_BYTES, TEXTO_HEIC, TIPO_TEXTO, diaConNombre, huella, mono } from './comun'

const CUENTA_COMPLETA = /^\d+-\d+-\d+$/
const SOLO_CUENTA = /^[\d\s-]*$/
const claveGuardado = (f) => `${f.nombre}|${f.tamano}`
const almacen = (contexto) => `sero.captura.${contexto.idPlaza}.${contexto.idServicio}`
const leerGuardado = (contexto) => {
	try { return JSON.parse(localStorage.getItem(almacen(contexto)) ?? '{}') } catch { return {} }
}
const otroTipo = (t) => (t === 'fachada' ? 'evidencia' : 'fachada')
const fotoMala = (f) => (ES_HEIC.test(f.nombre) ? TEXTO_HEIC : f.tamano > MAX_BYTES ? 'La foto pasa de 8 MB.' : null)

// La visita que se ofrece primero: la más cercana a la hora de la cámara; si no, la más reciente a la que le falta ese tipo.
const ordenar = (opciones, camara) => {
	if (!camara) return opciones
	const t = Date.parse(`${camara}:00Z`)
	return [...opciones].sort((a, b) => Math.abs(Date.parse(`${a.dia}T${a.hora}:00Z`) - t) - Math.abs(Date.parse(`${b.dia}T${b.hora}:00Z`) - t))
}
const porOmision = (opciones, tipo, camara) => {
	const posibles = opciones.filter((o) => o.puede)
	if (camara) return posibles[0] ?? opciones[0] ?? null
	return posibles.find((o) => tipo && o.tiene && !o.tiene[tipo]) ?? posibles[0] ?? opciones[0] ?? null
}
const textoVisita = (o) => `${diaConNombre(o.dia)} ${o.hora} · ${o.gestor} · ${o.proceso}`

const CapturaRapida = ({ contexto, datosCargas, carga, entrega, activa, fechaVisitas, onFecha }) => {
	const [fotos, setFotos] = useState([])
	const [indice, setIndice] = useState(0)
	const [hechas, setHechas] = useState({}) // clave -> { cuenta, tipo, visita, pide_comentario } | { saltada: true }
	const [cuenta, setCuenta] = useState('')
	const [tipo, setTipo] = useState('')
	const [elegida, setElegida] = useState(null) // id_gestion elegido a mano
	const [resuelto, setResuelto] = useState(null) // { cuenta, fila }
	const [confirmar, setConfirmar] = useState('') // estado que ya se avisó: el siguiente Enter sube igual
	const [mensaje, setMensaje] = useState(null) // { tipo, texto }
	const [sugerencias, setSugerencias] = useState([])
	const [sugerida, setSugerida] = useState(-1)
	const [giro, setGiro] = useState(0)
	const [url, setUrl] = useState(null)
	const [dato, setDato] = useState(null) // { clave, sha256, camara }
	const [historial, setHistorial] = useState([]) // claves guardadas, para Ctrl+Z
	const [gestores, setGestores] = useState([])
	const [filtro, setFiltro] = useState({ gestor: '', desde: '', hasta: '' })
	const [leyendo, setLeyendo] = useState(null) // { paso, hechas, total }
	const [arrastrando, setArrastrando] = useState(false)
	const entradaCuenta = useRef(null)
	const zona = useRef(null) // los atajos de una tecla solo valen aquí (no al escribir el comentario o los filtros)
	const inputArchivos = useRef(null)
	const inputCarpeta = useRef(null)

	const foto = fotos[indice] ?? null
	const malo = foto ? fotoMala(foto) : null

	useEffect(() => {
		operacionGestoresFotosRequest(contexto).then(({ data }) => setGestores(data.gestores)).catch(() => setGestores([]))
	}, [contexto])

	// --- Elegir fotos (y recuperar lo ya capturado de esos archivos)
	const cargar = useCallback((nuevas, prellenado = {}) => {
		const guardado = leerGuardado(contexto)
		const recuperadas = {}
		for (const f of nuevas) if (guardado[claveGuardado(f)]) recuperadas[f.clave] = guardado[claveGuardado(f)]
		setFotos(nuevas)
		setHechas({ ...prellenado, ...recuperadas })
		setHistorial(nuevas.filter((f) => recuperadas[f.clave] && !recuperadas[f.clave].saltada).map((f) => f.clave)) // para Ctrl+Z y "repetir"
		setIndice(Math.max(0, nuevas.findIndex((f) => !recuperadas[f.clave])))
		const n = Object.values(recuperadas).filter((x) => !x.saltada).length
		setMensaje(n ? { tipo: 'info', texto: n === 1 ? 'Se recuperó 1 foto que ya habías capturado.' : `Se recuperaron ${numero(n)} fotos que ya habías capturado.` } : null)
	}, [contexto])

	// Fotos sueltas, carpeta, ZIP o lo que se arrastra. Si el nombre cumple la nomenclatura ("CUENTA F 09-12"), la cuenta y el tipo
	// vienen llenos: solo hay que confirmar con Enter.
	const procesar = async (lista) => {
		setMensaje(null)
		setLeyendo({ paso: 'Leyendo los archivos…', hechas: 0, total: 0 })
		try {
			const { fotos: leidas, ignorados } = await leerArchivos(lista)
			if (!leidas.length) {
				setMensaje({ tipo: 'warning', texto: 'No encontré fotos en lo que elegiste.' })
				return
			}
			let conNombre = 0
			for (let k = 0; k < leidas.length; k += 500) {
				setLeyendo({ paso: 'Buscando la cuenta en los nombres', hechas: k, total: leidas.length })
				const parte = leidas.slice(k, k + 500)
				try {
					const { data } = await operacionResolverFotosRequest(contexto, parte.map((f, i) => ({ i, nombre: f.nombre, tamano: f.tamano })))
					for (const r of data.archivos) {
						const f = parte[r.i]
						if (r.cuenta) { f.cuenta = r.cuenta; conNombre++ }
						if (r.tipo) f.tipo = r.tipo
						if (r.fecha_origen === 'nombre') f.fecha = r.fecha // la fecha propia del nombre gana sobre la de toda la carga
					}
				} catch {
					// sin leer los nombres: se captura a mano
				}
			}
			cargar(leidas)
			const notas = []
			if (conNombre) notas.push(`${numero(conNombre)} ${conNombre === 1 ? 'foto trae' : 'fotos traen'} la cuenta en su nombre: solo confirma con Enter.`)
			if (ignorados) notas.push(`${numero(ignorados)} ${ignorados === 1 ? 'archivo no es foto y se ignoró' : 'archivos no son fotos y se ignoraron'}.`)
			if (notas.length) setMensaje((m) => ({ tipo: 'info', texto: [m?.texto, ...notas].filter(Boolean).join(' ') }))
		} catch (err) {
			setMensaje({ tipo: 'error', texto: err?.message || 'No se pudieron leer los archivos.' })
		} finally {
			setLeyendo(null)
		}
	}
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

	// Las que vienen "por revisar" de Archivos con nombre.
	useEffect(() => {
		if (!entrega) return
		cargar(entrega.fotos)
	}, [entrega, cargar])

	// --- La foto actual: imagen, huella, hora de cámara y lo que ya se había capturado
	useEffect(() => {
		if (!foto) return undefined
		let vigente = true
		let creada = null
		setUrl(null)
		setDato(null)
		setGiro(0)
		if (fotoMala(foto)) return undefined
		foto.leer().then(async (blob) => {
			if (!vigente) return
			creada = URL.createObjectURL(blob)
			setUrl(creada)
			const [sha256, camara] = await Promise.all([huella(blob), horaDeCamara(blob)])
			if (vigente) setDato({ clave: foto.clave, sha256, camara })
		}).catch(() => vigente && setMensaje({ tipo: 'error', texto: 'No se pudo abrir esa foto.' }))
		return () => { vigente = false; if (creada) URL.revokeObjectURL(creada) }
	}, [foto])

	const claveFoto = foto?.clave
	useEffect(() => {
		if (!foto) return
		const h = hechas[foto.clave]
		setCuenta(h && !h.saltada ? h.cuenta : foto.cuenta ?? '')
		setTipo(h && !h.saltada ? h.tipo : foto.tipo ?? '')
		setElegida(h && !h.saltada ? h.visita.id_gestion : null)
		setResuelto(null)
		setConfirmar('')
		setSugerencias([])
		setSugerida(-1)
		entradaCuenta.current?.focus()
	}, [claveFoto]) // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => { if (activa && foto) entradaCuenta.current?.focus() }, [activa]) // eslint-disable-line react-hooks/exhaustive-deps

	// --- Autocompletado
	const filtros = useMemo(() => Object.fromEntries(Object.entries(filtro).filter(([, v]) => v)), [filtro])
	const conFiltro = Object.keys(filtros).length > 0
	useEffect(() => {
		const q = cuenta.trim()
		if (!foto || q === resuelto?.cuenta || (!conFiltro && q.length < 4)) { setSugerencias([]); return undefined }
		const t = setTimeout(async () => {
			try {
				const { data } = await operacionCuentasFotosRequest(contexto, q, filtros)
				setSugerencias(data.cuentas.filter((c) => c.cuenta !== q))
				setSugerida(-1)
			} catch {
				setSugerencias([])
			}
		}, 250)
		return () => clearTimeout(t)
	}, [cuenta, filtros, conFiltro, contexto, claveFoto]) // eslint-disable-line react-hooks/exhaustive-deps

	// --- A qué visita iría
	const resolver = useCallback(async (c, t, idGestion) => {
		const { data } = await operacionResolverFotosRequest(contexto, [{
			i: 0, nombre: foto.nombre, tamano: foto.tamano, sha256: dato?.sha256 ?? null, cuenta: c, tipo: t || undefined, id_gestion: idGestion ?? undefined,
			dia: foto.fecha || undefined,
		}], { todas_las_opciones: true, fecha_global: fechaVisitas || undefined })
		const fila = data.archivos[0]
		const opciones = ordenar(fila.opciones, dato?.camara)
		// Con fecha (la del nombre o la de toda la carga) solo vale la visita de ese día: si no hay, el servidor dice por qué.
		const dia = fila.fecha
		const delDia = dia ? opciones.filter((o) => o.dia === dia) : null
		const visita = opciones.find((o) => o.id_gestion === idGestion) ?? (delDia ? porOmision(delDia, t, dato?.camara) : porOmision(opciones, t, dato?.camara))
		// El estado ("ya tiene", "ya subida") es de la visita que revisó el servidor: si se propone otra, se pregunta por ella.
		const otraVisita = Boolean(t && visita && visita.id_gestion !== fila.visita?.id_gestion)
		return { cuenta: c, tipo: t, idGestion: visita?.id_gestion ?? null, otraVisita, fila: { ...fila, opciones, visita } }
	}, [contexto, foto, dato, fechaVisitas])

	useEffect(() => {
		const c = cuenta.trim()
		if (!foto || malo || !dato || dato.clave !== foto.clave || !CUENTA_COMPLETA.test(c)) { setResuelto(null); return undefined }
		let vigente = true
		const t = setTimeout(async () => {
			try {
				let r = await resolver(c, tipo, elegida)
				if (r.otraVisita) r = await resolver(c, tipo, r.idGestion)
				if (vigente) { setResuelto(r); setConfirmar('') }
			} catch (e) {
				if (vigente) setMensaje({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo buscar la cuenta.') })
			}
		}, 300)
		return () => { vigente = false; clearTimeout(t) }
	}, [cuenta, tipo, elegida, dato, resolver]) // eslint-disable-line react-hooks/exhaustive-deps

	// --- Guardar, saltar, regresar, deshacer
	const persistir = (f, valor) => {
		const g = leerGuardado(contexto)
		if (valor) g[claveGuardado(f)] = valor
		else delete g[claveGuardado(f)]
		localStorage.setItem(almacen(contexto), JSON.stringify(g))
	}
	const siguiente = (marcadas) => {
		const despues = fotos.findIndex((f, i) => i > indice && !marcadas[f.clave])
		const antes = fotos.findIndex((f) => !marcadas[f.clave])
		setIndice(despues >= 0 ? despues : antes >= 0 ? antes : Math.min(indice + 1, fotos.length - 1))
	}
	const anterior = historial.length ? hechas[historial.at(-1)] : null

	const guardar = async () => {
		if (!foto) return
		if (malo) { saltar(); return }
		const c = cuenta.trim()
		if (!c) {
			// Enter con la cuenta vacía: repite la anterior y propone el otro tipo.
			if (!anterior) { setMensaje({ tipo: 'warning', texto: 'Escribe la cuenta.' }); return }
			setCuenta(anterior.cuenta)
			setTipo(otroTipo(anterior.tipo))
			setElegida(anterior.visita.id_gestion)
			setMensaje({ tipo: 'info', texto: 'Se repitió la cuenta anterior. Enter para guardar.' })
			return
		}
		if (!tipo) { setMensaje({ tipo: 'warning', texto: 'Elige el tipo: F fachada o E evidencia.' }); return }
		if (!dato) return
		let r = resuelto
		if (!r || r.cuenta !== c || r.tipo !== tipo) {
			try {
				r = await resolver(c, tipo, elegida)
				if (r.otraVisita) r = await resolver(c, tipo, r.idGestion)
				setResuelto(r)
			} catch (e) {
				setMensaje({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo buscar la cuenta.') })
				return
			}
		}
		const { fila } = r
		if (!fila.visita) { setMensaje({ tipo: 'warning', texto: fila.mensaje ?? 'No encontré una visita para esa cuenta.' }); return }
		if (!fila.visita.puede) { setMensaje({ tipo: 'error', texto: fila.visita.motivo }); return }
		if (fila.estado === 'ya_subida' || fila.estado === 'formato' || fila.estado === 'grande') { setMensaje({ tipo: 'error', texto: fila.mensaje }); return }
		const repetida = fotos.some((f) => f.clave !== foto.clave && hechas[f.clave]?.sha256 && hechas[f.clave].sha256 === dato.sha256 && hechas[f.clave].visita.id_gestion === fila.visita.id_gestion && hechas[f.clave].tipo === tipo)
		if (repetida) { setMensaje({ tipo: 'error', texto: 'Ese mismo archivo ya está en tus fotos capturadas para esa visita.' }); return }
		if (['ya_tiene', 'en_otra', 'en_esta_visita'].includes(fila.estado) && confirmar !== fila.estado) {
			setConfirmar(fila.estado)
			setMensaje({ tipo: 'warning', texto: `${fila.mensaje} Enter otra vez para subirla igual, o Esc para saltarla.` })
			return
		}
		const valor = { cuenta: c, tipo, visita: fila.visita, pide_comentario: fila.visita.pide_comentario, sha256: dato.sha256 }
		const marcadas = { ...hechas, [foto.clave]: valor }
		setHechas(marcadas)
		setHistorial((h) => [...h.filter((k) => k !== foto.clave), foto.clave])
		persistir(foto, valor)
		setMensaje(null)
		siguiente(marcadas)
	}
	const saltar = () => {
		if (!foto) return
		// Revisando una ya guardada (con ←): Esc solo avanza; no la descarta.
		if (hechas[foto.clave] && !hechas[foto.clave].saltada) {
			setMensaje(null)
			setIndice((i) => Math.min(i + 1, fotos.length - 1))
			return
		}
		const marcadas = { ...hechas, [foto.clave]: { saltada: true } }
		setHechas(marcadas)
		setMensaje(null)
		siguiente(marcadas)
	}
	const quitar = (clave) => {
		const f = fotos.find((x) => x.clave === clave)
		setHechas((h) => { const n = { ...h }; delete n[clave]; return n })
		setHistorial((h) => h.filter((k) => k !== clave))
		if (f) persistir(f, null)
	}
	const deshacer = () => {
		const clave = historial.at(-1)
		if (!clave) return
		const i = fotos.findIndex((f) => f.clave === clave)
		quitar(clave)
		if (i >= 0) setIndice(i)
		setMensaje({ tipo: 'info', texto: 'Se quitó la última que guardaste.' })
	}

	const elegirSugerencia = (s) => {
		setCuenta(s.cuenta)
		setElegida(null)
		setSugerencias([])
		setSugerida(-1)
		entradaCuenta.current?.focus()
	}

	const teclado = (e) => {
		if (!foto) return
		const enCuenta = e.target === entradaCuenta.current
		const escribiendo = enCuenta && cuenta !== ''
		const tecla = e.key.toLowerCase()
		if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			e.preventDefault()
			document.querySelector('[data-atajo="captura"]')?.click()
			return
		}
		if (!zona.current?.contains(e.target)) return
		if ((e.ctrlKey || e.metaKey) && tecla === 'z' && !escribiendo) {
			e.preventDefault()
			deshacer()
		} else if (e.ctrlKey || e.metaKey || e.altKey) {
			// atajos del navegador
		} else if (e.key === 'Escape') {
			e.preventDefault()
			if (sugerencias.length) { setSugerencias([]); setSugerida(-1) } else saltar()
		} else if (e.key === 'ArrowLeft' && !escribiendo && e.target.type !== 'radio') {
			e.preventDefault()
			setIndice((i) => Math.max(0, i - 1))
		} else if (['f', 'e', 'r'].includes(tecla) && (!enCuenta || SOLO_CUENTA.test(cuenta)) && e.target.tagName !== 'BUTTON') {
			e.preventDefault()
			if (tecla === 'r') setGiro((g) => (g + 90) % 360)
			else { setTipo(tecla === 'f' ? 'fachada' : 'evidencia'); setSugerencias([]) }
		} else if (enCuenta && sugerencias.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
			e.preventDefault()
			setSugerida((i) => (e.key === 'ArrowDown' ? (i + 1) % sugerencias.length : i <= 0 ? sugerencias.length - 1 : i - 1))
		} else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
			e.preventDefault()
			if (enCuenta && sugerida >= 0 && sugerencias[sugerida]) elegirSugerencia(sugerencias[sugerida])
			else guardar()
		}
	}

	const listas = fotos.filter((f) => hechas[f.clave] && !hechas[f.clave].saltada)
	const saltadas = fotos.filter((f) => hechas[f.clave]?.saltada).length
	const porCapturar = fotos.filter((f) => !hechas[f.clave]).length
	const terminado = fotos.length > 0 && fotos.every((f) => hechas[f.clave])

	const subir = async (motivo, comentario) => {
		setMensaje(null)
		const items = listas.map((f) => {
			const h = hechas[f.clave]
			return {
				clave: f.clave, nombre: f.nombre, tamano: f.tamano, cuenta: h.cuenta, dia: h.visita.dia, tipo: h.tipo, id_gestor: h.visita.id_gestor,
				id_proceso: h.visita.id_proceso, id_gestion: h.visita.id_gestion, sha256: h.sha256, leer: f.leer,
			}
		})
		const subidas = await carga.subir({ forma: 'captura', motivo, comentario, items })
		for (const f of fotos) if (subidas.has(f.clave)) persistir(f, null)
		const quedan = fotos.filter((f) => !subidas.has(f.clave))
		setFotos(quedan)
		setHechas((h) => Object.fromEntries(Object.entries(h).filter(([k]) => !subidas.has(k))))
		setHistorial([])
		setIndice(0)
	}

	const fila = resuelto?.cuenta === cuenta.trim() ? resuelto.fila : null

	return (
		<Box onKeyDown={teclado}>
			<Tarjeta sx={{ mb: 2 }}>
			<FechaVisitas id="fecha-visitas-captura" valor={fechaVisitas} onCambio={onFecha} deshabilitado={Boolean(leyendo) || Boolean(carga.subida?.enCurso)} />
			<Box
				data-ayuda="fotos-captura"
				onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
				onDragLeave={() => setArrastrando(false)}
				onDrop={soltar}
				sx={{ border: `1px dashed ${arrastrando ? colores.marino : colores.borde}`, bgcolor: arrastrando ? colores.seleccion : colores.banda, borderRadius: esquinas.control, p: 2 }}
			>
				<Typography sx={{ color: colores.tinta, mb: 1.5 }}>Arrastra aquí las fotos, una carpeta o un ZIP.</Typography>
			<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
				<Button variant={fotos.length ? 'outlined' : 'contained'} startIcon={<IconoZip />} disabled={Boolean(leyendo) || carga.subida?.enCurso} onClick={() => inputArchivos.current?.click()}>{leyendo ? 'Leyendo…' : 'Elegir fotos o ZIP'}</Button>
				<Button variant="outlined" startIcon={<IconoCarpeta />} disabled={Boolean(leyendo) || carga.subida?.enCurso} onClick={() => inputCarpeta.current?.click()}>Elegir carpeta</Button>
				<input ref={inputArchivos} type="file" hidden multiple accept={`${ACEPTA},.zip,application/zip`} onChange={tomar} aria-label="Fotos para captura rápida" />
				<input ref={inputCarpeta} type="file" hidden multiple webkitdirectory="" onChange={tomar} aria-label="Carpeta para captura rápida" />
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Para fotos sin nombre ni texto. Se usa solo con teclado.</Typography>
			</Box>
			</Box>
			{leyendo && (
				<Box sx={{ mt: 2 }} aria-live="polite">
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 0.5 }}>{leyendo.paso}{leyendo.total ? `: ${numero(leyendo.hechas)} de ${numero(leyendo.total)}` : ''}</Typography>
					<LinearProgress variant={leyendo.total ? 'determinate' : 'indeterminate'} value={leyendo.total ? (leyendo.hechas / leyendo.total) * 100 : 0} sx={{ height: 6, borderRadius: esquinas.pildora }} />
				</Box>
			)}
			<Box component="details" sx={{ mt: 2 }}>
				<Box component="summary" sx={{ fontSize: letra.cuerpo, color: colores.marino, cursor: 'pointer' }}>Ayuda para encontrar la cuenta (opcional): gestor y días{conFiltro ? ' · activa' : ''}</Box>
				<Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1.5 }}>
					<TextField select size="small" label="Gestor" value={filtro.gestor} onChange={(e) => setFiltro((f) => ({ ...f, gestor: e.target.value }))} sx={{ minWidth: 240 }}>
						<MenuItem value="">Cualquiera</MenuItem>
						{gestores.map((g) => <MenuItem key={g.id} value={g.id}>{g.nombre}</MenuItem>)}
					</TextField>
					<TextField type="date" size="small" label="Visitas desde" InputLabelProps={{ shrink: true }} value={filtro.desde} onChange={(e) => setFiltro((f) => ({ ...f, desde: e.target.value }))} />
					<TextField type="date" size="small" label="hasta" InputLabelProps={{ shrink: true }} value={filtro.hasta} onChange={(e) => setFiltro((f) => ({ ...f, hasta: e.target.value }))} />
					<Typography sx={{ fontSize: letra.nota, color: colores.texto3, alignSelf: 'center' }}>Primero se ofrecen las cuentas a las que les falta una foto.</Typography>
				</Box>
			</Box>
			</Tarjeta>

			{mensaje && <Alert severity={mensaje.tipo} onClose={() => setMensaje(null)} sx={{ mb: 2 }}>{mensaje.texto}</Alert>}
			<Avance subida={carga.subida} onDetener={carga.detener} onCerrar={carga.limpiar} />

			{!foto ? (
				<EstadoPantalla icono={IconoCarpeta} titulo="Elige las fotos que vas a capturar" descripcion="Verás cada foto en grande: escribe la cuenta, F o E y Enter." />
			) : (
				<Tarjeta aria-label="Capturar las fotos">
					<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 1 }}>
						<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }} aria-live="polite">
							{numero(fotos.length)} {fotos.length === 1 ? 'foto' : 'fotos'} · {numero(listas.length)} {listas.length === 1 ? 'lista' : 'listas'} · {numero(porCapturar)} por capturar · {numero(saltadas)} {saltadas === 1 ? 'saltada' : 'saltadas'}
						</Typography>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Enter guardar · F / E tipo · Esc saltar · ← anterior · Ctrl+Z deshacer · R girar · Ctrl+Enter subir</Typography>
					</Box>
					<LinearProgress variant="determinate" value={fotos.length ? ((listas.length + saltadas) / fotos.length) * 100 : 0} aria-label="Avance de la captura" sx={{ height: 6, borderRadius: esquinas.pildora, mb: 2, bgcolor: colores.seleccion, '& .MuiLinearProgress-bar': { bgcolor: colores.marino } }} />
					{terminado && <Alert severity="success" sx={{ mb: 2 }}>Terminaste de capturar. Revisa abajo y presiona “Subir” (o Ctrl+Enter).</Alert>}
					<Box ref={zona} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
						<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
							{malo ? <Typography sx={{ color: colores.error, p: 2, textAlign: 'center' }}>{malo} Presiona Enter o Esc para seguir.</Typography>
								: url ? <Box component="img" src={url} alt={`Foto ${indice + 1}: ${foto.nombre}`} sx={{ maxWidth: giro % 180 ? 420 : '100%', maxHeight: giro % 180 ? '70%' : '100%', objectFit: 'contain', transform: `rotate(${giro}deg)` }} />
									: <Skeleton variant="rectangular" width="100%" height="100%" />}
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
							<Typography sx={{ ...mono, color: colores.texto3, fontSize: letra.nota, wordBreak: 'break-all' }}>
								Foto {numero(indice + 1)} de {numero(fotos.length)} · {foto.nombre}{dato?.camara ? ` · cámara ${diaConNombre(dato.camara)} ${dato.camara.slice(11, 16)}` : ''}
							</Typography>
							<Campo id="captura-cuenta" etiqueta="Cuenta (ej. 101-1-338080)">
								<TextField
									id="captura-cuenta" inputRef={entradaCuenta} fullWidth size="small" value={cuenta} autoComplete="off"
									onChange={(e) => { setCuenta(e.target.value); setElegida(null); setMensaje(null) }}
									inputProps={{ role: 'combobox', 'aria-expanded': sugerencias.length > 0, 'aria-controls': 'captura-sugerencias', 'aria-activedescendant': sugerida >= 0 ? `captura-op-${sugerida}` : undefined, inputMode: 'numeric' }}
								/>
								{sugerencias.length > 0 && (
									<Box id="captura-sugerencias" role="listbox" sx={{ bgcolor: colores.flotante, border: `1px solid ${colores.borde}`, borderRadius: esquinas.tarjeta, boxShadow: sombras.lista, mt: 0.5, p: 0.5, maxHeight: 220, overflowY: 'auto' }}>
										{sugerencias.map((s, i) => (
											<ButtonBase key={s.cuenta} id={`captura-op-${i}`} role="option" aria-selected={i === sugerida} tabIndex={-1} onClick={() => elegirSugerencia(s)}
												sx={{ display: 'block', width: '100%', textAlign: 'left', px: 1.5, py: 0.75, borderRadius: esquinas.control, bgcolor: i === sugerida ? colores.seleccion : 'transparent', '&:hover': { bgcolor: colores.seleccion } }}>
												<Typography sx={{ ...mono, color: colores.tinta }}>{s.cuenta}{s.falta?.length ? ` · falta ${s.falta.map((t) => TIPO_TEXTO[t].toLowerCase()).join(' y ')}` : ''}</Typography>
												<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{s.direccion ?? 'Sin dirección'}</Typography>
											</ButtonBase>
										))}
									</Box>
								)}
							</Campo>
							<Campo id="captura-tipo" etiqueta="Tipo">
								<RadioGroup row id="captura-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
									<FormControlLabel value="fachada" control={<Radio size="small" />} label="Fachada (F)" />
									<FormControlLabel value="evidencia" control={<Radio size="small" />} label="Evidencia (E)" />
								</RadioGroup>
							</Campo>
							<Box>
								<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, mb: 0.5 }} id="captura-visita">Visita</Typography>
								{!CUENTA_COMPLETA.test(cuenta.trim()) ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Aparece al escribir la cuenta completa.</Typography>
									: !fila ? <Skeleton height={40} />
										: !fila.opciones.length ? <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso }}>{fila.mensaje}</Typography>
											: (
												<>
												{!fila.visita && fila.mensaje && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso, mb: 0.5 }}>{fila.mensaje}</Typography>}
												<RadioGroup aria-labelledby="captura-visita" value={fila.visita?.id_gestion ?? ''} onChange={(e) => setElegida(Number(e.target.value))}>
													{fila.opciones.map((o) => (
														<FormControlLabel key={o.id_gestion} value={o.id_gestion} disabled={!o.puede} control={<Radio size="small" />}
															label={<Box component="span" sx={{ fontSize: letra.apoyo }}>{textoVisita(o)}{o.tiene && !o.tiene.fachada ? ' · sin fachada' : ''}{o.tiene && !o.tiene.evidencia ? ' · sin evidencia' : ''}{o.puede ? '' : ` · ${o.motivo}`}</Box>} />
													))}
												</RadioGroup>
												</>
											)}
								{fila?.nota && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.5 }}>{fila.nota}</Typography>}
								{fila && ['ya_tiene', 'en_otra', 'en_esta_visita', 'ya_subida'].includes(fila.estado) && <Box sx={{ mt: 0.5 }}><ChipEstado tipo="advertencia">{fila.mensaje}</ChipEstado></Box>}
							</Box>
							<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
								<Button variant={listas.length ? 'outlined' : 'contained'} onClick={guardar} disabled={carga.subida?.enCurso}>Guardar y seguir (Enter)</Button>
								<Button onClick={saltar}>Saltar (Esc)</Button>
							</Box>
						</Box>
					</Box>
				</Tarjeta>
			)}

			{listas.length > 0 && (
				<Tarjeta aria-label="Capturadas, por subir" sx={{ mt: 2 }}>
					<Typography sx={{ fontWeight: 500, color: colores.tinta, mb: 1.5 }}>Capturadas, por subir</Typography>
					<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
						{listas.map((f) => (
							<Box key={f.clave} sx={{ display: 'flex', gap: 1, alignItems: 'center', border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, p: 0.75 }}>
								<Miniatura leer={f.leer} nombre={f.nombre} />
								<Box>
									<Typography sx={{ ...mono, fontSize: letra.nota }}>{hechas[f.clave].cuenta}</Typography>
									<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{TIPO_TEXTO[hechas[f.clave].tipo]} · {diaConNombre(hechas[f.clave].visita.dia)}</Typography>
								</Box>
								<IconButton size="small" aria-label={`Quitar la foto de ${hechas[f.clave].cuenta}`} onClick={() => quitar(f.clave)} sx={{ width: 32, height: 32 }}><CloseIcon sx={{ fontSize: iconos.chico }} /></IconButton>
							</Box>
						))}
					</Box>
				</Tarjeta>
			)}

			<BarraSubir
				cantidad={listas.length}
				motivos={datosCargas?.motivos?.foto ?? []}
				motivoPorDefecto={datosCargas?.motivo_por_forma?.captura}
				comentarioObligatorio={listas.some((f) => hechas[f.clave].pide_comentario) ? 'Hay visitas de hace más de 90 días: explica en el comentario por qué se agregan.' : null}
				bloqueo={listas.length > (datosCargas?.max_por_lote ?? 500) ? `Una carga puede tener hasta ${numero(datosCargas?.max_por_lote ?? 500)} fotos: quita algunas y súbelas en dos cargas.` : null}
				ocupado={Boolean(carga.subida?.enCurso)}
				atajo="captura"
				onSubir={subir}
			/>
		</Box>
	)
}

CapturaRapida.propTypes = {
	contexto: PropTypes.object.isRequired,
	datosCargas: PropTypes.object,
	carga: PropTypes.object.isRequired,
	entrega: PropTypes.object,
	activa: PropTypes.bool,
	fechaVisitas: PropTypes.string,
	onFecha: PropTypes.func.isRequired,
}

export default CapturaRapida

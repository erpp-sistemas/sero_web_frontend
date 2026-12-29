// S06 Pagos válidos (beta) (/pagos-validos-beta). Plan: docs/sprints/S06-pagos-validos-beta-plan.md (partes c, d y e).
// Módulo nuevo en paralelo: Reportes › Pagos válidos (el actual) no se toca (regla 12). Mismo cálculo que el actual, comparado
// campo por campo; aquí se ve como lista de trabajo: focos con contador y monto, válidos incompletos con lo que les falta, la
// revisión de cada cuenta DENTRO del módulo y "Descargar Excel para Fichas" con el formato de siempre.
// Filtros, foco, búsqueda, página y la fila abierta viven en la URL (se puede recargar o compartir el enlace). Al volver de la
// revisión (botón o "Atrás" del navegador) la lista conserva el cálculo y la posición; solo se recalcula la cuenta que cambió.
// S06-f: miniaturas de la fachada y la evidencia principales en cada fila (perezosas), filtro "Sin revisar", recorrido fijo de
// Anterior/Siguiente (la lista con la que se entró, aunque la cuenta cambie de foco) y aviso al volver de qué cuentas cambiaron.
// S08-a1: los días válidos los elige la persona; arrancan en lo último que calculó en esa plaza y servicio (hooks/useDiasPagos.js) y
// siempre van en la URL.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import {
	Alert, Box, Button, ButtonBase, Checkbox, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Link,
	Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography, useMediaQuery,
} from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import TemaSero from '../../tema/TemaSero'
import { colores, esquinas, estiloPagina, iconos, letra, pesoLetra } from '../../tema/nombres'
import { Pill, Tarjeta } from '../../components/piezas'
import { estiloTarjeta, fijaDerecha, fijaDerechaEncabezado, fijaIzquierda, fijaIzquierdaEncabezado, filaSolida, tablaAlFinal, tablaEnTarjeta } from '../../components/piezas/estilos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { diasDeTexto, diasValidos, enDias, usePreferenciaDias } from '../../hooks/useDiasPagos'
import SelectorDias from '../../components/pagos/SelectorDias'
import useContexto from '../../hooks/useContexto'
import { setContexto } from '../../features/contexto/contextoSlice'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { pagosBetaCuentaRequest, pagosBetaExcelRequest, pagosBetaTableroRequest } from '../../api/pagosValidosBeta'
import { ChipEstado, EncabezadoPagina, EsqueletoTabla, EstadoPantalla } from '../usuarios/componentes/comunes'
import Revision from './Revision'
import Miniatura from './Miniatura'
import { ESTADO_FOCO, FALTA_TEXTO, claveFila, cuandoFue, fechaCorta, focosDe, hoyMexico, mono, numero, pesos, tnum } from './comun'

const POR_PAGINA = 50

// El nombre se arma aquí (el navegador no deja leer Content-Disposition entre dominios): el mismo que pone el servidor.
const descargarBlob = (data, nombre) => {
	const url = URL.createObjectURL(data)
	const a = document.createElement('a')
	a.href = url
	a.download = nombre
	a.click()
	URL.revokeObjectURL(url)
}
// Un error de una petición blob trae el JSON del mensaje dentro del blob.
const mensajeDeBlob = async (e, porDefecto) => {
	try {
		const texto = await e?.response?.data?.text?.()
		if (texto) return JSON.parse(texto).message ?? porDefecto
	} catch {
		// sin mensaje legible
	}
	return mensajeDeError(e, porDefecto)
}
const ordenGrupos = (a, b) => (a.cuenta < b.cuenta ? -1 : a.cuenta > b.cuenta ? 1 : String(a.fecha_gestion ?? '').localeCompare(String(b.fecha_gestion ?? '')))
const contenedor = () => document.querySelector('main.content') ?? document.scrollingElement

const PagosValidosBeta = () => {
	const { puede, cargando: cargandoPermisos, error: errorPermisos } = useMisPermisos()
	const { plaza, servicio } = useContexto()
	const angosta = useMediaQuery('(max-width: 1199.95px)') // a 1024 px las 6 columnas caben con miniaturas chicas
	const dispatch = useDispatch()
	const navigate = useNavigate()
	const location = useLocation()
	const [busqueda, setBusqueda] = useSearchParams()
	const procesosServicio = useMemo(() => servicio?.procesos ?? [], [servicio])
	const puedeVer = puede('pagos_validos_beta', 'read')
	const puedeExportar = puede('pagos_validos_beta', 'export')

	// --- Lo que dice la URL
	const url = {
		plaza: Number(busqueda.get('plaza')) || null,
		servicio: Number(busqueda.get('servicio')) || null,
		desde: busqueda.get('desde'),
		hasta: busqueda.get('hasta'),
		dias: diasDeTexto(busqueda.get('dias')) || null,
		procesos: (busqueda.get('procesos') ?? '').split(',').map(Number).filter((x) => Number.isInteger(x) && x > 0),
		foco: busqueda.get('foco'),
		falta: busqueda.get('falta') ?? '',
		q: busqueda.get('q') ?? '',
		p: Math.max(0, Number(busqueda.get('p')) || 0),
		cuenta: busqueda.get('cuenta'),
		g: busqueda.get('g') ?? '',
		rev: ['sin', 'si'].includes(busqueda.get('rev')) ? busqueda.get('rev') : '',
		foto: ['fachada', 'evidencia'].includes(busqueda.get('foto')) ? busqueda.get('foto') : null,
	}
	const pideCalculo = Boolean(url.plaza && url.servicio && url.desde && url.hasta && url.procesos.length)
	const hayCalculo = pideCalculo && Boolean(url.dias)
	const claveUrl = hayCalculo ? `${url.plaza}|${url.servicio}|${url.procesos.join(',')}|${url.dias}|${url.desde}|${url.hasta}` : null
	const cambiarUrl = useCallback((cambios, opciones = { replace: true }) => {
		setBusqueda((previa) => {
			const n = new URLSearchParams(previa)
			for (const [k, v] of Object.entries(cambios)) {
				if (v === null || v === undefined || v === '' || (k === 'p' && v === 0)) n.delete(k)
				else n.set(k, String(v))
			}
			return n
		}, opciones)
	}, [setBusqueda])

	// --- Formulario (borrador): se llena con la URL y se aplica con "Calcular"
	const hoy = hoyMexico()
	const [desde, setDesde] = useState(url.desde ?? `${hoy.slice(0, 8)}01`)
	const [hasta, setHasta] = useState(url.hasta ?? hoy)
	const [borrador, setBorrador] = useState(url.dias ?? undefined) // undefined = lo recordado; null = "Otro" sin escribir
	const eligio = useRef(false) // solo se recuerda lo que la persona eligió, no los días de un enlace
	const preferencia = usePreferenciaDias({ idPlaza: plaza?.id_plaza, idServicio: servicio?.id_servicio, activo: puedeVer })
	const [procesos, setProcesos] = useState(url.procesos)

	const [datos, setDatos] = useState(null) // { clave, parametros, focosServidor, grupos, ms }
	const [cargando, setCargando] = useState(false)
	const [error, setError] = useState(null)
	const [ayuda, setAyuda] = useState(false)
	const [descarga, setDescarga] = useState(null) // { estado, tipo, texto }
	const [confirmarExcel, setConfirmarExcel] = useState(false)
	const scrollLista = useRef(null)
	// Recorrido de la revisión: las filas (cuenta|gestión) de la lista con la que se entró, en su orden. Se guarda también en la
	// sesión del navegador para que recargar la revisión no lo pierda.
	const [recorrido, setRecorrido] = useState(() => {
		try { return JSON.parse(sessionStorage.getItem('pvb-recorrido') ?? 'null') } catch { return null }
	})
	// Cambios de foco por cuenta mientras se revisa: clave -> { de, a }. Al volver a la lista se avisa y se limpia.
	const cambiosFoco = useRef(new Map())
	const [avisoCambios, setAvisoCambios] = useState(null)

	// Plaza y servicio: un enlace compartido trae los suyos y se ponen en el selector; si después la persona cambia el selector,
	// el cálculo anterior ya no aplica.
	const primera = useRef(true)
	useEffect(() => {
		if (!plaza || !servicio) return
		if (primera.current) {
			primera.current = false
			if (url.plaza && url.servicio && (url.plaza !== plaza.id_plaza || url.servicio !== servicio.id_servicio)) {
				dispatch(setContexto({ id_plaza: url.plaza, id_servicio: url.servicio, id_proceso: null }))
				return
			}
			if (!url.procesos.length) setProcesos(procesosServicio.map((p) => p.id_proceso))
			return
		}
		if (url.plaza !== plaza.id_plaza || url.servicio !== servicio.id_servicio) {
			setDatos(null)
			setError(null)
			setProcesos(procesosServicio.map((p) => p.id_proceso))
			setBorrador(undefined)
			eligio.current = false
			if (pideCalculo) setBusqueda(new URLSearchParams(), { replace: true })
		}
	}, [plaza?.id_plaza, servicio?.id_servicio]) // eslint-disable-line react-hooks/exhaustive-deps

	// Un enlace sin días (viejo o recortado) calcula con lo recordado.
	const diasRecordados = preferencia.pref?.dias ?? null
	useEffect(() => {
		if (pideCalculo && !url.dias && diasRecordados && url.plaza === plaza?.id_plaza && url.servicio === servicio?.id_servicio) cambiarUrl({ dias: diasRecordados })
	}, [pideCalculo, url.dias, diasRecordados, plaza?.id_plaza, servicio?.id_servicio]) // eslint-disable-line react-hooks/exhaustive-deps

	const filtrosDe = (u) => ({ idPlaza: u.plaza, idServicio: u.servicio, procesos: u.procesos, dias: u.dias, desde: u.desde, hasta: u.hasta })
	const filtros = useMemo(() => (hayCalculo ? filtrosDe(url) : null), [claveUrl]) // eslint-disable-line react-hooks/exhaustive-deps

	// Calcula lo que dice la URL (al presionar Calcular, al recargar o al abrir un enlace). Si ya está calculado, no repite.
	const pedida = useRef(null)
	useEffect(() => {
		if (!claveUrl || !puedeVer || !plaza || url.plaza !== plaza.id_plaza || url.servicio !== servicio?.id_servicio) return
		if (datos?.clave === claveUrl || pedida.current === claveUrl) return
		pedida.current = claveUrl
		setCargando(true)
		setError(null)
		setDescarga(null)
		pagosBetaTableroRequest(filtros)
			.then(({ data }) => {
				if (pedida.current !== claveUrl) return
				setDatos({ clave: claveUrl, parametros: data.parametros, focosServidor: data.focos, grupos: data.grupos, ms: data.ms })
				if (!url.foco) {
					const n = Object.fromEntries(data.focos.map((f) => [f.clave, f.n]))
					cambiarUrl({ foco: n.incompletos ? 'incompletos' : n.listos ? 'listos' : 'todos' })
				}
			})
			.catch((e) => {
				if (pedida.current !== claveUrl) return
				setDatos(null)
				setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo calcular. Intenta de nuevo.') })
			})
			.finally(() => { if (pedida.current === claveUrl) { setCargando(false); pedida.current = null } })
	}, [claveUrl, puedeVer, plaza?.id_plaza, servicio?.id_servicio]) // eslint-disable-line react-hooks/exhaustive-deps

	const diasElegidos = borrador === undefined ? diasRecordados : borrador
	const errorFiltros = (() => {
		if (!desde || !hasta) return 'Elige las dos fechas.'
		if (desde > hasta) return 'La fecha inicial va antes que la final.'
		if (desde.slice(0, 7) !== hasta.slice(0, 7)) return 'El periodo debe quedar dentro de un mes (completo o del día X al Y).'
		if (!preferencia.pref) return null // el selector dice si carga o falló
		if (!diasValidos(diasElegidos, preferencia.pref)) return `Escribe los días válidos (de ${preferencia.pref.minimo} a ${preferencia.pref.maximo}).`
		if (!procesos.length) return 'Elige al menos un proceso.'
		return null
	})()
	const calcular = () => {
		if (!plaza || !servicio || errorFiltros || !preferencia.pref) return
		if (eligio.current) preferencia.recordar(diasElegidos)
		eligio.current = false
		const nueva = { plaza: plaza.id_plaza, servicio: servicio.id_servicio, desde, hasta, dias: diasElegidos, procesos: [...procesos].sort((a, b) => a - b).join(',') }
		const clave = `${nueva.plaza}|${nueva.servicio}|${nueva.procesos}|${nueva.dias}|${nueva.desde}|${nueva.hasta}`
		if (url.q) Object.assign(nueva, { foco: 'todos', q: url.q }) // S13-2b: se sigue buscando la misma cuenta al cambiar de mes
		if (clave === datos?.clave) { setDatos(null); pedida.current = null } // "Calcular" otra vez: vuelve a pedir
		setBusqueda(new URLSearchParams(Object.entries(nueva).map(([k, v]) => [k, String(v)])), { replace: false })
	}

	// Recalcula solo una cuenta (tras arreglar sus fotos, su ubicación o su posición) y la pone en la lista.
	const recalcularCuenta = useCallback(async (cuenta) => {
		if (!filtros) return
		try {
			const { data } = await pagosBetaCuentaRequest(filtros, cuenta)
			setDatos((d) => {
				if (!d) return d
				const antes = new Map(d.grupos.filter((g) => g.cuenta === cuenta).map((g) => [claveFila(g), g.foco]))
				for (const g of data.grupos) {
					const k = claveFila(g)
					const previo = cambiosFoco.current.get(k)?.de ?? antes.get(k)
					if (previo === undefined || previo === g.foco) cambiosFoco.current.delete(k)
					else cambiosFoco.current.set(k, { de: previo, a: g.foco })
				}
				return { ...d, grupos: [...d.grupos.filter((g) => g.cuenta !== cuenta), ...data.grupos].sort(ordenGrupos) }
			})
		} catch {
			// la lista se queda como estaba; la revisión ya muestra el cambio
		}
	}, [filtros])

	const bajar = async (tipo, clave) => {
		if (!filtros) return
		setConfirmarExcel(false)
		setDescarga({ estado: 'bajando', tipo })
		try {
			const r = await pagosBetaExcelRequest(filtros, tipo, clave)
			descargarBlob(r.data, tipo === 'fichas' ? `pagos-validos-${datos.parametros.dias}-dias-${hoyMexico()}.xlsx` : `pagos-${String(clave).replace(/_/g, '-')}-${datos.parametros.dias}-dias-${hoyMexico()}.xlsx`)
			setDescarga(null)
		} catch (e) {
			setDescarga({ estado: 'error', texto: await mensajeDeBlob(e, 'No se pudo descargar el Excel.') })
		}
	}

	// --- Lista del foco actual (con lo que falta y la búsqueda)
	const listo = datos && datos.clave === claveUrl
	const focos = useMemo(() => (listo ? focosDe(datos.focosServidor, datos.grupos) : []), [listo, datos])
	const foco = focos.some((f) => f.clave === url.foco) ? url.foco : 'todos'
	const focoActual = focos.find((f) => f.clave === foco)
	const delFoco = useMemo(() => (listo ? datos.grupos.filter((g) => foco === 'todos' || g.foco === foco) : []), [listo, datos, foco])
	const conteoFalta = useMemo(() => Object.fromEntries(Object.keys(FALTA_TEXTO).map((k) => [k, delFoco.filter((g) => g.falta.includes(k)).length])), [delFoco])
	const conteoRevision = useMemo(() => ({ sin: delFoco.filter((g) => g.revision === 'sin_revisar').length, si: delFoco.filter((g) => g.revision === 'revisada').length }), [delFoco])
	const visibles = useMemo(() => {
		const q = url.q.trim().toUpperCase()
		const rev = { sin: 'sin_revisar', si: 'revisada' }[url.rev]
		return delFoco.filter((g) => (!url.falta || g.falta.includes(url.falta)) && (!rev || g.revision === rev)
			&& (!q || g.cuenta.toUpperCase().includes(q) || String(g.propietario ?? '').toUpperCase().includes(q)))
	}, [delFoco, url.falta, url.rev, url.q])
	const sinEsaCuenta = Boolean(url.q.trim()) && foco === 'todos' && !url.falta && !url.rev && delFoco.length > 0
	const pagina = Math.min(url.p, Math.max(0, Math.ceil(visibles.length / POR_PAGINA) - 1))
	const paginaFilas = visibles.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
	const incompletos = focos.find((f) => f.clave === 'incompletos')?.n ?? 0

	// --- Revisión: abrir (guarda la posición), volver (Atrás si se llegó desde la lista) y recorrer el foco
	const abrir = (g, foto = null) => {
		scrollLista.current = contenedor()?.scrollTop ?? 0
		const nuevo = { clave: claveUrl, foco, lista: visibles.filter((x) => x.fecha_gestion).map(claveFila) }
		setRecorrido(nuevo)
		try { sessionStorage.setItem('pvb-recorrido', JSON.stringify(nuevo)) } catch { /* sin espacio: solo en memoria */ }
		cambiosFoco.current = new Map()
		setAvisoCambios(null)
		cambiarUrl({ cuenta: g.cuenta, g: g.fecha_gestion ?? '', foto }, { replace: false, state: { desdeLista: true } })
		requestAnimationFrame(() => { const c = contenedor(); if (c) c.scrollTop = 0 })
	}
	const volver = () => {
		if (location.state?.desdeLista) navigate(-1)
		else cambiarUrl({ cuenta: null, g: null, foto: null })
	}
	useLayoutEffect(() => {
		if (!url.cuenta && scrollLista.current !== null && listo) {
			const y = scrollLista.current
			scrollLista.current = null
			requestAnimationFrame(() => { const c = contenedor(); if (c) c.scrollTop = y })
		}
	}, [url.cuenta, listo])
	// Al volver a la lista: aviso breve de cuántas cuentas cambiaron de foco y hacia cuál.
	useEffect(() => {
		if (url.cuenta || !listo || cambiosFoco.current.size === 0) return undefined
		const porFoco = new Map()
		for (const { a } of cambiosFoco.current.values()) porFoco.set(a, (porFoco.get(a) ?? 0) + 1)
		const total = cambiosFoco.current.size
		cambiosFoco.current = new Map()
		const texto = [...porFoco.entries()].map(([a, n]) => `${numero(n)} a “${datos.focosServidor.find((f) => f.clave === a)?.texto ?? a}”`).join(', ')
		setAvisoCambios(`${total === 1 ? '1 cuenta cambió' : `${numero(total)} cuentas cambiaron`} de foco: ${texto}. Los contadores y montos ya están al día.`)
		const t = setTimeout(() => setAvisoCambios(null), 12000)
		return () => clearTimeout(t)
	}, [url.cuenta, listo]) // eslint-disable-line react-hooks/exhaustive-deps

	const claveAbierta = url.cuenta ? `${url.cuenta}|${url.g}` : null
	const filaAbierta = listo && claveAbierta ? datos.grupos.find((g) => claveFila(g) === claveAbierta) ?? null : null
	// Anterior/Siguiente recorren la lista con la que se entró (no saltan aunque la cuenta cambie de foco). Si se abrió por un
	// enlace o se recargó sin recorrido guardado, la lista actual del foco.
	const filaDe = useMemo(() => (listo ? new Map(datos.grupos.map((g) => [claveFila(g), g])) : new Map()), [listo, datos])
	const listaRecorrido = recorrido?.clave === claveUrl && recorrido.lista.includes(claveAbierta) ? recorrido.lista : visibles.filter((x) => x.fecha_gestion).map(claveFila)
	const indiceRecorrido = claveAbierta ? listaRecorrido.indexOf(claveAbierta) : -1
	const buscar = (desde, paso, condicion = () => true) => {
		for (let i = desde; i >= 0 && i < listaRecorrido.length; i += paso) {
			const g = filaDe.get(listaRecorrido[i])
			if (g && condicion(g)) return g
		}
		return null
	}
	const anterior = indiceRecorrido > 0 ? buscar(indiceRecorrido - 1, -1) : null
	const siguiente = indiceRecorrido >= 0 ? buscar(indiceRecorrido + 1, 1) : null
	const siguienteIncompleta = indiceRecorrido >= 0 ? (buscar(indiceRecorrido + 1, 1, (g) => g.foco === 'incompletos') ?? buscar(0, 1, (g) => g.foco === 'incompletos' && claveFila(g) !== claveAbierta)) : null
	const irA = (g) => cambiarUrl({ cuenta: g.cuenta, g: g.fecha_gestion ?? '', foto: null })
	const focoDeRecorrido = recorrido?.clave === claveUrl ? recorrido.foco : foco

	const conExcel = puedeExportar && listo && !cargando && focos[0].n > 0
	let contenido
	if (cargandoPermisos) contenido = <EsqueletoTabla columnas={6} />
	else if (errorPermisos) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudieron revisar tus permisos" descripcion="Vuelve a cargar la página." />
	else if (!puedeVer) contenido = <EstadoPantalla icono={LockOutlinedIcon} titulo="No tienes acceso a Pagos válidos (beta)" descripcion="Pide a un administrador el permiso “Pagos válidos (beta) · Ver”." />
	else if (!plaza || !servicio) contenido = <EstadoPantalla icono={PlaceOutlinedIcon} titulo="Elige plaza y servicio" descripcion="Usa el selector de la barra superior. Los procesos se eligen aquí." />
	else if (url.cuenta) {
		// Revisión dentro del módulo
		if (cargando || (!listo && !error)) contenido = <EsqueletoTabla columnas={4} filas={6} />
		else if (error) contenido = <EstadoPantalla icono={ErrorOutlineIcon} titulo="No se pudo calcular" descripcion={error.mensaje} />
		else if (!filaAbierta) {
			contenido = <EstadoPantalla icono={PaidOutlinedIcon} titulo="Esa cuenta ya no está en la lista" descripcion="Con el cálculo actual no tiene pagos con esa gestión." accion={<Button variant="outlined" onClick={volver}>Volver a la lista</Button>} />
		} else {
			contenido = (
				<Revision
					key={claveAbierta}
					filtros={filtros}
					fila={filaAbierta}
					focos={focos}
					focoLista={focos.find((f) => f.clave === focoDeRecorrido)?.texto ?? ''}
					fotoInicial={url.foto}
					posicion={{ i: Math.max(0, indiceRecorrido), total: listaRecorrido.length }}
					onAnterior={anterior ? () => irA(anterior) : undefined}
					onSiguiente={siguiente ? () => irA(siguiente) : undefined}
					onSiguienteIncompleta={siguienteIncompleta ? () => irA(siguienteIncompleta) : undefined}
					onVolver={volver}
					onCambio={recalcularCuenta}
				/>
			)
		}
	} else {
		contenido = (
			<>
				{/* Filtros: periodo (un mes), días válidos y procesos. "Calcular" es la acción principal hasta que hay pagos: entonces lo es el
				    Excel del encabezado (una sola por pantalla). */}
				<Tarjeta aria-label="Qué calcular" data-ayuda="pagos-calcular" sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
					<Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'flex-end' }}>
						<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', flexWrap: 'wrap' }}>
							<TextField id="pv-desde" type="date" size="small" label="Pagos desde" value={desde} onChange={(e) => setDesde(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: 170 }} />
							<TextField id="pv-hasta" type="date" size="small" label="hasta" value={hasta} onChange={(e) => setHasta(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: 170 }} />
						</Box>
						<SelectorDias key={preferencia.clave} preferencia={preferencia} valor={diasElegidos} onCambio={(n) => { eligio.current = true; setBorrador(n) }} />
					</Box>
					<Box role="group" aria-labelledby="pv-procesos-titulo">
						<Typography id="pv-procesos-titulo" sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Procesos de {servicio.nombre_servicio}</Typography>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
							{procesosServicio.map((p) => (
								<FormControlLabel key={p.id_proceso} label={p.nombre_proceso}
									control={<Checkbox size="small" checked={procesos.includes(p.id_proceso)} onChange={(e) => setProcesos((l) => (e.target.checked ? [...l, p.id_proceso] : l.filter((x) => x !== p.id_proceso)))} />} />
							))}
						</Box>
					</Box>
					<Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
						<Button variant={conExcel ? 'outlined' : 'contained'} onClick={calcular} disabled={cargando || !preferencia.pref || Boolean(errorFiltros)}>{cargando ? 'Calculando…' : 'Calcular'}</Button>
						{errorFiltros && <Typography sx={{ fontSize: letra.apoyo, color: colores.aviso }}>{errorFiltros}</Typography>}
						{listo && !cargando && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, ...tnum }}>Calculado con {enDias(datos.parametros.dias)} en {(datos.ms / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} segundos</Typography>}
					</Box>
				</Tarjeta>

				{cargando && <EsqueletoTabla columnas={6} filas={6} />}
				{!cargando && error && (
					<EstadoPantalla
						icono={error.status === 403 ? LockOutlinedIcon : ErrorOutlineIcon}
						titulo={error.status === 409 ? 'Pagos válidos (beta) aún no está disponible en esta plaza' : 'No se pudo calcular'}
						descripcion={error.status === 409 ? 'Por ahora funciona solo en las plazas donde ya está Operación. Elige otra plaza en el selector.' : error.mensaje}
						accion={error.status >= 500 || error.status === 0 ? <Button variant="outlined" onClick={() => { pedida.current = null; setError(null); setDatos(null) }}>Reintentar</Button> : null}
					/>
				)}
				{!cargando && !error && !listo && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="Elige el periodo y presiona Calcular" descripcion="Verás cuántos pagos hay en cada estado, con su monto, y la lista de los válidos a los que les falta algo para la ficha." />
				)}
				{!cargando && listo && focos[0].n === 0 && (
					<EstadoPantalla icono={PaidOutlinedIcon} titulo="No hay pagos en ese periodo" descripcion="El municipio no reportó pagos entre esas fechas. Prueba con otro periodo." />
				)}
				{!cargando && listo && focos[0].n > 0 && (
					<>
						{/* Focos: botones con contador y monto completo (reglas e y f). */}
						<Box role="group" aria-label="Focos" data-ayuda="pagos-focos" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(auto-fill, minmax(190px, 1fr))' }, gap: { xs: 1, sm: 1.5 }, mb: 2 }}>
							{focos.filter((f) => f.clave !== 'periodo_no_valido' || f.n > 0).map((f) => {
								const activo = foco === f.clave
								return (
									<ButtonBase key={f.clave} aria-pressed={activo} onClick={() => cambiarUrl({ foco: f.clave, falta: null, p: null })}
										sx={{ ...estiloTarjeta, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', textAlign: 'left', minWidth: 0, p: { xs: 1.5, sm: 2 }, borderColor: activo ? colores.marino : colores.linea, bgcolor: activo ? colores.seleccion : colores.tarjeta, '&:hover': { borderColor: activo ? colores.marino : colores.borde } }}>
										<Typography component="span" sx={{ fontSize: letra.cifraChica, fontWeight: pesoLetra.titulo, lineHeight: 1.1, letterSpacing: '-0.02em', color: colores.tinta, ...tnum }}>{numero(f.n)}</Typography>
										<Typography component="span" sx={{ color: colores.texto2, mt: 0.75 }}>{f.texto}</Typography>
										<Typography component="span" sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 'auto', pt: 0.25, ...tnum }}>{pesos(f.monto)}</Typography>
									</ButtonBase>
								)
							})}
						</Box>
						<Tarjeta
							id="pv-lista"
							data-ayuda="pagos-lista"
							titulo={`${focoActual?.texto} (${numero(delFoco.length)})`}
							descripcion={focoActual?.explica}
							acciones={puedeExportar && (
								<Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} disabled={descarga?.estado === 'bajando' || !delFoco.length} onClick={() => bajar('foco', foco)}>
									{descarga?.estado === 'bajando' && descarga.tipo === 'foco' ? 'Descargando…' : 'Descargar esta lista'}
								</Button>
							)}
						>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: -1 }}>
								Una visita está completa cuando tiene foto de evidencia y ubicación. Si el predio se localizó, además necesita foto de fachada.{' '}
								<Link component="button" type="button" onClick={() => setAyuda((v) => !v)} sx={{ fontSize: letra.apoyo, verticalAlign: 'baseline' }}>
									¿Cómo se calcula?<ExpandMoreIcon sx={{ fontSize: iconos.chico, verticalAlign: 'middle', transform: ayuda ? 'rotate(180deg)' : 'none' }} />
								</Link>
							</Typography>
							<Collapse in={ayuda}>
								<Box sx={{ bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, p: 2, mt: 1, fontSize: letra.apoyo, color: colores.texto2, '& p': { m: 0, mb: 0.75 } }}>
									<p><b>Pago válido:</b> la cuenta tuvo una visita de los procesos elegidos en los {datos.parametros.dias} días anteriores al pago. Se toma la visita más cercana antes del pago; si la más cercana es de hace más días, el pago queda “fuera de rango”.</p>
									<p><b>Gestión posterior:</b> la cuenta no tiene visitas antes del pago, solo después. <b>Nunca gestionados:</b> no tiene visitas de esos procesos.</p>
									<p><b>Fotos:</b> las de la cuenta del día de la visita; de cada tipo, la de hora más reciente (las mismas que usa la ficha). <b>Ubicación:</b> la de la visita, sin vacíos ni ceros.</p>
									<p>Es el mismo cálculo de Reportes › Pagos válidos. Un válido incompleto sale en el Excel igual que hoy, sin lo que le falta.</p>
								</Box>
							</Collapse>

							<Box sx={{ display: 'flex', columnGap: 2, rowGap: 1, alignItems: 'center', flexWrap: 'wrap', my: 1.5 }}>
								<TextField size="small" placeholder="Buscar cuenta o propietario" value={url.q} onChange={(e) => cambiarUrl({ q: e.target.value, p: null })} inputProps={{ 'aria-label': 'Buscar cuenta o propietario' }} sx={{ width: { xs: '100%', sm: 240 } }} />
								{['incompletos', 'listos', 'todos'].includes(foco) && Object.values(conteoFalta).some(Boolean) && (
									<Box role="group" aria-label="Qué falta" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
										<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Falta:</Typography>
										{Object.entries(FALTA_TEXTO).filter(([k]) => conteoFalta[k] > 0).map(([k, t]) => (
											<Pill key={k} activo={url.falta === k} onClick={() => cambiarUrl({ falta: url.falta === k ? null : k, p: null })}
												texto={`${t.replace('Falta ', '').replace(/^./, (c) => c.toUpperCase())} (${numero(conteoFalta[k])})`} />
										))}
									</Box>
								)}
								{(conteoRevision.sin > 0 || conteoRevision.si > 0) && (
									<Box role="group" aria-label="Revisión de fotos" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
										<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Fotos:</Typography>
										{[['sin', 'Sin revisar'], ['si', 'Revisadas']].filter(([k]) => conteoRevision[k] > 0).map(([k, t]) => (
											<Pill key={k} activo={url.rev === k} onClick={() => cambiarUrl({ rev: url.rev === k ? null : k, p: null })} texto={`${t} (${numero(conteoRevision[k])})`} />
										))}
									</Box>
								)}
							</Box>
							{descarga?.estado === 'error' && <Alert severity="error" onClose={() => setDescarga(null)} sx={{ mb: 1.5 }}>{descarga.texto}</Alert>}
							{avisoCambios && <Alert severity="info" onClose={() => setAvisoCambios(null)} sx={{ mb: 1.5 }} role="status">{avisoCambios}</Alert>}

							{visibles.length === 0 ? (
								<EstadoPantalla dentro icono={PaidOutlinedIcon} titulo={sinEsaCuenta ? `Nada con “${url.q.trim()}” en este periodo` : delFoco.length ? 'Nada con ese filtro' : 'Nada en este foco'} descripcion={sinEsaCuenta ? 'No tiene pagos entre esas fechas. Elige otro mes y presiona Calcular: la búsqueda se conserva.' : delFoco.length ? 'Quita la búsqueda o los filtros de lo que falta y de las fotos.' : 'No hay pagos en este estado para el periodo elegido.'} />
							) : (
								<>
								<TableContainer sx={visibles.length > POR_PAGINA ? tablaEnTarjeta : tablaAlFinal}>
									<Table size="small" aria-label={focoActual?.texto} sx={{ minWidth: 720, '& td, & th': { py: '8px', px: { xs: '8px', lg: '12px' }, fontSize: letra.apoyo, verticalAlign: 'top' } }}>
										<TableHead>
											<TableRow>
												<TableCell sx={fijaIzquierdaEncabezado}>Cuenta</TableCell>
												<TableCell>Fotos de la ficha</TableCell>
												<TableCell>Gestión</TableCell>
												<TableCell align="right">Pagos</TableCell>
												<TableCell>Estado</TableCell>
												<TableCell sx={fijaDerechaEncabezado} />
											</TableRow>
										</TableHead>
										<TableBody>
											{paginaFilas.map((g) => {
												const [tono, texto] = ESTADO_FOCO[g.foco] ?? ['neutro', g.estatus]
												return (
													<TableRow key={g.clave} hover sx={filaSolida}>
														<TableCell sx={{ ...fijaIzquierda, width: { xs: 130, sm: 110, lg: 150 } }}>
															<Typography sx={{ ...mono, color: colores.tinta }}>{g.cuenta}</Typography>
															<Typography sx={{ fontSize: letra.nota, color: colores.texto3, maxWidth: { xs: 120, sm: 240 } }}>{g.propietario}</Typography>
														</TableCell>
														<TableCell sx={{ py: '6px !important' }}>
															{g.fecha_gestion ? (
																<Box sx={{ display: 'flex', gap: 0.75 }}>
																	{[['fachada', 'Fachada'], ['evidencia', 'Evidencia']].map(([t, nombre]) => {
																		const f = g.fotos?.[t]
																		const noPide = t === 'fachada' && g.estatus_predio !== 'Predio localizado' && !f
																		return (
																			<Miniatura key={t} ancho={angosta ? 64 : 88} alto={angosta ? 48 : 66} token={f?.mini} revisada={Boolean(f?.revisada)} alt={`${nombre} de la cuenta ${g.cuenta}`}
																				etiqueta={f ? `Revisar la ${nombre.toLowerCase()} de la cuenta ${g.cuenta}` : `Revisar la cuenta ${g.cuenta}: falta ${nombre.toLowerCase()}`}
																				falta={noPide ? { texto: 'No se pide fachada', tono: 'neutro' } : { texto: `Falta ${nombre.toLowerCase()}` }}
																				onClick={noPide ? undefined : () => abrir(g, t)} />
																		)
																	})}
																</Box>
															) : <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Sin fotos</Typography>}
														</TableCell>
														<TableCell sx={{ minWidth: 118 }}>
															{g.fecha_gestion ? (
																<>
																	<Typography sx={{ fontSize: letra.apoyo, ...tnum }}>{cuandoFue(g.fecha_gestion)}</Typography>
																	<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>La visitó {g.gestor}</Typography>
																	{g.estatus_predio !== 'Predio localizado' && <Typography sx={{ fontSize: letra.nota, color: colores.texto2 }}>Resultado: {g.estatus_predio ?? 'sin capturar'}</Typography>}
																</>
															) : <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3 }}>Sin gestión</Typography>}
														</TableCell>
														<TableCell align="right" sx={{ minWidth: 112, ...tnum }}>
															<Typography sx={{ fontSize: letra.apoyo, whiteSpace: 'nowrap' }}>{pesos(g.monto)}</Typography>
															<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{g.pagos.length === 1 ? `El ${fechaCorta(g.pagos[0].fecha)}, recibo ${g.pagos[0].recibo}` : `En ${numero(g.pagos.length)} pagos, del ${fechaCorta(g.pagos[0].fecha)} al ${fechaCorta(g.pagos.at(-1).fecha)}`}</Typography>
														</TableCell>
														<TableCell>
															<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
																{g.foco === 'incompletos'
																	? g.falta.map((k) => <ChipEstado key={k} tipo="advertencia">{FALTA_TEXTO[k]}</ChipEstado>)
																	: <ChipEstado tipo={tono}>{texto}</ChipEstado>}
															</Box>
															{g.foco === 'fuera_de_rango' && g.entraria_con !== undefined && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.25, ...tnum }}>La visita fue {numero(g.entraria_con)} días antes del pago</Typography>}
															{g.foco === 'posterior' && <Typography sx={{ fontSize: letra.nota, color: colores.texto3, mt: 0.25 }}>La visita fue después del pago</Typography>}
														</TableCell>
														<TableCell align="right" sx={{ whiteSpace: 'nowrap', ...fijaDerecha }}>
															{g.fecha_gestion && <Link component="button" type="button" onClick={() => abrir(g)} sx={{ fontSize: letra.apoyo }}>{g.foco === 'incompletos' ? 'Revisar ›' : 'Ver fotos ›'}</Link>}
														</TableCell>
													</TableRow>
												)
											})}
										</TableBody>
									</Table>
								</TableContainer>
								{visibles.length > POR_PAGINA && (
										<TablePagination component="div" sx={{ mb: -1.5 }} count={visibles.length} page={pagina} rowsPerPage={POR_PAGINA} rowsPerPageOptions={[POR_PAGINA]} onPageChange={(_, p) => cambiarUrl({ p })}
											labelDisplayedRows={({ from, to, count }) => `${numero(from)}–${numero(to)} de ${numero(count)}`} />
								)}
								</>
							)}
						</Tarjeta>
					</>
				)}
			</>
		)
	}

	return (
		<TemaSero>
			<Box sx={estiloPagina}>
				<EncabezadoPagina
					eyebrow="Reportes · beta"
					titulo={url.cuenta ? 'Revisión de la cuenta' : 'Pagos válidos'}
					descripcion={url.cuenta
						? (listo ? `De la lista “${focoActual?.texto ?? ''}”: pagos del ${fechaCorta(datos.parametros.desde)} al ${fechaCorta(datos.parametros.hasta)}, con ${enDias(datos.parametros.dias)}.` : ' ')
						: `Pagos del municipio${servicio ? ` de ${servicio.nombre_servicio}` : ''} contra las visitas: cuáles son válidos, cuáles ya están listos para ficha y qué les falta a los demás.`}
					acciones={!url.cuenta && puedeExportar && listo && focos[0].n > 0 ? (
						<Button variant="contained" data-ayuda="pagos-excel" startIcon={<FileDownloadOutlinedIcon />} disabled={descarga?.estado === 'bajando'} onClick={() => (incompletos ? setConfirmarExcel(true) : bajar('fichas'))}>
							{descarga?.estado === 'bajando' && descarga.tipo === 'fichas' ? 'Descargando…' : 'Descargar Excel para Fichas'}
						</Button>
					) : null}
				/>
				{contenido}
				<Dialog open={confirmarExcel} onClose={() => setConfirmarExcel(false)} maxWidth="xs" fullWidth aria-labelledby="pv-confirmar-titulo">
					<DialogTitle id="pv-confirmar-titulo">Quedan {numero(incompletos)} válidos incompletos</DialogTitle>
					<DialogContent>
						<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
							Saldrán en el Excel como hoy, sin lo que les falta (las que no tienen foto quedarán como “SIN FOTO” en Fichas). Puedes completarlos antes o descargar igual.
						</Typography>
					</DialogContent>
					<DialogActions sx={{ px: 3, pb: 2 }}>
						<Button onClick={() => { setConfirmarExcel(false); cambiarUrl({ foco: 'incompletos', falta: null, p: null }) }}>Ver incompletos</Button>
						<Button variant="contained" onClick={() => bajar('fichas')}>Descargar igual</Button>
					</DialogActions>
				</Dialog>
			</Box>
		</TemaSero>
	)
}

export default PagosValidosBeta

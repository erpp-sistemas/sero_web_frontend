// S06-d,e Pagos válidos (beta) › revisión de una cuenta + gestión, dentro del módulo (plan, secciones 4.2 y 5).
// Las fotos principales (las que usa la ficha) grandes y lado a lado; las otras del día con "Hacer principal"; arrastrar una foto
// (del día o del equipo) al hueco que falta; teclado: S sirve, N no sirve (1-4 motivo), ← → foto o cuenta. "No sirve" quita la
// foto de la visita (con deshacer en el historial). Fachada de una visita pasada (D6). Ubicación de la visita y posición del predio
// con su corrección en un diálogo. Todo con las rutas de Fotos de las visitas y Posiciones (mismos permisos, bitácoras y deshacer).
// Cada cambio recalcula la fila en la lista (onCambio) para que los focos cambien al momento.
// S06-f: fotos de alto máximo 420 px (caben fotos y mapa), botones explicados, aviso del nuevo estado de la cuenta tras un cambio
// ("Ahora está incompleta…" con cómo completarla, o "Lista para ficha" con "Siguiente incompleta") y miniaturas en las otras
// fotos del día y en las fachadas pasadas.
// S06-g: "Otras fotos de ese día" explica lo que se puede hacer con cada foto. Si para usar una hay que quitar otra (una de campo
// más reciente, cuya hora no se cambia), "Usar esta como principal" lo hace en un clic tras confirmar, con bitácora y Deshacer.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import {
	Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Menu, MenuItem, Skeleton, TextField, Typography,
} from '@mui/material'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import ZoomInOutlinedIcon from '@mui/icons-material/ZoomInOutlined'
import { altos, colores, esquinas, letra, sombras } from '../../tema/nombres'
import { Tarjeta } from '../../components/piezas'
import { RELLENO, estiloTarjeta } from '../../components/piezas/estilos'
import { enDias } from '../../hooks/useDiasPagos'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { pagosBetaCopiarFachadaRequest, pagosBetaMarcaRequest, pagosBetaQuitarMarcaRequest, pagosBetaRevisionRequest, pagosBetaUsarPrincipalRequest } from '../../api/pagosValidosBeta'
import { operacionDeshacerFotoRequest, operacionOrdenFotoRequest } from '../../api/operacion'
import { ChipEstado, EstadoPantalla } from '../usuarios/componentes/comunes'
import DialogoAjusteFoto from '../operacion/componentes/DialogoAjusteFoto'
import DialogoDeshacer from '../operacion/componentes/DialogoDeshacer'
import DialogoUbicacion from '../operacion/componentes/DialogoUbicacion'
import HistorialCambios from '../operacion/componentes/HistorialCambios'
import VisorFotos from '../operacion/componentes/VisorFotos'
import MapaPunto from '../operacion/componentes/MapaPunto'
import LimiteMapa from '../../components/mapa/LimiteMapa'
import { origenFoto, textoHoraFoto } from '../operacion/componentes/ajustesFotos'
import { coordenadas, metrosEntre, metrosTexto } from '../operacion/posiciones/comun'
import DialogoPosicion from './DialogoPosicion'
import Miniatura from './Miniatura'
import { cuandoFue, fechaCorta, fechaLarga, listaDeFaltas, mono, numero, pesos, tnum } from './comun'
import EnlaceFicha from '../../components/cuenta/EnlaceFicha'

const ALTO_FOTO = 'clamp(220px, 44vh, 420px)'

const TIPOS = ['fachada', 'evidencia']
const TITULO = { fachada: 'Fachada', evidencia: 'Evidencia' }
const MIME_FOTO = 'application/x-sero-foto'
// "Hacer principal" solo mueve horas asignadas de fotos subidas desde la web (la hora de campo no se cambia), igual que en Fotos.
const seMueve = (f) => f.subida_web && f.hora_fuente === 'asignada' && f.origen !== 'ajuste'
const sePuedeHacerPrincipal = (f, visibles) => {
	const iguales = visibles.filter((x) => x.clase === f.clase)
	const despues = iguales.slice(iguales.findIndex((x) => x.id === f.id) + 1)
	return seMueve(f) || despues.every(seMueve)
}
// Fotos más recientes de su tipo cuya hora no se cambia: para que f quede como principal hay que quitarlas (el servidor decide).
const bloqueadoras = (f, visibles) => {
	const iguales = visibles.filter((x) => x.clase === f.clase)
	return iguales.slice(iguales.findIndex((x) => x.id === f.id) + 1).filter((x) => !seMueve(x))
}
const horaCorta = (f) => (f?.hora ? String(f.hora).slice(11, 19) : '')
const enCampoDeTexto = (e) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) || e.target?.isContentEditable

// ---------------------------------------------------------------------------------------------------------------
// "No sirve": motivo 1-4 (también con teclado) y comentario (obligatorio con "Otro").
const DialogoNoSirve = ({ foto, motivos, onCerrar, onConfirmar }) => {
	const [motivo, setMotivo] = useState('')
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setMotivo(''); setComentario(''); setError('') }, [foto])
	if (!foto) return null
	const confirmar = async (m = motivo) => {
		if (!m) return setError('Elige por qué no sirve (1 a 4).')
		if (m === 'otro' && comentario.trim().length < 10) return setError('Con "Otro" escribe qué tiene la foto (al menos 10 caracteres).')
		setEnviando(true)
		setError('')
		const r = await onConfirmar(m, comentario.trim())
		setEnviando(false)
		if (r) setError(r)
	}
	const teclas = (e) => {
		if (enCampoDeTexto(e)) return
		const i = Number(e.key) - 1
		if (i >= 0 && i < motivos.length) {
			e.preventDefault()
			setMotivo(motivos[i].clave)
			if (motivos[i].clave !== 'otro') confirmar(motivos[i].clave)
		}
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="xs" fullWidth onKeyDown={teclas} aria-labelledby="pv-nosirve-titulo">
			<DialogTitle id="pv-nosirve-titulo">¿Por qué no sirve esta {TITULO[foto.clase]?.toLowerCase() ?? 'foto'}?</DialogTitle>
			<DialogContent>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mb: 1.5 }}>Se quita de la visita (se puede regresar desde los cambios de la visita). La visita queda sin esa foto.</Typography>
				<Box role="radiogroup" aria-label="Motivo" sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
					{motivos.map((m, i) => (
						<ButtonBase key={m.clave} role="radio" aria-checked={motivo === m.clave} onClick={() => setMotivo(m.clave)}
							sx={{ justifyContent: 'flex-start', gap: 1.5, px: 1.5, height: altos.control, borderRadius: esquinas.control, border: `1px solid ${motivo === m.clave ? colores.marino : colores.borde}`, bgcolor: motivo === m.clave ? colores.seleccion : colores.tarjeta, fontSize: letra.cuerpo }}>
							<Box component="span" sx={{ ...mono, color: colores.texto3 }}>{i + 1}</Box>{m.texto}
						</ButtonBase>
					))}
				</Box>
				{motivo === 'otro' && <TextField sx={{ mt: 1.5 }} fullWidth size="small" multiline minRows={2} label="¿Qué tiene la foto?" value={comentario} onChange={(e) => setComentario(e.target.value)} autoFocus inputProps={{ maxLength: 400 }} />}
				{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={() => confirmar()} disabled={enviando}>{enviando ? 'Quitando…' : 'Quitar de la visita'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoNoSirve.propTypes = { foto: PropTypes.object, motivos: PropTypes.array.isRequired, onCerrar: PropTypes.func.isRequired, onConfirmar: PropTypes.func.isRequired }

// D6: confirmar el uso de la fachada de una visita pasada.
const DialogoCopiar = ({ pedido, onCerrar, onConfirmar }) => {
	const [comentario, setComentario] = useState('')
	const [error, setError] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => { setComentario(''); setError('') }, [pedido])
	if (!pedido) return null
	const confirmar = async () => {
		setEnviando(true)
		setError('')
		const r = await onConfirmar(comentario.trim())
		setEnviando(false)
		if (r) setError(r)
	}
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="pv-copiar-titulo">
			<DialogTitle id="pv-copiar-titulo">Usar la fachada de la visita del {fechaLarga(pedido.foto.dia)}</DialogTitle>
			<DialogContent>
				<Box component="img" src={pedido.foto.url} alt={`Fachada de la visita del ${fechaLarga(pedido.foto.dia)}`} sx={{ width: '100%', maxHeight: 300, objectFit: 'contain', bgcolor: colores.banda, borderRadius: esquinas.miniatura, mb: 1.5 }} />
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>
					Se agrega como fachada de la visita del {fechaLarga(pedido.dia)}, sin duplicar el archivo. Queda en el historial como “Fachada copiada de la visita del {fechaLarga(pedido.foto.dia)}” y se puede deshacer.
					La ficha la mostrará como la fachada de esta visita.
				</Typography>
				<TextField sx={{ mt: 1.5 }} fullWidth size="small" multiline minRows={2} label={pedido.pideComentario ? 'Comentario' : 'Comentario (opcional)'} required={pedido.pideComentario} value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 500 }} />
				{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={confirmar} disabled={enviando || (pedido.pideComentario && comentario.trim().length < 10)}>{enviando ? 'Guardando…' : 'Usar esta fachada'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoCopiar.propTypes = { pedido: PropTypes.object, onCerrar: PropTypes.func.isRequired, onConfirmar: PropTypes.func.isRequired }

// S06-g: confirmar "Usar esta como principal". El servidor dice qué se quitará (lo que se aplica es exactamente eso).
const DialogoUsarPrincipal = ({ pedido, onCerrar, onConfirmar }) => {
	const [plan, setPlan] = useState(null)
	const [error, setError] = useState('')
	const [comentario, setComentario] = useState('')
	const [enviando, setEnviando] = useState(false)
	useEffect(() => {
		setPlan(null); setError(''); setComentario('')
		if (!pedido) return undefined
		let vivo = true
		pedido.revisar().then((r) => { if (vivo) setPlan(r) }).catch((e) => { if (vivo) setError(mensajeDeError(e, 'No se pudo revisar qué pasaría.')) })
		return () => { vivo = false }
	}, [pedido])
	if (!pedido) return null
	const confirmar = async () => {
		setEnviando(true)
		setError('')
		const r = await onConfirmar(plan, comentario.trim())
		setEnviando(false)
		if (r) setError(r)
	}
	const faltaComentario = pedido.pideComentario && comentario.trim().length < 10
	return (
		<Dialog open onClose={enviando ? undefined : onCerrar} maxWidth="sm" fullWidth aria-labelledby="pv-usar-titulo">
			<DialogTitle id="pv-usar-titulo">Usar esta {TITULO[pedido.foto.clase]?.toLowerCase()} como principal</DialogTitle>
			<DialogContent>
				<Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, alignItems: 'flex-start' }}>
					{pedido.foto.mini ? <Miniatura token={pedido.foto.mini} alt={`${TITULO[pedido.foto.clase]} de las ${horaCorta(pedido.foto)}`} ancho={160} alto={120} />
						: <Box component="img" src={pedido.foto.url} alt="" sx={{ width: 160, height: 120, objectFit: 'cover', borderRadius: esquinas.miniatura }} />}
					<Box sx={{ flex: 1 }}>
						{!plan && !error && <><Skeleton width="90%" /><Skeleton width="70%" /></>}
						{plan && <Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta }}>{plan.texto}</Typography>}
						{plan?.quitar?.length > 0 && <Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>La foto quitada no se borra: queda en los cambios de la visita y vuelve con Deshacer. La ficha y Pagos válidos usarán esta.</Typography>}
					</Box>
				</Box>
				{pedido.pideComentario && <TextField sx={{ mt: 2 }} fullWidth size="small" multiline minRows={2} required label="Comentario (visita de hace más de 90 días)" value={comentario} onChange={(e) => setComentario(e.target.value)} inputProps={{ maxLength: 200 }} />}
				{error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
			</DialogContent>
			<DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', rowGap: 1 }}>
				<Button variant="outlined" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
				<Button variant="contained" onClick={confirmar} disabled={enviando || !plan || plan.ya_es || faltaComentario} sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>{enviando ? 'Guardando…' : 'Usar esta como principal'}</Button>
			</DialogActions>
		</Dialog>
	)
}
DialogoUsarPrincipal.propTypes = { pedido: PropTypes.object, onCerrar: PropTypes.func.isRequired, onConfirmar: PropTypes.func.isRequired }

// ---------------------------------------------------------------------------------------------------------------
const Revision = ({ filtros, fila, focos, focoLista, fotoInicial, posicion, onAnterior, onSiguiente, onSiguienteIncompleta, onVolver, textoVolver = 'Volver a la lista', onCambio }) => {
	const [datos, setDatos] = useState(null)
	const [cargando, setCargando] = useState(true)
	const [error, setError] = useState(null)
	const [aviso, setAviso] = useState(null)
	const [enfocada, setEnfocada] = useState(0)
	const [ajuste, setAjuste] = useState(null)
	const [deshacer, setDeshacer] = useState(null)
	const [ubicacion, setUbicacion] = useState(null)
	const [verPosicion, setVerPosicion] = useState(false)
	const [noSirve, setNoSirve] = useState(null)
	const [copiar, setCopiar] = useState(null)
	const [usar, setUsar] = useState(null)
	const [visor, setVisor] = useState(null)
	const [menu, setMenu] = useState(null)
	const [soltando, setSoltando] = useState('')
	const [ocupado, setOcupado] = useState(false)
	const vigente = useRef('')
	// Si un cambio mueve la cuenta de foco, se avisa su nuevo estado aquí mismo (sin sacarla de la revisión): de dónde a dónde.
	const focoPrevio = useRef(fila.foco)
	const [transicion, setTransicion] = useState(null)
	useEffect(() => {
		if (fila.foco !== focoPrevio.current) setTransicion({ de: focoPrevio.current, a: fila.foco })
		focoPrevio.current = fila.foco
	}, [fila.foco])
	const fotoPedida = useRef(fotoInicial)
	const cuenta = fila.cuenta
	const gestion = fila.fecha_gestion ?? ''

	const cargar = useCallback(async ({ mantenerAviso = false } = {}) => {
		const clave = `${cuenta}|${gestion}`
		vigente.current = clave
		if (!mantenerAviso) setAviso(null)
		setError(null)
		try {
			const { data } = await pagosBetaRevisionRequest(filtros, cuenta, gestion)
			if (vigente.current === clave) setDatos(data)
		} catch (e) {
			if (vigente.current === clave) setError({ status: e?.response?.status ?? 0, mensaje: mensajeDeError(e, 'No se pudo abrir la revisión.') })
		} finally {
			if (vigente.current === clave) setCargando(false)
		}
	}, [filtros, cuenta, gestion])

	useEffect(() => { setCargando(true); setDatos(null); setEnfocada(0); cargar() }, [cargar])

	// Tras cualquier cambio: la revisión y la fila de la lista (con sus focos) se recalculan al momento.
	const trasCambio = useCallback(async (texto) => {
		setAjuste(null); setDeshacer(null); setUbicacion(null); setVerPosicion(false); setNoSirve(null); setCopiar(null); setUsar(null)
		setAviso(texto ? (typeof texto === 'string' ? { tipo: 'success', texto } : { tipo: 'success', ...texto }) : null)
		await Promise.all([cargar({ mantenerAviso: true }), onCambio(cuenta)])
	}, [cargar, onCambio, cuenta])

	const v = datos?.visita
	const visibles = useMemo(() => (v ? v.fotos.filter((f) => !f.oculta) : []), [v])
	const principales = useMemo(() => TIPOS.map((t) => visibles.find((f) => f.principal && f.clase === t) ?? null), [visibles])
	const otras = visibles.filter((f) => !f.principal)
	const ctxOp = datos?.gestion ? { idPlaza: filtros.idPlaza, idServicio: filtros.idServicio, idProceso: datos.gestion.id_proceso } : null
	const permisosFotos = datos?.puede_fotos
	const enFecha = v?.puede_fecha?.ok
	const puedeEditar = Boolean(enFecha && permisosFotos?.editar)
	const puedeAgregar = Boolean(enFecha && permisosFotos?.agregar)
	const puedeQuitar = Boolean(enFecha && permisosFotos?.ocultar)
	const localizado = fila.estatus_predio === 'Predio localizado'
	const revisables = principales.filter(Boolean)
	const fotoEnfocada = revisables[Math.min(enfocada, revisables.length - 1)] ?? null
	// Clic en la miniatura de la lista: la revisión abre enfocada en esa foto.
	useEffect(() => {
		if (!fotoPedida.current || !revisables.length) return
		const i = revisables.findIndex((f) => f.clase === fotoPedida.current)
		fotoPedida.current = null
		if (i >= 0) setEnfocada(i)
	}, [revisables])

	// --- Acciones
	const marcar = async (foto, resultado, motivo, comentario) => {
		setOcupado(true)
		try {
			await pagosBetaMarcaRequest(filtros, cuenta, gestion, { id_foto: foto.id_foto, resultado, motivo, comentario })
			if (resultado === 'sirve') {
				// "Sirve" no cambia fotos: el teclado queda libre en cuanto se guarda (la revisión y la lista se recargan atrás).
				setEnfocada((i) => Math.min(i + 1, Math.max(0, revisables.length - 1)))
				setOcupado(false)
				trasCambio(`${TITULO[foto.clase]}: revisada, sirve.`)
				return null
			}
			await trasCambio(`${TITULO[foto.clase]} quitada de la visita (no sirve). Se puede regresar desde los cambios.`)
			return null
		} catch (e) {
			const texto = mensajeDeError(e, 'No se pudo guardar la revisión.')
			if (resultado === 'sirve') setAviso({ tipo: 'error', texto })
			return texto
		} finally {
			setOcupado(false)
		}
	}
	// Quita la marca "Revisada, sirve". Queda registrado quién la puso y quién la quitó.
	const quitarMarca = async (foto) => {
		setOcupado(true)
		setAviso(null)
		try {
			await pagosBetaQuitarMarcaRequest(filtros, cuenta, gestion, foto.id_foto)
			await trasCambio(`${TITULO[foto.clase]}: se quitó la revisión. Está sin revisar.`)
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo quitar la revisión.') })
		} finally {
			setOcupado(false)
		}
	}
	const hacerPrincipal = async (foto) => {
		setOcupado(true)
		setAviso(null)
		try {
			await operacionOrdenFotoRequest(ctxOp, { foto: foto.id, lugar: { lado: 'principal' }, id_usuario: v.id_gestor, fecha: v.dia, cuenta: v.cuenta, id_gestion: v.id })
			await trasCambio(`Listo: es la ${TITULO[foto.clase]?.toLowerCase()} principal (la que usa la ficha).`)
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo hacer principal.') })
		} finally {
			setOcupado(false)
		}
	}
	// S06-g: "Usar esta como principal" (desde el botón o al arrastrarla a la principal cuando hay que quitar otra).
	const pedirUsar = (foto) => setUsar({
		foto,
		pideComentario: Boolean(v?.puede_fecha?.pide_comentario),
		revisar: async () => (await pagosBetaUsarPrincipalRequest(filtros, cuenta, gestion, { foto: foto.id })).data,
	})
	const usarComoPrincipal = async (plan, comentario) => {
		try {
			const { data } = await pagosBetaUsarPrincipalRequest(filtros, cuenta, gestion, { foto: usar.foto.id, aplicar: true, quitar: plan.quitar.map((x) => x.id), comentario })
			await trasCambio({ texto: data.hecho, pasos: data.pasos })
			return null
		} catch (e) {
			return mensajeDeError(e, 'No se pudo usar esa foto como principal.')
		}
	}
	const deshacerPasos = async (pasos) => {
		setOcupado(true)
		try {
			for (const id of [...pasos].reverse()) await operacionDeshacerFotoRequest(ctxOp, id, { motivo: 'error', cascada: true })
			await trasCambio('Deshecho: las fotos quedaron como estaban.')
		} catch (e) {
			setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo deshacer. Revisa los cambios de la visita.') })
			await cargar({ mantenerAviso: true })
		} finally {
			setOcupado(false)
		}
	}
	const copiarFachada = async (comentario) => {
		try {
			const { data } = await pagosBetaCopiarFachadaRequest(filtros, cuenta, gestion, { id_foto_origen: copiar.foto.id, comentario })
			await trasCambio(`${data.texto}. Ya es la fachada de esta visita.`)
			return null
		} catch (e) {
			return mensajeDeError(e, 'No se pudo usar esa fachada.')
		}
	}
	// Soltar en el hueco (o sobre la principal) de un tipo: foto del día del mismo tipo → hacer principal; de otro tipo →
	// cambiar su tipo; archivo del equipo → agregar (con motivo).
	const soltarEn = (tipo) => (e) => {
		e.preventDefault()
		setSoltando('')
		if (!v) return
		const id = e.dataTransfer.getData(MIME_FOTO)
		if (id) {
			const foto = visibles.find((f) => f.id === id)
			if (!foto) return
			if (foto.clase === tipo) {
				if (!puedeEditar) return setAviso({ tipo: 'error', texto: 'No puedes cambiar las fotos de esta visita.' })
				if (!sePuedeHacerPrincipal(foto, visibles)) {
					if (!puedeQuitar) return setAviso({ tipo: 'warning', texto: `Para usar esta hay que quitar de la visita la de las ${horaCorta(bloqueadoras(foto, visibles)[0])} (su hora no se cambia), y no tienes permiso para quitar fotos.` })
					return pedirUsar(foto)
				}
				hacerPrincipal(foto)
			} else if (puedeEditar) setAjuste({ accion: 'cambiar_tipo', visita: v, foto })
			return
		}
		const archivo = e.dataTransfer.files?.[0]
		if (archivo && puedeAgregar) setAjuste({ accion: 'agregar', visita: v, tipoSugerido: tipo, archivo })
	}

	// --- Teclado: S sirve, N no sirve, ← → foto (y cuenta al pasar del borde)
	useEffect(() => {
		const tecla = (e) => {
			if (enCampoDeTexto(e) || ajuste || deshacer || ubicacion || verPosicion || noSirve || copiar || usar || visor || ocupado) return
			if (e.ctrlKey || e.metaKey || e.altKey) return
			const k = e.key.toLowerCase()
			if (k === 's' && fotoEnfocada && datos?.puede?.marcar) { e.preventDefault(); marcar(fotoEnfocada, 'sirve') }
			else if (k === 'n' && fotoEnfocada && datos?.puede?.marcar && puedeQuitar) { e.preventDefault(); setNoSirve(fotoEnfocada) }
			else if (e.key === 'ArrowRight') { e.preventDefault(); if (enfocada < revisables.length - 1) setEnfocada(enfocada + 1); else onSiguiente?.() }
			else if (e.key === 'ArrowLeft') { e.preventDefault(); if (enfocada > 0) setEnfocada(enfocada - 1); else onAnterior?.() }
		}
		window.addEventListener('keydown', tecla)
		return () => window.removeEventListener('keydown', tecla)
	})

	// Texto de "Otras fotos de ese día" según lo que de verdad se puede hacer con ellas.
	const textoOtras = (() => {
		if (!puedeEditar) return 'Solo puedes verlas: no puedes cambiar las fotos de esta visita.'
		const deTipo = otras.filter((f) => TIPOS.includes(f.clase))
		const hacer = deTipo.filter((f) => sePuedeHacerPrincipal(f, visibles)).length
		const usarlas = deTipo.length - hacer
		const partes = []
		if (hacer) partes.push(`${hacer === 1 ? 'Una se puede' : `${hacer} se pueden`} usar con “Hacer principal” o arrastrándola a la principal de su tipo.`)
		if (usarlas) {
			partes.push(puedeQuitar
				? `${usarlas === 1 ? `Para usar ${deTipo.length === 1 ? 'esta' : 'la otra'}` : `Para usar ${usarlas === deTipo.length ? 'estas' : `las otras ${usarlas}`}`} hay que quitar de la visita una foto más reciente de su tipo (de campo: su hora no se cambia). “Usar como principal” lo hace en un clic, con Deshacer; también al arrastrarla a la principal.`
				: 'Para usar las demás habría que quitar de la visita una foto de campo más reciente, y no tienes permiso para quitar fotos.')
		}
		if (principales.some((x, k) => !x && (TIPOS[k] !== 'fachada' || localizado))) partes.push('También puedes arrastrar una foto al hueco que falta.')
		return partes.join(' ') || 'Son fotos de otro tipo: no cuentan para la ficha.'
	})()
	const avisoFila = fila.falta.length ? `Falta ${listaDeFaltas(fila.falta)}` : null
	const pide = localizado ? 'foto de fachada, foto de evidencia y ubicación de la visita (el predio se localizó)' : 'foto de evidencia y ubicación de la visita (no se pide fachada)'
	const ubic = datos?.ubicacion_visita ? { lat: datos.ubicacion_visita.latitud, lon: datos.ubicacion_visita.longitud } : null
	const predio = datos?.predio
	const dom = predio?.posicion ? { lat: predio.posicion.latitud, lon: predio.posicion.longitud } : null

	// Tarjeta de la principal de un tipo (o su hueco). Función de render, no componente: así la imagen no se vuelve a montar.
	const tarjeta = (tipo, foto) => {
		const i = revisables.indexOf(foto)
		const activa = foto && fotoEnfocada === foto
		const rev = foto?.revision
		const noPide = tipo === 'fachada' && !localizado
		return (
			<Box component="section" aria-label={`${TITULO[tipo]} principal`}
				onDragOver={(e) => { if (puedeEditar || puedeAgregar) { e.preventDefault(); setSoltando(tipo) } }}
				onDragLeave={() => setSoltando('')}
				onDrop={soltarEn(tipo)}
				sx={{ ...estiloTarjeta, height: '100%', p: RELLENO, borderColor: activa || soltando === tipo ? colores.marino : colores.linea, boxShadow: activa ? `inset 0 0 0 1px ${colores.marino}` : sombras.tarjeta, bgcolor: soltando === tipo ? colores.seleccion : colores.tarjeta, display: 'flex', flexDirection: 'column', gap: 1 }}>
				<Box sx={{ display: 'flex', alignItems: 'center', columnGap: 1, rowGap: 0.5, flexWrap: 'wrap', minHeight: 26 }}>
					<Typography component="h3" sx={{ fontSize: letra.destacado, fontWeight: 500, color: colores.tinta }}>{TITULO[tipo]} {foto ? '(principal)' : ''}</Typography>
					{rev?.estado === 'sirve' && <ChipEstado tipo="exito">Revisada, sirve</ChipEstado>}
					{rev?.regresada && <ChipEstado tipo="advertencia">Se regresó: revísala de nuevo</ChipEstado>}
					{foto && !rev?.estado && !rev?.regresada && <ChipEstado tipo="neutro">Sin revisar</ChipEstado>}
				</Box>
				{foto ? (
					<>
						<ButtonBase onClick={() => setVisor({ indice: visibles.indexOf(foto) })} aria-label={`Ampliar la ${TITULO[tipo].toLowerCase()}`} sx={{ display: 'block', borderRadius: esquinas.control, overflow: 'hidden', bgcolor: colores.banda }}>
							<Box component="img" src={foto.url} alt={`${TITULO[tipo]} de la cuenta ${cuenta}`} sx={{ width: '100%', height: ALTO_FOTO, objectFit: 'contain', display: 'block' }} />
						</ButtonBase>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3, ...tnum }}>{textoHoraFoto(foto)}</Typography>
						<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{origenFoto(foto)}</Typography>
						{rev?.estado === 'sirve' && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Revisada por {rev.por ?? 'alguien'} el {cuandoFue(rev.cuando)}</Typography>}
						{rev?.quitada && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>{rev.por ?? 'Alguien'} quitó la revisión el {cuandoFue(rev.cuando)}</Typography>}
						<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', '& .MuiButton-root': { px: 1.25 } }}>
							{rev?.puedo_quitar && <Button size="small" variant="outlined" onClick={() => { setEnfocada(i); quitarMarca(foto) }} disabled={ocupado}>Quitar la revisión</Button>}
							{datos?.puede?.marcar && !rev?.puedo_quitar && <Button size="small" variant="outlined" onClick={() => { setEnfocada(i); marcar(foto, 'sirve') }} disabled={ocupado || rev?.estado === 'sirve'}>Revisada, sirve (S)</Button>}
							{datos?.puede?.marcar && puedeQuitar && <Button size="small" onClick={() => { setEnfocada(i); setNoSirve(foto) }} disabled={ocupado}>No sirve (N)</Button>}
							<Button size="small" startIcon={<ZoomInOutlinedIcon />} onClick={() => setVisor({ indice: visibles.indexOf(foto) })}>Ampliar</Button>
							{puedeEditar && <Button size="small" onClick={(e) => setMenu({ ancla: e.currentTarget, foto })}>Cambiar…</Button>}
						</Box>
					</>
				) : noPide ? (
					<Box sx={{ height: ALTO_FOTO, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, textAlign: 'center' }}>No se pide fachada: el predio no se localizó.</Typography></Box>
				) : (
					<Box sx={{ border: `1px dashed ${colores.borde}`, borderRadius: esquinas.control, height: ALTO_FOTO, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, p: 2, textAlign: 'center' }}>
						<Typography sx={{ fontSize: letra.lectura, color: colores.aviso }}>Falta {TITULO[tipo].toLowerCase()}</Typography>
						<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>Arrastra aquí una foto del día (de abajo) o desde tu equipo.</Typography>
						{puedeAgregar && <Button variant="outlined" size="small" startIcon={<AddPhotoAlternateOutlinedIcon />} onClick={() => setAjuste({ accion: 'agregar', visita: v, tipoSugerido: tipo })}>Subir foto</Button>}
					</Box>
				)}
			</Box>
		)
	}

	return (
		<Box data-ayuda="pagos-revision">
			{/* Navegación: volver conserva la lista; anterior/siguiente recorre el foco actual. */}
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 2 }}>
				<Button startIcon={<ChevronLeftIcon />} onClick={onVolver} sx={{ ml: -1 }}>{textoVolver}</Button>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, ...tnum }}>Calculado con {enDias(filtros.dias)}</Typography>
				<Box sx={{ flex: 1 }} />
				<Button startIcon={<ChevronLeftIcon />} onClick={onAnterior} disabled={!onAnterior}>Anterior</Button>
				<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, ...tnum }} aria-live="polite">{numero(posicion.i + 1)} de {numero(posicion.total)}</Typography>
				<Button endIcon={<ChevronRightIcon />} onClick={onSiguiente} disabled={!onSiguiente}>Siguiente</Button>
			</Box>

			<Tarjeta aria-label="Datos de la cuenta" sx={{ mb: 2 }}>
				<Typography component="h2" sx={{ ...mono, fontSize: letra.subtitulo, fontWeight: 500, color: colores.tinta, lineHeight: 1.4 }}>{cuenta}</Typography>
				<EnlaceFicha cuenta={cuenta} />
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{fila.propietario}</Typography>
				{fila.domicilio && <Typography sx={{ fontSize: letra.cuerpo, color: colores.texto2 }}>{fila.domicilio}</Typography>}
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, mt: 0.75, ...tnum }}>
					{fila.fecha_gestion ? `La visitó ${fila.gestor} el ${cuandoFue(fila.fecha_gestion)}. Tarea: ${fila.tarea}. Resultado: ${fila.estatus_predio ?? 'sin capturar'}.` : 'Sin gestión'}
				</Typography>
				<Typography sx={{ fontSize: letra.cuerpo, color: colores.tinta, ...tnum }}>
					{fila.pagos.length === 1 ? `1 pago de ${pesos(fila.monto)}` : `${numero(fila.pagos.length)} pagos que suman ${pesos(fila.monto)}`}
					<Box component="span" sx={{ color: colores.texto3 }}> ({fila.pagos.map((p) => `el ${fechaCorta(p.fecha)}, recibo ${p.recibo}${fila.pagos.length !== 1 ? `, ${pesos(p.monto)}` : ''}`).join('; ')})</Box>
				</Typography>
				{fila.fecha_gestion && (
					<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 0.75 }}>
						Lo que necesita: {pide}. {avisoFila ? <Box component="span" sx={{ color: colores.aviso }}>{avisoFila}.</Box> : <Box component="span" sx={{ color: colores.exito }}>Completa.</Box>}
					</Typography>
				)}
			</Tarjeta>

			{aviso && (
				<Alert severity={aviso.tipo} onClose={() => setAviso(null)} sx={{ mb: 2 }}
					action={aviso.pasos?.length ? <Button color="inherit" size="small" onClick={() => deshacerPasos(aviso.pasos)} disabled={ocupado}>Deshacer</Button> : undefined}>
					{aviso.texto}
				</Alert>
			)}
			{transicion?.a === fila.foco && (
				<Alert role="status" severity={fila.foco === 'listos' ? 'success' : fila.foco === 'incompletos' ? 'warning' : 'info'} sx={{ mb: 2 }}
					action={fila.foco === 'listos' && onSiguienteIncompleta ? <Button color="inherit" size="small" onClick={onSiguienteIncompleta} endIcon={<ChevronRightIcon />}>Siguiente incompleta</Button> : null}>
					{fila.foco === 'listos' && <>Ya está lista para ficha: la visita está completa.{onSiguienteIncompleta ? '' : ' No quedan incompletas en esta lista.'}</>}
					{fila.foco === 'incompletos' && <>Ahora está incompleta: le falta {listaDeFaltas(fila.falta)}. Complétala aquí: {fila.falta.includes('ubicacion') ? 'corrige la ubicación de la visita abajo' : ''}{fila.falta.includes('ubicacion') && fila.falta.some((k) => k !== 'ubicacion') ? '; ' : ''}{fila.falta.some((k) => k !== 'ubicacion') ? `sube o arrastra una foto al hueco o usa otra foto del día${fila.falta.includes('fachada') ? ' o la fachada de una visita pasada' : ''}` : ''}.</>}
					{!['listos', 'incompletos'].includes(fila.foco) && <>Ahora está en “{focos.find((f) => f.clave === fila.foco)?.texto ?? fila.foco}”.</>}
					{' '}Anterior y Siguiente siguen la lista “{focoLista}” con la que entraste.
				</Alert>
			)}
			{cargando && (
				<Box aria-busy="true" aria-label="Cargando la revisión" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
					{TIPOS.map((t) => <Tarjeta key={t}><Skeleton width="40%" /><Skeleton variant="rounded" height={320} sx={{ mt: 1 }} /></Tarjeta>)}
				</Box>
			)}
			{!cargando && error && (
				<EstadoPantalla icono={ErrorOutlineIcon} titulo={error.status === 404 ? 'Esa fila ya no está en la lista' : 'No se pudo abrir la revisión'} descripcion={error.mensaje}
					accion={<Button variant="outlined" onClick={error.status === 404 ? onVolver : () => cargar()}>{error.status === 404 ? textoVolver : 'Reintentar'}</Button>} />
			)}
			{!cargando && datos && !datos.gestion && (
				<EstadoPantalla icono={ErrorOutlineIcon} titulo="Este pago no tiene visita" descripcion="La cuenta no tiene visitas de los procesos elegidos: no hay fotos que revisar." />
			)}
			{!cargando && datos?.gestion && datos.visita_fuera_de_alcance && (
				<Alert severity="info" sx={{ mb: 2 }}>No puedes ver ni cambiar las fotos de esta visita: su proceso o su gestor no están a tu cargo.</Alert>
			)}
			{!cargando && v && (
				<>
					{!enFecha && <Alert severity="info" sx={{ mb: 2 }}>{v.puede_fecha?.mensaje}</Alert>}
					{v.comparten_fotos > 0 && <Alert severity="info" icon={false} sx={{ mb: 2 }}>Esta cuenta tiene {v.comparten_fotos} visitas ese día: comparten las mismas fotos (la ficha toma las fotos por cuenta y día).</Alert>}
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 1.5 }}>
						{TIPOS.map((t, k) => <Box key={t} sx={{ minWidth: 0 }}>{tarjeta(t, principales[k])}</Box>)}
					</Box>
					{datos.puede?.marcar && revisables.length > 0 && (
						<Box sx={{ mb: 2 }}>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
								<b>Revisada, sirve:</b> la marca como revisada (no cambia nada) y se puede quitar. <b>No sirve:</b> la quita de la visita y, si no hay otra foto de ese tipo ese día, la visita queda incompleta (se puede deshacer en los cambios de la visita). <b>Cambiar…:</b> pone otra foto (reemplazar, cambiar de tipo o quitar).
							</Typography>
							<Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Con el teclado: la S marca “Revisada, sirve” y la N, “No sirve” (después un número del 1 al 4). Las flechas cambian de foto y, al llegar a la orilla, de cuenta.</Typography>
						</Box>
					)}

					{/* D6: fachada de una visita pasada (solo fachada, predio localizado, hasta 12 meses). */}
					{datos.fachadas_pasadas.length > 0 && datos.puede?.copiar_fachada && enFecha && (
						<Tarjeta id="pv-pasadas" sx={{ mb: 2 }} titulo={`Fachadas de visitas pasadas de esta cuenta (${datos.fachadas_pasadas.length})`}
							descripcion={`Solo la fachada se puede reutilizar (el predio no cambia); la evidencia nunca, porque prueba lo que se hizo ese día. Predio localizado, hasta ${datos.meses_fachada} meses antes.`}>
							<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
								{datos.fachadas_pasadas.map((f) => (
									<Box key={f.id} sx={{ width: 150 }}>
										{f.mini
											? <Miniatura token={f.mini} alt={`Fachada del ${fechaLarga(f.dia)}`} ancho={150} alto={112} />
											: <Box component="img" src={f.url} alt={`Fachada del ${fechaLarga(f.dia)}`} sx={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}` }} />}
										<Typography sx={{ fontSize: letra.nota, color: colores.texto2, ...tnum }}>Visita del {fechaLarga(f.dia)}</Typography>
										<Button size="small" sx={{ ml: -2 }} onClick={() => setCopiar({ foto: f, dia: v.dia, pideComentario: Boolean(v.puede_fecha?.pide_comentario) })}>Usar como fachada ›</Button>
									</Box>
								))}
							</Box>
						</Tarjeta>
					)}

					<Tarjeta id="pv-otras" sx={{ mb: 2 }} titulo={`Otras fotos de ese día (${otras.length})`} descripcion={otras.length ? textoOtras : undefined}>
						{otras.length === 0 ? <Typography sx={{ fontSize: letra.apoyo, color: colores.texto3, mt: -1 }}>No hay más fotos de la cuenta ese día.</Typography> : (
							<Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
								{otras.map((f) => {
									const sePuede = sePuedeHacerPrincipal(f, visibles)
									const deTipo = TIPOS.includes(f.clase)
									const quita = deTipo && !sePuede ? bloqueadoras(f, visibles) : []
									const accion = !puedeEditar || !deTipo ? null : sePuede ? 'hacer' : puedeQuitar ? 'usar' : null
									return (
										<Box key={f.id} draggable={puedeEditar} onDragStart={(e) => { e.dataTransfer.setData(MIME_FOTO, f.id); e.dataTransfer.effectAllowed = 'move' }} sx={{ width: 150, cursor: puedeEditar ? 'grab' : 'default' }}>
											<Box sx={{ position: 'relative' }}>
												<ButtonBase onClick={() => setVisor({ indice: visibles.indexOf(f) })} aria-label={`Ampliar ${TITULO[f.clase]?.toLowerCase() ?? 'foto'} de las ${textoHoraFoto(f)}`} sx={{ display: 'block', width: '100%', borderRadius: esquinas.control }}>
													{f.mini
														? <Miniatura token={f.mini} alt="" ancho={150} alto={112} />
														: <Box component="img" src={f.url} alt="" draggable={false} sx={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: esquinas.miniatura, border: `1px solid ${colores.linea}` }} />}
												</ButtonBase>
												{accion && (
													<Button size="small" variant="outlined" disabled={ocupado}
														onClick={() => (accion === 'hacer' ? hacerPrincipal(f) : pedirUsar(f))}
														aria-label={`${accion === 'hacer' ? 'Hacer principal' : 'Usar como principal'} la ${TITULO[f.clase].toLowerCase()} de las ${textoHoraFoto(f)}`}
														sx={{ position: 'absolute', left: 6, right: 6, bottom: 6, minHeight: 28, py: 0.25, px: 0.5, fontSize: letra.nota, whiteSpace: 'nowrap', bgcolor: colores.tarjeta, border: `1px solid ${colores.borde}`, boxShadow: sombras.foto, '&:hover': { bgcolor: colores.seleccion, borderColor: colores.marino, boxShadow: sombras.foto }, '&.Mui-disabled': { bgcolor: colores.tarjeta } }}>
														{accion === 'hacer' ? 'Hacer principal' : 'Usar como principal'}
													</Button>
												)}
											</Box>
											<Typography sx={{ fontSize: letra.nota, color: colores.tinta, mt: 0.5 }}>{TITULO[f.clase] ?? f.tipo}</Typography>
											<Typography sx={{ fontSize: letra.chica, color: colores.texto3, ...tnum }}>{textoHoraFoto(f)}</Typography>
											{quita.length > 0 && (
												<Typography sx={{ fontSize: letra.chica, color: colores.texto3 }}>
													{puedeQuitar ? `Para usarla se quita la de las ${quita.map(horaCorta).join(' y ')}` : `Para usarla hay que quitar la de las ${quita.map(horaCorta).join(' y ')} (necesitas permiso para quitar fotos)`}
												</Typography>
											)}
										</Box>
									)
								})}
							</Box>
						)}
					</Tarjeta>
				</>
			)}

			{/* Ubicación de la visita y posición del predio (la que usa la ficha), con su corrección sin salir del módulo. */}
			{!cargando && datos?.gestion && (
				<Tarjeta id="pv-ubicacion" titulo="Ubicación" sx={{ mb: 2 }}>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.3fr) minmax(0, 1fr)' }, gap: 2 }}>
						<LimiteMapa alto={240}>
							<MapaPunto actual={ubic} domicilio={dom} alto={240} etiquetaMapa={`Mapa de la visita y del predio de la cuenta ${cuenta}`} />
						</LimiteMapa>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2 }}>
								Punto V, la visita: {ubic ? coordenadas(ubic.lat, ubic.lon) : 'sin ubicación'}{ubic && dom ? `, a ${metrosTexto(metrosEntre(ubic, dom))} del predio` : ''}
							</Typography>
							{datos.puede?.corregir_ubicacion && v && <Button size="small" sx={{ alignSelf: 'flex-start', ml: -2 }} onClick={() => setUbicacion({ visita: v, accion: 'corregir' })}>Corregir ubicación de la visita ›</Button>}
							<Typography sx={{ fontSize: letra.apoyo, color: colores.texto2, mt: 1 }}>Punto D, la posición del predio (la que usa la ficha): {dom ? coordenadas(dom.lat, dom.lon) : 'sin posición'}</Typography>
							{predio?.sugerencia?.texto_origen && <Typography sx={{ fontSize: letra.nota, color: colores.texto3 }}>Sugerida: {coordenadas(predio.sugerencia.latitud, predio.sugerencia.longitud)}. {predio.sugerencia.texto_origen}</Typography>}
							{datos.puede?.corregir_posicion && predio && <Button size="small" sx={{ alignSelf: 'flex-start', ml: -2 }} onClick={() => setVerPosicion(true)}>Corregir posición del predio ›</Button>}
						</Box>
					</Box>
				</Tarjeta>
			)}

			{!cargando && v?.cambios?.length > 0 && (
				<Tarjeta aria-label="Cambios de la visita" sx={{ pt: 1.25 }}>
					<HistorialCambios cambios={v.cambios} abiertoInicial onDeshacer={(c) => setDeshacer({ cambio: c, cuenta: v.cuenta, visita: v })} />
				</Tarjeta>
			)}

			<Menu anchorEl={menu?.ancla} open={Boolean(menu)} onClose={() => setMenu(null)}>
				{menu && [
					<MenuItem key="r" onClick={() => { setAjuste({ accion: 'reemplazar', visita: v, foto: menu.foto }); setMenu(null) }}>Reemplazar por otra foto</MenuItem>,
					<MenuItem key="t" onClick={() => { setAjuste({ accion: 'cambiar_tipo', visita: v, foto: menu.foto }); setMenu(null) }}>Cambiar a {menu.foto.clase === 'fachada' ? 'evidencia' : 'fachada'}</MenuItem>,
					puedeQuitar && <MenuItem key="q" onClick={() => { setAjuste({ accion: 'ocultar', visita: v, foto: menu.foto }); setMenu(null) }}>Quitar de la visita</MenuItem>,
				].filter(Boolean)}
			</Menu>
			<VisorFotos abierto={Boolean(visor)} fotos={visibles} indice={visor?.indice ?? 0} cuenta={cuenta} onCambiar={(indice) => setVisor({ indice })} onCerrar={() => setVisor(null)} />
			<DialogoNoSirve foto={noSirve} motivos={datos?.motivos_revision ?? []} onCerrar={() => setNoSirve(null)} onConfirmar={(m, c) => marcar(noSirve, 'no_sirve', m, c)} />
			<DialogoCopiar pedido={copiar} onCerrar={() => setCopiar(null)} onConfirmar={copiarFachada} />
			<DialogoUsarPrincipal pedido={usar} onCerrar={() => setUsar(null)} onConfirmar={usarComoPrincipal} />
			{ctxOp && v && (
				<>
					<DialogoAjusteFoto pedido={ajuste} contexto={ctxOp} idUsuario={v.id_gestor} fecha={v.dia} pideComentario={Boolean(v.puede_fecha?.pide_comentario)}
						motivos={datos?.motivos?.foto ?? []} onCerrar={() => setAjuste(null)} onHecho={trasCambio} />
					<DialogoDeshacer pedido={deshacer} contexto={ctxOp} motivos={datos?.motivos?.deshacer ?? []} onCerrar={() => setDeshacer(null)} onHecho={trasCambio} />
					<DialogoUbicacion pedido={ubicacion} contexto={ctxOp} onCerrar={() => setUbicacion(null)} onHecho={trasCambio} />
				</>
			)}
			<DialogoPosicion abierto={verPosicion} contexto={{ idPlaza: filtros.idPlaza, idServicio: filtros.idServicio }} predio={predio} onCerrar={() => setVerPosicion(false)} onHecho={trasCambio} />
		</Box>
	)
}

Revision.propTypes = {
	filtros: PropTypes.object.isRequired,
	fila: PropTypes.object.isRequired,
	focos: PropTypes.array.isRequired,
	focoLista: PropTypes.string,
	fotoInicial: PropTypes.string,
	posicion: PropTypes.shape({ i: PropTypes.number, total: PropTypes.number }).isRequired,
	onAnterior: PropTypes.func,
	onSiguiente: PropTypes.func,
	onSiguienteIncompleta: PropTypes.func,
	onVolver: PropTypes.func.isRequired,
	textoVolver: PropTypes.string,
	onCambio: PropTypes.func.isRequired,
}

export default Revision

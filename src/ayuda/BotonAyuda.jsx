// S21-a: el botón "?" de la barra superior, con su panel y el recorrido de bienvenida. Plan: docs/sprints/S21-ayuda-en-los-modulos-plan.md, 3.
// Solo sale en los módulos de indice.js que la persona puede ver. Si el servicio falla, no se ofrece el recorrido y nada más cambia.
// S21-c: también atiende lo que se pide desde Ctrl+K o una novedad (pedir.js), en la pantalla del módulo o en cualquier otra.
import { useCallback, useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, Button, IconButton, Paper, Popper, Tooltip, Typography } from '@mui/material'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import useMisPermisos from '../hooks/useMisPermisos'
import { colores, esquinas, letra, pesoLetra, sombras } from '../tema/nombres'
import PanelAyuda from './PanelAyuda'
import Recorrido from './Recorrido'
import { anotarContestado, anotarOfrecido, guardarAyuda, leerAyuda, sePuedeOfrecer } from './estado'
import { MODULOS, frasesDe } from './indice'
import { NOVEDADES, claveNoAplica, hoyEnMexico, retirada } from './novedades'
import { EVENTO_AYUDA } from './pedir'
import { algoAbierto, cargando, enPantalla } from './pantalla'
import { MINIMO, alcanza, falta, moduloDe, pasosDe } from './reglas'

const REVISAR_MS = 500
const ESPERA_MS = 10 * 1000
const RECORDAR_MS = 6 * 1000
const OCULTO = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }

const AyudaDe = ({ modulo, tiene, idUsuario, pedido, alTomar }) => {
	const { pathname, search } = useLocation()
	const navegar = useNavigate()
	const [contenido, setContenido] = useState(null)
	const [error, setError] = useState(false)
	const [porOfrecer, setPorOfrecer] = useState(false)
	const [oferta, setOferta] = useState(0) // de cuántos pasos es el recorrido que se ofrece; 0 = no se ofrece
	const [panel, setPanel] = useState(false)
	const [pedida, setPedida] = useState(null) // { tarea, n } cuando se abrió desde Ctrl+K o una novedad
	const [recorrido, setRecorrido] = useState(null) // { pasos, suelto }
	const [aviso, setAviso] = useState('') // debajo del botón, unos segundos
	const boton = useRef(null)
	const control = useRef(null) // cierra el panel por el mismo camino que Atrás
	const despues = useRef(null) // lo que se hace cuando el panel ya se cerró
	const vivo = useRef(true)
	useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

	const cargar = useCallback(() => {
		setError(false)
		return modulo.cargar().then((m) => { if (vivo.current) setContenido(m.default) }).catch(() => { if (vivo.current) setError(true) })
	}, [modulo])
	useEffect(() => {
		leerAyuda(idUsuario).then((estado) => {
			if (!vivo.current || !falta(estado, modulo) || !sePuedeOfrecer(idUsuario, modulo.modulo)) return
			setPorOfrecer(true)
			cargar()
		}).catch(() => {}) // sin saber qué ha visto, no se ofrece
	}, [idUsuario, modulo, cargar])

	useEffect(() => {
		if (!pedido) return
		setAviso('')
		setRecorrido(null)
		setPedida(pedido)
		setPanel(true)
		if (!contenido) cargar()
		alTomar()
	}, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps

	// Se ofrece cuando la pantalla ya cargó y no hay nada abierto. Si se va a otra pestaña del módulo, la cuenta de pasos se ajusta.
	useEffect(() => {
		if (!porOfrecer || !contenido || panel || recorrido) return undefined
		const reloj = setInterval(() => {
			if (document.hidden || cargando() || algoAbierto()) return
			const n = pasosDe(contenido.recorrido, tiene, enPantalla).length
			if (n) anotarOfrecido(idUsuario, modulo.modulo)
			setOferta(n)
		}, REVISAR_MS)
		return () => clearInterval(reloj)
	}, [porOfrecer, contenido, panel, recorrido, tiene, idUsuario, modulo])
	// Al terminar, el foco vuelve al botón: cuando la tarjeta ya no está, porque antes ella lo retiene.
	const hubo = useRef(false)
	useEffect(() => {
		if (hubo.current && !recorrido) boton.current?.focus()
		hubo.current = Boolean(recorrido)
	}, [recorrido])
	useEffect(() => {
		if (!aviso) return undefined
		const reloj = setTimeout(() => setAviso(''), RECORDAR_MS)
		return () => clearTimeout(reloj)
	}, [aviso])

	const contestar = (estado) => {
		setPorOfrecer(false)
		setOferta(0)
		setRecorrido(null)
		anotarContestado(idUsuario, modulo.modulo)
		// S21-c: si es la primera vez que contesta el recorrido, las novedades publicadas (aun las que todavía no salen) no son para él (antes de guardar el recorrido,
		// para que no alcancen a salirle). Si algo falla, se vuelve a ofrecer otro día.
		const deAhora = NOVEDADES.filter((n) => n.modulo === modulo.modulo && !retirada(n, hoyEnMexico()))
		leerAyuda(idUsuario).then(async (visto) => {
			if (!visto.visto[`recorrido:${modulo.modulo}`]) for (const n of deAhora) await guardarAyuda(idUsuario, claveNoAplica(n), { estado: 'leida' })
			await guardarAyuda(idUsuario, `recorrido:${modulo.modulo}`, { version: modulo.version, estado })
		}).catch(() => {})
		setAviso('Lo encuentras de nuevo aquí, en el botón\u00a0?')
		boton.current?.focus()
	}
	const empezar = () => {
		const pasos = pasosDe(contenido.recorrido, tiene, enPantalla)
		if (pasos.length) setRecorrido({ pasos })
	}
	// Desde el panel. Si aquí no están todos los controles (otra pestaña del módulo), regresa a su inicio y espera a que cargue.
	// En una pantalla de detalle (una cuenta, un gestor) que sí tiene recorrido se queda ahí, para no perder lo que está viendo.
	const volverAVer = () => {
		const suyos = contenido.recorrido.filter((p) => alcanza(p.permiso, tiene)).length
		const aqui = pasosDe(contenido.recorrido, tiene, enPantalla).length
		if (aqui < suyos && (pathname === modulo.ruta ? search : !aqui)) navegar(modulo.ruta)
		const limite = Date.now() + ESPERA_MS
		const intentar = () => {
			if (!vivo.current) return
			const pasos = cargando() ? [] : pasosDe(contenido.recorrido, tiene, enPantalla)
			if (pasos.length) setRecorrido({ pasos })
			else if (Date.now() < limite) setTimeout(intentar, 200)
			else setAviso('El recorrido señala lo que hay en pantalla. Cuando veas la información (calculada o con una cuenta abierta), inténtalo de nuevo.')
		}
		setTimeout(intentar, 100)
	}
	const alCerrarPanel = () => {
		setPanel(false)
		const hacer = despues.current
		despues.current = null
		hacer?.()
	}
	const cerrarY = (hacer) => { despues.current = hacer; control.current.cerrar() }

	const frases = frasesDe(modulo)
	const nombre = `Ayuda ${frases.de}`
	return (
		<>
			<Tooltip title={nombre}>
				<IconButton ref={boton} aria-label={nombre} aria-haspopup="dialog" onClick={() => { setAviso(''); setPedida(null); setPanel(true); if (!contenido) cargar() }} sx={{ color: colores.accion }}><HelpOutlineIcon /></IconButton>
			</Tooltip>
			{/* Va junto al botón en el orden de Tab. No toma el foco ni tapa la pantalla: se puede seguir trabajando. */}
			{oferta > 0 && !recorrido && (
				<Paper component="section" aria-labelledby="oferta-titulo" elevation={0} data-recorrido="oferta"
					sx={{ position: 'fixed', zIndex: 1100, right: { xs: 12, sm: 24 }, left: { xs: 12, sm: 'auto' }, bottom: { xs: 12, sm: 24 }, width: { sm: 340 }, p: 2.5, bgcolor: colores.flotante, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, boxShadow: sombras.menu }}>
					<Typography id="oferta-titulo" component="h2" sx={{ fontSize: letra.destacado, fontWeight: pesoLetra.titulo, color: colores.tinta }}>Conoce {frases.el} en {oferta} pasos</Typography>
					<Typography sx={{ color: colores.texto2, mt: 0.5 }}>Te muestra dónde está cada cosa. No cambia nada.</Typography>
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
						<Button onClick={() => contestar('saltado')}>Saltar</Button>
						<Button variant="contained" onClick={empezar}>Empezar</Button>
					</Box>
				</Paper>
			)}
			<Box role="status" sx={OCULTO}>{aviso || (oferta > 0 && !recorrido ? `Hay un recorrido de ${oferta} pasos por ${frases.el}. Está junto al botón ${nombre}.` : '')}</Box>
			<Popper open={Boolean(aviso)} anchorEl={boton.current} placement="bottom-end" modifiers={[{ name: 'offset', options: { offset: [0, 8] } }]} sx={{ zIndex: 1250 }}>
				<Paper aria-hidden elevation={0} sx={{ px: 2, py: 1.25, maxWidth: 300, bgcolor: colores.flotante, color: colores.tinta, border: `1px solid ${colores.linea}`, borderRadius: esquinas.control, boxShadow: sombras.menu, fontSize: letra.cuerpo }}>{aviso}</Paper>
			</Popper>
			{panel && (
				<PanelAyuda modulo={modulo.modulo} frases={frases} contenido={contenido} error={error} control={control} onCerrar={alCerrarPanel} tiene={tiene} busqueda={search}
					tarea={pedida?.tarea} vez={pedida?.n}
					conRecorrido={Boolean(contenido) && contenido.recorrido.filter((p) => alcanza(p.permiso, tiene)).length >= MINIMO}
					onDonde={(paso) => cerrarY(() => setRecorrido({ pasos: [paso], suelto: true }))} onRecorrido={() => cerrarY(volverAVer)} />
			)}
			{recorrido && <Recorrido pasos={recorrido.pasos} suelto={recorrido.suelto} onFin={(estado) => { if (recorrido.suelto) setRecorrido(null); else contestar(estado) }} />}
		</>
	)
}
AyudaDe.propTypes = { modulo: PropTypes.object.isRequired, tiene: PropTypes.func.isRequired, idUsuario: PropTypes.number.isRequired, pedido: PropTypes.object, alTomar: PropTypes.func.isRequired }

// El panel encima de una pantalla que no es la suya: la respuesta y "Ir a …".
const PanelAparte = ({ modulo, pedido, tiene, onCerrar }) => {
	const navegar = useNavigate()
	const [contenido, setContenido] = useState(null)
	const [error, setError] = useState(false)
	const control = useRef(null)
	const despues = useRef(null)
	useEffect(() => {
		let vivo = true
		modulo.cargar().then((m) => { if (vivo) setContenido(m.default) }).catch(() => { if (vivo) setError(true) })
		return () => { vivo = false }
	}, [modulo])

	const alCerrar = () => {
		const hacer = despues.current
		despues.current = null
		onCerrar()
		hacer?.()
	}
	// Con la pestaña de la tarea, si tiene una.
	const ir = (tarea) => {
		const pestana = tarea?.en ? `?${new URLSearchParams(tarea.en)}` : ''
		despues.current = () => navegar(`${modulo.ruta}${pestana}`, { state: { desdeMenu: true } })
		control.current.cerrar()
	}
	return (
		<PanelAyuda modulo={modulo.modulo} frases={frasesDe(modulo)} contenido={contenido} error={error} control={control} onCerrar={alCerrar}
			tiene={tiene} tarea={pedido.tarea} vez={pedido.n} onIr={ir} />
	)
}
PanelAparte.propTypes = { modulo: PropTypes.object.isRequired, pedido: PropTypes.object.isRequired, tiene: PropTypes.func.isRequired, onCerrar: PropTypes.func.isRequired }

const BotonAyuda = () => {
	const { pathname } = useLocation()
	const { tiene, idUsuario } = useMisPermisos()
	const [pedido, setPedido] = useState(null) // { modulo, tarea, n }
	useEffect(() => {
		const alPedir = ({ detail }) => setPedido(detail)
		window.addEventListener(EVENTO_AYUDA, alPedir)
		return () => window.removeEventListener(EVENTO_AYUDA, alPedir)
	}, [])
	const atendido = useCallback(() => setPedido(null), [])
	const modulo = moduloDe(MODULOS, pathname, tiene)
	const aqui = pedido?.modulo === modulo?.modulo
	const otro = pedido && !aqui ? MODULOS.find((m) => m.modulo === pedido.modulo && tiene(m.permiso)) : null
	return (
		<>
			{modulo && idUsuario ? <AyudaDe key={`${idUsuario}|${modulo.modulo}`} modulo={modulo} tiene={tiene} idUsuario={idUsuario} pedido={aqui ? pedido : null} alTomar={atendido} /> : null}
			{otro && <PanelAparte key={otro.modulo} modulo={otro} pedido={pedido} tiene={tiene} onCerrar={atendido} />}
		</>
	)
}

export default BotonAyuda

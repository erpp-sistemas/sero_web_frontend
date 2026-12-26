// S21-a: el recorrido paso a paso y "Muéstrame dónde" (un solo paso). Oscurece la pantalla, enmarca el control y lo explica en una tarjeta.
// Teclado: Tab se queda en la tarjeta, ← → cambian de paso y Escape salta. Atrás del navegador también lo cierra (useCapa).
import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Box, Button, Modal, Paper, Typography, useMediaQuery } from '@mui/material'
import useCapa from '../hooks/useCapa'
import { colores, esquinas, letra, pesoLetra, sombras } from '../tema/nombres'
import { acomodar, marcoEnPantalla } from './pantalla'
import { lugarDe } from './reglas'

const ANCHO = 360

const Recorrido = ({ pasos, suelto = false, onFin }) => {
	const movil = useMediaQuery((t) => t.breakpoints.down('sm'))
	const [n, setN] = useState(0)
	const [donde, setDonde] = useState(null) // { marco, lugar }
	const tarjeta = useRef(null)
	const fin = useRef('saltado')
	const salir = useCapa(true, () => onFin(fin.current))
	const paso = pasos[n]
	const ultimo = n === pasos.length - 1
	const terminar = () => { fin.current = 'terminado'; salir() }
	const siguiente = () => (ultimo ? terminar() : setN(n + 1))

	// Al terminar el recorrido, la pantalla queda a la altura en que estaba. "Muéstrame dónde" sí la deja en el control.
	useEffect(() => {
		const zona = document.querySelector('main.content')
		const altura = zona?.scrollTop ?? 0
		return () => { if (zona && !suelto) zona.scrollTop = altura }
	}, [suelto])

	// Se mide en cada cuadro: el control puede moverse si algo termina de cargar o cambia el tamaño de la ventana.
	useEffect(() => {
		acomodar(paso.marca, movil)
		let cuadro
		let antes = ''
		const medir = () => {
			const marco = marcoEnPantalla(paso.marca, movil)
			const t = tarjeta.current?.getBoundingClientRect()
			if (t) {
				const nuevo = { marco, lugar: movil ? null : lugarDe(marco, t, { width: window.innerWidth, height: window.innerHeight }) }
				const texto = JSON.stringify(nuevo)
				if (texto !== antes) setDonde(nuevo)
				antes = texto
			}
			cuadro = requestAnimationFrame(medir)
		}
		medir()
		return () => cancelAnimationFrame(cuadro)
	}, [paso.marca, movil])

	const alTeclear = (e) => {
		if (suelto || e.altKey || e.ctrlKey || e.metaKey) return
		if (e.key === 'ArrowRight' && !ultimo) setN(n + 1)
		if (e.key === 'ArrowLeft' && n > 0) setN(n - 1)
	}
	const marco = donde?.marco
	return (
		<Modal open hideBackdrop onClose={() => salir()} disableScrollLock disableRestoreFocus>
			<Box tabIndex={-1} onKeyDown={alTeclear} sx={{ outline: 'none' }}>
				<Box aria-hidden data-recorrido="marco"
					sx={{
						position: 'fixed', pointerEvents: 'none', borderRadius: esquinas.control,
						...(marco ? { boxShadow: `0 0 0 3px ${colores.accion}, 0 0 0 5px ${colores.tarjeta}, 0 0 0 9999px ${colores.veloRecorrido}` } : { inset: 0, bgcolor: colores.veloRecorrido }),
					}} style={marco ? { top: marco.top, left: marco.left, width: marco.width, height: marco.height } : undefined} />
				<Paper ref={tarjeta} role="dialog" aria-modal="true" aria-labelledby="recorrido-titulo" aria-describedby="recorrido-texto" elevation={0}
					sx={{
						position: 'fixed', width: movil ? 'auto' : ANCHO, maxWidth: 'calc(100vw - 24px)', p: 2.5, bgcolor: colores.flotante, border: `1px solid ${colores.linea}`, borderRadius: esquinas.tarjeta, boxShadow: sombras.buscador,
						...(movil ? { left: 12, right: 12, bottom: 12 } : { opacity: donde ? 1 : 0 }),
					}} style={!movil && donde ? donde.lugar : undefined}>
					<Box aria-live="polite">
						{!suelto && <Typography sx={{ fontSize: letra.nota, color: colores.texto2, mb: 0.5 }}>Paso {n + 1} de {pasos.length}</Typography>}
						<Typography id="recorrido-titulo" component="h2" sx={{ fontSize: letra.destacado, fontWeight: pesoLetra.titulo, color: colores.tinta }}>{paso.titulo}</Typography>
						<Typography id="recorrido-texto" sx={{ color: colores.texto2, mt: 0.5 }}>{paso.texto}</Typography>
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2 }}>
						{!suelto && !ultimo && <Button onClick={() => salir()} sx={{ ml: -1 }}>Saltar</Button>}
						<Box sx={{ flex: 1 }} />
						{n > 0 && <Button variant="outlined" onClick={() => setN(n - 1)}>Atrás</Button>}
						<Button variant="contained" autoFocus onClick={siguiente}>{suelto ? 'Entendido' : ultimo ? 'Terminar' : 'Siguiente'}</Button>
					</Box>
				</Paper>
			</Box>
		</Modal>
	)
}
Recorrido.propTypes = {
	pasos: PropTypes.arrayOf(PropTypes.shape({ marca: PropTypes.string, titulo: PropTypes.string, texto: PropTypes.string })).isRequired,
	suelto: PropTypes.bool, onFin: PropTypes.func.isRequired,
}

export default Recorrido

// S20-c Avisos de SERO: cuántos hay sin leer (cada minuto y al volver a la pestaña) y lo que pide una notificación al tocarla.
// Si falla, la campana sigue con lo último que supo: nunca afecta a la pestaña de SOS y soporte.
// `activo` = se ve la pestaña: con los avisos llegando (estado 'activo') y, además, a quien administra los avisos aunque estén
// apagados, en prueba o el servidor no conteste, para que la pestaña diga por qué está vacía.
// S21-c: las novedades de la ayuda salen en la misma pestaña y suman al mismo número, aunque los avisos estén apagados o la persona
// no tenga avisos.read. `delServidor` = además hay que pedir y mostrar los avisos.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { avisosNuevosRequest, ligarEquipoRequest } from '../../api/avisos'
import useNovedades from '../../ayuda/useNovedades'
import useMisPermisos from '../../hooks/useMisPermisos'
import { huellaDeEsteEquipo } from './equipo'

const CADA_MS = 60 * 1000
export const CAMBIARON = 'sero:avisos' // alguien marcó leídos en otra parte de la página
export const avisarCambio = (nuevos) => window.dispatchEvent(new CustomEvent(CAMBIARON, { detail: nuevos }))
const rutaInterna = (r) => typeof r === 'string' && /^\/(?![/\\])/.test(r)

const useAvisos = () => {
	const { tiene } = useMisPermisos()
	const ver = tiene('avisos.read')
	const administra = tiene('avisos_envios.read')
	const [dato, setDato] = useState({ estado: null, nuevos: 0 })
	const navegar = useNavigate()

	const leer = useCallback(() => avisosNuevosRequest()
		.then(({ data }) => setDato({ estado: data.estado, nuevos: data.nuevos }))
		.catch(() => setDato((x) => (x.estado ? x : { estado: 'falla', nuevos: 0 }))), [])
	useEffect(() => {
		if (!ver) {
			setDato({ estado: null, nuevos: 0 })
			return undefined
		}
		const siSeVe = () => { if (document.visibilityState === 'visible') leer() }
		const alCambiar = (e) => setDato((x) => ({ ...x, nuevos: e.detail }))
		leer()
		const reloj = setInterval(siSeVe, CADA_MS)
		document.addEventListener('visibilitychange', siSeVe)
		window.addEventListener(CAMBIARON, alCambiar)
		// Si este equipo ya tenía las notificaciones activadas, quedan ligadas a la sesión de ahora.
		huellaDeEsteEquipo().then((h) => h && ligarEquipoRequest(h)).catch(() => {})
		return () => {
			clearInterval(reloj)
			document.removeEventListener('visibilitychange', siSeVe)
			window.removeEventListener(CAMBIARON, alCambiar)
		}
	}, [ver, leer])

	useEffect(() => {
		if (!ver || !('serviceWorker' in navigator)) return undefined
		const alMensaje = ({ data, ports }) => {
			if (data?.tipo === 'sero-aviso-nuevo') leer()
			if (data?.tipo === 'sero-abrir-aviso' && rutaInterna(data.ruta)) {
				ports[0]?.postMessage('listo')
				navegar(data.ruta)
			}
		}
		navigator.serviceWorker.addEventListener('message', alMensaje)
		navigator.serviceWorker.startMessages?.()
		return () => navigator.serviceWorker.removeEventListener('message', alMensaje)
	}, [ver, leer, navegar])

	const novedades = useNovedades()
	const llegan = dato.estado === 'activo'
	const delServidor = ver && (llegan || (administra && dato.estado !== null))
	return {
		activo: delServidor || novedades.lista.length > 0, delServidor, novedades,
		estado: dato.estado, nuevos: (ver && llegan ? dato.nuevos : 0) + novedades.sinLeer,
	}
}
export default useAvisos

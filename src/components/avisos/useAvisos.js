// S20-c Avisos de SERO: cuántos hay sin leer (cada minuto y al volver a la pestaña) y lo que pide una notificación al tocarla.
// Si falla, la campana sigue con lo último que supo: nunca afecta a la pestaña de SOS y soporte.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { avisosNuevosRequest, ligarEquipoRequest } from '../../api/avisos'
import useMisPermisos from '../../hooks/useMisPermisos'
import { huellaDeEsteEquipo } from './equipo'

const CADA_MS = 60 * 1000
export const CAMBIARON = 'sero:avisos' // alguien marcó leídos en otra parte de la página
export const avisarCambio = (nuevos) => window.dispatchEvent(new CustomEvent(CAMBIARON, { detail: nuevos }))
const rutaInterna = (r) => typeof r === 'string' && /^\/(?![/\\])/.test(r)

const useAvisos = () => {
	const { tiene } = useMisPermisos()
	const ver = tiene('avisos.read')
	const [estado, setEstado] = useState({ activo: false, nuevos: 0 })
	const navegar = useNavigate()

	const leer = useCallback(() => avisosNuevosRequest().then(({ data }) => setEstado({ activo: data.estado === 'activo', nuevos: data.nuevos })).catch(() => {}), [])
	useEffect(() => {
		if (!ver) {
			setEstado({ activo: false, nuevos: 0 })
			return undefined
		}
		const siSeVe = () => { if (document.visibilityState === 'visible') leer() }
		const alCambiar = (e) => setEstado((x) => ({ ...x, nuevos: e.detail }))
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

	return estado
}
export default useAvisos

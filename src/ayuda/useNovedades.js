// S21-c: las novedades de esta persona y cómo marcarlas leídas. Si el servicio de ayuda falla, no hay novedades y nada más cambia.
import { useCallback, useEffect, useState } from 'react'
import { leerRecientes } from '../components/armazon/buscador'
import useMisPermisos from '../hooks/useMisPermisos'
import { EVENTO_ESTADO, guardarAyuda, leerAyuda } from './estado'
import { MODULOS } from './indice'
import { NOVEDADES, claveLeida, hoyEnMexico, novedadesDe, vigente } from './novedades'

const useNovedades = () => {
	const { tiene, idUsuario } = useMisPermisos()
	const [dato, setDato] = useState(null) // { idUsuario, estado }
	const hoy = hoyEnMexico()
	// Solo se pregunta qué ha visto si hay alguna que le pueda tocar.
	const hay = Boolean(idUsuario) && NOVEDADES.some((n) => vigente(n, hoy) && MODULOS.some((m) => m.modulo === n.modulo && tiene(m.permiso)))

	useEffect(() => {
		if (!hay) return undefined
		let vivo = true
		const leer = () => leerAyuda(idUsuario).then((estado) => { if (vivo) setDato({ idUsuario, estado }) }).catch(() => {})
		leer()
		window.addEventListener(EVENTO_ESTADO, leer)
		return () => {
			vivo = false
			window.removeEventListener(EVENTO_ESTADO, leer)
		}
	}, [hay, idUsuario])

	const lista = hay && dato?.idUsuario === idUsuario
		? novedadesDe({ modulos: MODULOS, tiene, estado: dato.estado, recientes: leerRecientes(idUsuario), hoy })
		: []

	// Una tras otra: cada respuesta trae todo lo visto y la última debe traerlas todas.
	const leer = useCallback(async (novedades) => {
		for (const n of novedades.filter((x) => !x.leida)) await guardarAyuda(idUsuario, claveLeida(n), { estado: 'leida' })
	}, [idUsuario])

	return { lista, sinLeer: lista.filter((n) => !n.leida).length, leer }
}

export default useNovedades

// S19: lee al entrar, al volver a la pestaña y cada 5 minutos. Mientras se renueva se queda lo que ya se veía; si falla la renovación, también.
import { useCallback, useEffect, useRef, useState } from 'react'
import { mensajeDeError } from '../../api/usuariosAdmin'

const CADA_MS = 5 * 60 * 1000
const MINIMO_MS = 15 * 1000 // cambiar de pestaña varias veces seguidas no vuelve a pedir

// clave null = todavía no se pide. Devuelve { data, error, cargando, recargar(), poner(fn) }.
const useRenovar = (clave, pedir, falla) => {
	const [estado, setEstado] = useState({ clave: null, data: null, error: '' })
	const actual = useRef({})
	actual.current = { clave, pedir }
	const ultima = useRef(0)
	const cargar = useCallback(async () => {
		if (!clave) return
		ultima.current = Date.now()
		try {
			const { data } = await actual.current.pedir()
			if (actual.current.clave === clave) setEstado({ clave, data, error: '' })
		} catch (e) {
			if (actual.current.clave === clave) setEstado((p) => (p.clave === clave && p.data ? p : { clave, data: null, error: mensajeDeError(e, falla) }))
		}
	}, [clave, falla])
	useEffect(() => {
		cargar()
		const alVolver = () => { if (document.visibilityState === 'visible' && Date.now() - ultima.current > MINIMO_MS) cargar() }
		const reloj = setInterval(() => { if (document.visibilityState === 'visible') cargar() }, CADA_MS)
		document.addEventListener('visibilitychange', alVolver)
		window.addEventListener('focus', alVolver)
		return () => {
			clearInterval(reloj)
			document.removeEventListener('visibilitychange', alVolver)
			window.removeEventListener('focus', alVolver)
		}
	}, [cargar])
	const reintentar = useCallback(() => { setEstado({ clave: null, data: null, error: '' }); cargar() }, [cargar])
	const poner = useCallback((fn) => setEstado((e) => (e.data ? { ...e, data: fn(e.data) } : e)), [])
	const suyo = estado.clave === clave ? estado : { data: null, error: '' }
	return { data: suyo.data, error: suyo.error, cargando: Boolean(clave) && !suyo.data && !suyo.error, recargar: cargar, reintentar, poner }
}

export default useRenovar

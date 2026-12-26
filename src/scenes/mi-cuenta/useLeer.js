// S20 Mi cuenta: lo que cada tarjeta pide al servidor.
import { useCallback, useEffect, useRef, useState } from 'react'
import { mensajeDeError } from '../../api/usuariosAdmin'

// Pide una vez y guarda { datos, error, cargando }. `pedir` debe ser estable (una función del módulo).
const useLeer = (pedir) => {
	const [estado, setEstado] = useState({ cargando: true, datos: null, error: '' })
	const vivo = useRef(true)
	const leer = useCallback(() => {
		setEstado((e) => ({ ...e, cargando: true, error: '' }))
		pedir()
			.then(({ data }) => { if (vivo.current) setEstado({ cargando: false, datos: data, error: '' }) })
			.catch((e) => { if (vivo.current) setEstado((x) => ({ ...x, cargando: false, error: mensajeDeError(e, 'No se pudo cargar. Intenta de nuevo.') })) })
	}, [pedir])
	useEffect(() => {
		vivo.current = true
		leer()
		return () => { vivo.current = false }
	}, [leer])
	return { ...estado, leer, poner: (datos) => setEstado({ cargando: false, datos, error: '' }) }
}
export default useLeer

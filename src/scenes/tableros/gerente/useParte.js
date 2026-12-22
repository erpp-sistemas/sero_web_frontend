// S08-b: una sección del tablero. claveBase (plaza y servicio) decide si lo anterior se puede dejar atenuado mientras llega lo nuevo.
import { useCallback, useEffect, useRef, useState } from 'react'
import { tableroGerenteRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'

const useParte = (nombre, ctx, clave, claveBase) => {
	const [estado, setEstado] = useState({})
	const vigente = useRef(clave)
	vigente.current = clave
	const cargar = useCallback(() => {
		if (!clave) return
		setEstado((e) => ({ ...e, error: null }))
		tableroGerenteRequest(nombre, ctx)
			.then(({ data }) => { if (vigente.current === clave) setEstado({ clave, base: claveBase, data }) })
			.catch((e) => {
				if (vigente.current !== clave) return
				setEstado((previo) => ({ ...previo, error: { clave, status: e?.response?.status ?? 0, codigo: e?.response?.data?.codigo, mensaje: mensajeDeError(e, 'No se pudo cargar esta parte.') } }))
			})
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(cargar, [cargar])
	const deEstaPlaza = estado.base === claveBase
	return { data: deEstaPlaza ? estado.data ?? null : null, actual: Boolean(clave) && estado.clave === clave, error: estado.error?.clave === clave ? estado.error : null, recargar: cargar }
}

export default useParte

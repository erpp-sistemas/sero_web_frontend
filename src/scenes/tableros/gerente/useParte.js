// S08-b: una sección del tablero. claveBase (plaza y servicio) decide si lo anterior se puede dejar atenuado mientras llega lo nuevo.
// Lo último que se vio se guarda en memoria: al regresar de otra pantalla el tablero sale completo de inmediato (y en el mismo lugar) mientras
// se vuelve a pedir por si algo cambió.
import { useCallback, useEffect, useRef, useState } from 'react'
import { tableroGerenteRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'

const VISTOS_MAXIMO = 24
const VIGENCIA_MS = 30 * 60 * 1000
const vistos = new Map() // 'parte|clave' → { data, en }
const recordar = (k, data) => {
	vistos.delete(k)
	vistos.set(k, { data, en: Date.now() })
	if (vistos.size > VISTOS_MAXIMO) vistos.delete(vistos.keys().next().value)
}
const visto = (k) => { const v = vistos.get(k); return v && Date.now() - v.en < VIGENCIA_MS ? v.data : null }

const useParte = (nombre, ctx, clave, claveBase) => {
	const k = `${nombre}|${clave}`
	const [estado, setEstado] = useState({})
	const vigente = useRef(clave)
	vigente.current = clave
	const cargar = useCallback(() => {
		if (!clave) return
		setEstado((e) => ({ ...e, error: null }))
		tableroGerenteRequest(nombre, ctx)
			.then(({ data }) => { recordar(k, data); if (vigente.current === clave) setEstado({ clave, base: claveBase, data }) })
			.catch((e) => {
				if (vigente.current !== clave) return
				setEstado((previo) => ({ ...previo, error: { clave, status: e?.response?.status ?? 0, codigo: e?.response?.data?.codigo, mensaje: mensajeDeError(e, 'No se pudo cargar esta parte.') } }))
			})
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(cargar, [cargar])
	const error = estado.error?.clave === clave ? estado.error : null
	if (clave && estado.clave !== clave) {
		const antes = visto(k)
		if (antes) return { data: antes, actual: true, error, recargar: cargar }
	}
	const deEstaPlaza = estado.base === claveBase
	return { data: deEstaPlaza ? estado.data ?? null : null, actual: Boolean(clave) && estado.clave === clave, error, recargar: cargar }
}

export default useParte

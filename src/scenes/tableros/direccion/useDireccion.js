// S08-e: todo el tablero viene en una respuesta (cada plaza ya trae su límite de tiempo en el servidor). Lo último que se vio se guarda en
// memoria: al regresar del Tablero de Gerente sale completo de inmediato, mientras se vuelve a pedir por si algo cambió.
import { useCallback, useEffect, useRef, useState } from 'react'
import { tableroDireccionRequest } from '../../../api/tableroDireccion'
import { mensajeDeError } from '../../../api/usuariosAdmin'

const VISTOS_MAXIMO = 8
const VIGENCIA_MS = 30 * 60 * 1000
const vistos = new Map() // clave → { data, en }
const visto = (k) => { const v = vistos.get(k); return v && Date.now() - v.en < VIGENCIA_MS ? v.data : null }

const useDireccion = (ctx, clave) => {
	const [estado, setEstado] = useState({}) // { clave, data, error }
	const [cargando, setCargando] = useState(false)
	const vigente = useRef(clave)
	vigente.current = clave
	const cargar = useCallback(() => {
		if (!clave) return
		setCargando(true)
		tableroDireccionRequest(ctx)
			.then(({ data }) => {
				vistos.delete(clave)
				vistos.set(clave, { data, en: Date.now() })
				if (vistos.size > VISTOS_MAXIMO) vistos.delete(vistos.keys().next().value)
				if (vigente.current === clave) setEstado({ clave, data })
			})
			.catch((e) => { if (vigente.current === clave) setEstado((p) => ({ ...p, error: { clave, mensaje: mensajeDeError(e, 'No se pudo cargar el tablero.') } })) })
			.finally(() => { if (vigente.current === clave) setCargando(false) })
	}, [clave]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(cargar, [cargar])
	const error = estado.error?.clave === clave ? estado.error.mensaje : ''
	const antes = clave && estado.clave !== clave ? visto(clave) : null
	return { data: antes ?? estado.data ?? null, actual: Boolean(antes) || (Boolean(clave) && estado.clave === clave), error, cargando, recargar: cargar }
}

export default useDireccion

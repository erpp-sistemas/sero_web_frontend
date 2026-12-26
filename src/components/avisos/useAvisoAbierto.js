// S20-c Al llegar al Inicio desde un aviso (?plaza=&servicio=&proceso=&aviso=): elige esa plaza, lo marca como leído y limpia la dirección.
// Devuelve { listo, aviso }: listo = false mientras se acomoda, para no pedir antes los datos de otra plaza.
import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { marcarLeidosRequest } from '../../api/avisos'
import { setContexto } from '../../features/contexto/contextoSlice'
import { avisarCambio } from './useAvisos'

const PARAMETROS = ['plaza', 'servicio', 'proceso', 'aviso']
const entero = (x) => (/^\d{1,15}$/.test(x ?? '') ? Number(x) : null)

const useAvisoAbierto = () => {
	const [busqueda, setBusqueda] = useSearchParams()
	const asignado = useSelector((s) => s.user.place_service_process)
	const actual = useSelector((s) => s.contexto)
	const despachar = useDispatch()
	const [nota, setNota] = useState('')
	const hay = PARAMETROS.some((x) => busqueda.has(x))
	const hecho = useRef('')
	useEffect(() => {
		const clave = busqueda.toString()
		if (!hay || hecho.current === clave) return
		hecho.current = clave
		const [plaza, servicio, proceso, aviso] = PARAMETROS.map((x) => entero(busqueda.get(x)))
		setNota('')
		if (plaza && servicio) {
			const s = (Array.isArray(asignado) ? asignado : []).find((p) => p.id_plaza === plaza)?.servicios?.find((x) => x.id_servicio === servicio)
			const mismo = actual.id_plaza === plaza && actual.id_servicio === servicio
			const r = s?.procesos?.find((x) => x.id_proceso === (proceso ?? (mismo ? actual.id_proceso : null))) ?? s?.procesos?.[0]
			if (s) despachar(setContexto({ id_plaza: plaza, id_servicio: servicio, id_proceso: r?.id_proceso ?? null }))
			else setNota('El aviso es de una plaza que ya no tienes asignada. Esto es lo que espera de ti en la que tienes elegida.')
		}
		if (aviso) marcarLeidosRequest([aviso]).then(({ data }) => avisarCambio(data.nuevos)).catch(() => {}) // sigue como nuevo en la campana
		setBusqueda((previa) => {
			const p = new URLSearchParams(previa)
			PARAMETROS.forEach((x) => p.delete(x))
			return p
		}, { replace: true })
	}, [hay, busqueda, setBusqueda, asignado, actual, despachar])
	useEffect(() => { if (!hay) hecho.current = '' }, [hay])
	return { listo: !hay, nota }
}
export default useAvisoAbierto

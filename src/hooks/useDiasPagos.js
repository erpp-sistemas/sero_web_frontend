// S08-a1: días con los que se calculan los pagos válidos. Los elige la persona; el servidor recuerda lo último por plaza y servicio
// (GET/PUT /pagos-dias) y da las opciones y los límites: aquí no hay ningún número (npm run check:dias-pagos del backend).
//   - usePreferenciaDias: lo recordado y cómo recordarlo (Pagos válidos (beta), que aplica los días con "Calcular").
//   - useDiasPagos: además lleva los días en la dirección (?dias=), que mandan sobre lo recordado: así un enlace o la pantalla a la
//     que se va calculan con los mismos. Abrir un enlace no cambia lo recordado; solo elegir.
// todas: un solo número para todas las plazas (Tablero de Dirección), recordado aparte de los de cada plaza.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { diasPagosRequest, recordarDiasPagosRequest } from '../api/diasPagos'
import { diasDireccionRequest, recordarDiasDireccionRequest } from '../api/tableroDireccion'
import { mensajeDeError } from '../api/usuariosAdmin'

export const enDias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`
export const diasDeTexto = (t) => (/^\d{1,4}$/.test(t ?? '') ? Number(t) : null)
export const diasValidos = (n, pref) => Number.isInteger(n) && Boolean(pref) && n >= pref.minimo && n <= pref.maximo
// La misma ruta con los días, para los enlaces entre pantallas.
export const conDias = (ruta, dias) => (dias ? `${ruta}${ruta.includes('?') ? '&' : '?'}dias=${dias}` : ruta)

const TODAS = 'todas'
const leerDias = (clave) => (clave === TODAS ? diasDireccionRequest() : diasPagosRequest(...clave.split('|')))
const guardarDias = (clave, dias) => (clave === TODAS ? recordarDiasDireccionRequest(dias) : recordarDiasPagosRequest(...clave.split('|'), dias))

export const usePreferenciaDias = ({ idPlaza, idServicio, todas = false, activo = true }) => {
	const clave = !activo ? null : todas ? TODAS : idPlaza && idServicio ? `${idPlaza}|${idServicio}` : null
	const [leido, setLeido] = useState(null) // { clave, pref } | { clave, error }
	const [sinRecordar, setSinRecordar] = useState(false)
	const vigente = useRef(clave)
	vigente.current = clave

	const leer = useCallback(() => {
		if (!clave) return
		setSinRecordar(false)
		leerDias(clave)
			.then(({ data }) => { if (vigente.current === clave) setLeido({ clave, pref: data }) })
			.catch((e) => { if (vigente.current === clave) setLeido({ clave, error: mensajeDeError(e, 'No se pudo leer con cuántos días calculas.') }) })
	}, [clave])
	useEffect(leer, [leer])

	const recordar = useCallback((dias) => {
		if (!clave) return
		setLeido((l) => (l?.clave === clave && l.pref ? { clave, pref: { ...l.pref, dias, recordado: true } } : l))
		guardarDias(clave, dias)
			.then(() => { if (vigente.current === clave) setSinRecordar(false) })
			.catch(() => { if (vigente.current === clave) setSinRecordar(true) })
	}, [clave])

	const actual = leido?.clave === clave ? leido : null
	return { clave, pref: actual?.pref ?? null, error: actual?.error ?? '', reintentar: () => { setLeido(null); leer() }, recordar, sinRecordar }
}

const useDiasPagos = ({ idPlaza, idServicio, todas = false, activo = true }) => {
	const preferencia = usePreferenciaDias({ idPlaza, idServicio, todas, activo })
	const { clave, pref, recordar } = preferencia
	const [busqueda, setBusqueda] = useSearchParams()
	const enUrl = busqueda.get('dias')
	// Los días de la dirección son de la plaza y el servicio con los que se abrió: al cambiarlos en el selector ya no aplican.
	const claveUrl = useRef(null)
	const deOtro = claveUrl.current !== null && clave !== null && claveUrl.current !== clave
	const deUrl = deOtro ? null : diasDeTexto(enUrl)
	const dias = pref ? (diasValidos(deUrl, pref) ? deUrl : pref.dias) : null

	// S21: se parte de la dirección de este momento, no de la del último dibujo. Si no, al cerrar un panel (que quita su parámetro)
	// esto lo volvía a poner, y había que cerrar dos veces.
	const ponerEnUrl = useCallback((n) => setBusqueda(() => {
		const p = new URLSearchParams(window.location.search)
		if (n) p.set('dias', String(n))
		else p.delete('dias')
		return p
	}, { replace: true }), [setBusqueda])

	useEffect(() => {
		if (!clave) return
		if (deOtro) {
			claveUrl.current = clave
			ponerEnUrl(null)
			return
		}
		claveUrl.current = clave
		if (dias && enUrl !== String(dias)) ponerEnUrl(dias)
	}, [clave, dias, enUrl]) // eslint-disable-line react-hooks/exhaustive-deps

	const elegir = (n) => {
		if (!diasValidos(n, pref)) return
		ponerEnUrl(n)
		if (n !== pref.dias || !pref.recordado) recordar(n)
	}
	return { ...preferencia, dias, elegir }
}

export default useDiasPagos

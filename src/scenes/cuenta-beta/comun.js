// S16 Información de la cuenta (beta): textos y la carga de cada sección (si una falla, solo esa dice "Reintentar").
import { useCallback, useEffect, useState } from 'react'
import { mensajeDeError } from '../../api/usuariosAdmin'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const nombreMes = (m) => (m ? `${MESES[Number(m.slice(5, 7)) - 1]} de ${m.slice(0, 4)}` : '—')
export const mesCorto = (m) => `${MESES[Number(m.slice(5, 7)) - 1].slice(0, 3)} ${m.slice(2, 4)}`
export const fecha = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}` : '—')
export const hora = (f) => (f && f.length > 10 ? f.slice(11, 16) : '')
export const cuantos = (n, uno, varios) => `${n.toLocaleString('es-MX')} ${n === 1 ? uno : varios}`

export const ESTADO_POSICION = {
	con_posicion: { texto: 'Con posición propia', tipo: 'exito', explica: 'El predio tiene un punto que no comparte con muchas cuentas.' },
	aproximada: { texto: 'Posición aproximada', tipo: 'advertencia', explica: 'Varias cuentas tienen exactamente el mismo punto: es la posición de la calle o colonia, no la del predio.' },
	sin_posicion: { texto: 'Sin posición', tipo: 'advertencia', explica: 'El predio no tiene un punto en el mapa.' },
	fuera_del_area: { texto: 'Posición fuera del municipio', tipo: 'error', explica: 'El punto del predio está lejos del municipio: seguramente está mal.' },
}

// { datos, error, estado, cargando, reintentar, recargar } de una petición (`recargar` vuelve a pedir sin vaciar lo que se ve); `clave` null = todavía no se pide. Las respuestas viejas se descartan.
export const useSeccion = (clave, pedir) => {
	const [r, setR] = useState({ clave: null })
	const [intento, setIntento] = useState(0)
	useEffect(() => {
		if (!clave) return undefined
		let vigente = true
		setR((antes) => (antes.clave === clave && antes.datos ? antes : { clave }))
		pedir()
			.then(({ data }) => { if (vigente) setR({ clave, datos: data }) })
			.catch((e) => { if (vigente) setR({ clave, error: mensajeDeError(e, 'No se pudo cargar. Intenta de nuevo.'), estado: e?.response?.status, codigo: e?.response?.data?.codigo }) })
		return () => { vigente = false }
	}, [clave, intento]) // eslint-disable-line react-hooks/exhaustive-deps
	const reintentar = useCallback(() => {
		setR({ clave: null })
		setIntento((n) => n + 1)
	}, [])
	const recargar = useCallback(() => setIntento((n) => n + 1), [])
	const actual = r.clave === clave ? r : {}
	return { datos: actual.datos ?? null, error: actual.error ?? '', estado: actual.estado ?? null, codigo: actual.codigo ?? null, cargando: Boolean(clave) && !actual.datos && !actual.error, reintentar, recargar }
}

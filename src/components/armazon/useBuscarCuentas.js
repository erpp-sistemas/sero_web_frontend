// S13-2b: cuentas que empiezan con lo escrito en Ctrl+K. Espera 300 ms sin teclear y cancela la búsqueda anterior.
import { useCallback, useEffect, useState } from 'react'
import { buscarCuentasRequest } from '../../api/buscar'
import { mensajeDeError } from '../../api/usuariosAdmin'
import { ESPERA_MS, siguenIgual, textoDeCuenta } from './buscador'

const VACIO = { estado: 'nada', cuentas: [], hayMas: false, destinos: [], periodo: null, mensaje: null }

// estado: nada | corto | cargando | listo | error | no_disponible
const useBuscarCuentas = ({ texto, idPlaza, idServicio, activo }) => {
	const [r, setR] = useState(VACIO)
	const [intento, setIntento] = useState(0)
	const buscado = activo && idPlaza && idServicio ? textoDeCuenta(texto) : null

	useEffect(() => {
		if (!buscado || buscado === 'corto') {
			setR({ ...VACIO, estado: buscado ? 'corto' : 'nada' })
			return undefined
		}
		setR((antes) => ({ ...antes, estado: 'cargando', cuentas: siguenIgual(antes.cuentas, buscado), mensaje: null }))
		const control = new AbortController()
		const reloj = setTimeout(() => {
			buscarCuentasRequest({ q: buscado, idPlaza, idServicio }, control.signal)
				.then(({ data }) => setR({ estado: 'listo', cuentas: data.cuentas, hayMas: data.hay_mas, destinos: data.destinos, periodo: data.periodo_pagos ?? null, mensaje: null }))
				.catch((e) => {
					if (control.signal.aborted) return
					const sinPlaza = e?.response?.data?.codigo === 'plaza_no_disponible'
					setR({ ...VACIO, estado: sinPlaza ? 'no_disponible' : 'error', mensaje: mensajeDeError(e, 'No se pudo buscar. Intenta de nuevo.') })
				})
		}, ESPERA_MS)
		return () => {
			clearTimeout(reloj)
			control.abort()
		}
	}, [buscado, idPlaza, idServicio, intento])

	const reintentar = useCallback(() => setIntento((n) => n + 1), [])
	return { ...r, reintentar }
}

export default useBuscarCuentas

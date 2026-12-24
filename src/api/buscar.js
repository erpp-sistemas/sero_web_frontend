// S13-2b: búsqueda de cuentas de Ctrl+K. Devuelve { cuentas: [{ cuenta, direccion }], hay_mas, destinos, periodo_pagos }: nunca nombre ni adeudo.
import axios from './axios'

export const buscarCuentasRequest = ({ q, idPlaza, idServicio }, signal) =>
	axios.get('/buscar/cuentas', { params: { q, place_id: idPlaza, service_id: idServicio }, signal })

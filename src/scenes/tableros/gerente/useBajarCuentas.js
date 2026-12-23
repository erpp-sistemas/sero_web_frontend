// "Descargar para asignar" de una lista de cuentas del semáforo: desde su panel o desde la tarjeta de un color. Pocas, al momento; muchas, se preparan
// aparte (useDescargaGrande).
import { useState } from 'react'
import { tableroAsignarRequest } from '../../../api/tableroGerente'
import { errorDescarga, guardarArchivo } from './comun'

const useBajarCuentas = ({ ctx, grande }) => {
	const [bajando, setBajando] = useState('') // el color o la colonia que se está bajando
	const [error, setError] = useState('')
	const bajar = async (filtro, { total, directa, que }) => {
		setBajando(filtro.color ?? filtro.colonia)
		setError('')
		if (total > (directa ?? Infinity)) setError(await grande.pedir(ctx, filtro, que))
		else try { guardarArchivo(await tableroAsignarRequest(ctx, filtro), `cuentas-para-asignar-${ctx.dias}-dias-${ctx.fecha || ctx.hoy}.xlsx`) } catch (e) { setError(await errorDescarga(e)) }
		setBajando('')
	}
	return { bajando, error, bajar, quitarError: () => setError('') }
}

export default useBajarCuentas

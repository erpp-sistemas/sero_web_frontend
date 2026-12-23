// S08: "Descargar para asignar" cuando son muchas cuentas. El servidor prepara el archivo y aquí se pregunta cómo va; se puede cerrar el panel,
// cambiar de pantalla y regresar: la descarga pendiente se recuerda en esta pestaña.
import { useCallback, useEffect, useRef, useState } from 'react'
import { tableroArchivoRequest, tableroEstadoDescargaRequest, tableroPedirDescargaRequest } from '../../../api/tableroGerente'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { errorDescarga, guardarArchivo } from './comun'

const CLAVE = 'sero.tablero.descarga'
const CADA_MS = 2500
const leer = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE)) } catch { return null } }
const guardar = (v) => { try { if (v) sessionStorage.setItem(CLAVE, JSON.stringify(v)); else sessionStorage.removeItem(CLAVE) } catch { /* solo no se recuerda */ } }

const useDescargaGrande = () => {
	const [d, setD] = useState(() => { const v = leer(); return v ? { ...v, estado: v.estado ?? 'en_cola' } : null }) // { id, que, estado, avance, filas, error }
	const vivo = useRef(true)
	useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])
	const poner = (v) => { guardar(v); if (vivo.current) setD(v) }
	const enCurso = d && ['en_cola', 'preparando'].includes(d.estado)

	useEffect(() => {
		if (!enCurso) return undefined
		const t = setInterval(() => {
			tableroEstadoDescargaRequest(d.id)
				.then(({ data }) => { if (vivo.current) poner({ ...d, estado: data.estado, avance: data.avance_pct, filas: data.filas, error: data.error }) })
				.catch((e) => { if (e?.response?.status === 404) poner(null) }) // sin red: se vuelve a preguntar
		}, CADA_MS)
		return () => clearInterval(t)
	}, [d?.id, enCurso]) // eslint-disable-line react-hooks/exhaustive-deps

	// Regresa el mensaje de error, o '' si quedó pedida.
	const pedir = useCallback(async (ctx, filtro, que) => {
		try {
			const { data } = await tableroPedirDescargaRequest(ctx, filtro)
			poner({ id: data.id, que, estado: 'en_cola', avance: 0 })
			return ''
		} catch (e) {
			return mensajeDeError(e, 'No se pudo pedir la descarga.')
		}
	}, [])
	const bajar = async () => {
		try {
			guardarArchivo(await tableroArchivoRequest(d.id), 'cuentas-para-asignar.xlsx')
			poner(null)
		} catch (e) {
			poner({ ...d, estado: 'fallo', error: await errorDescarga(e) })
		}
	}
	return { d, enCurso: Boolean(enCurso), pedir, bajar, quitar: () => poner(null) }
}

export default useDescargaGrande

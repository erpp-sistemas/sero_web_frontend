// S05-H5.16: crear una carga y subir sus fotos, 5 a la vez, con avance y "Detener". La usan las tres formas y el aviso de
// carga sin terminar. items: [{ clave, nombre, tamano, cuenta, dia, tipo, id_gestor, id_proceso, id_gestion, sha256, leer }]
import { useRef, useState } from 'react'
import { mensajeDeError } from '../../../api/usuariosAdmin'
import { operacionCrearCargaRequest, operacionSubirFotoCargaRequest } from '../../../api/operacion'

const A_LA_VEZ = 5

const useCarga = (contexto, alTerminar) => {
	const [subida, setSubida] = useState(null) // { id, total, hechas, errores: [{clave, nombre, texto}], enCurso, noEstan }
	const detener = useRef(false)

	// Devuelve las claves de las fotos que quedaron subidas.
	const subirTareas = async (idCarga, tareas, base) => {
		detener.current = false
		setSubida({ id: idCarga, hechas: 0, errores: [], noEstan: 0, ...base, enCurso: true })
		const hechas = new Set()
		let siguiente = 0
		const trabajador = async () => {
			while (siguiente < tareas.length && !detener.current) {
				const t = tareas[siguiente++]
				try {
					const blob = await t.leer()
					await operacionSubirFotoCargaRequest(contexto, idCarga, t.n, blob)
					hechas.add(t.clave)
					setSubida((s) => ({ ...s, hechas: s.hechas + 1 }))
				} catch (e) {
					setSubida((s) => ({ ...s, errores: [...s.errores, { clave: t.clave, nombre: t.nombre, texto: mensajeDeError(e, 'No se pudo subir.') }] }))
				}
			}
		}
		await Promise.all(Array.from({ length: A_LA_VEZ }, trabajador))
		setSubida((s) => ({ ...s, enCurso: false }))
		await alTerminar?.()
		return hechas
	}

	// Lanza el error del servidor si la carga no se pudo crear (nada se subió).
	const subir = async ({ forma, motivo, comentario, items }) => {
		const { data } = await operacionCrearCargaRequest(contexto, {
			forma,
			motivo,
			...(comentario.trim() ? { comentario: comentario.trim() } : {}),
			archivos: items.map((x) => ({
				nombre: x.nombre, tamano: x.tamano, cuenta: x.cuenta, dia: x.dia, tipo: x.tipo, id_gestor: x.id_gestor,
				id_proceso: x.id_proceso, id_gestion: x.id_gestion, sha256: x.sha256,
			})),
		})
		const tareas = data.archivos.map((a, k) => ({ n: a.n, nombre: a.nombre, clave: items[k].clave, leer: items[k].leer }))
		return subirTareas(data.id, tareas, { total: data.total })
	}

	// Continuar una carga sin terminar con los archivos que se vuelven a elegir (se emparejan por nombre y tamaño).
	const continuar = async (lote, archivos) => {
		const faltan = (lote.archivos ?? []).filter((a) => a.estado !== 'subida' && a.estado !== 'cancelada')
		const porClave = new Map(archivos.map((a) => [`${a.name}|${a.size}`, a]))
		const tareas = faltan.filter((a) => porClave.has(`${a.nombre}|${a.tamano}`))
			.map((a) => ({ n: a.n, nombre: a.nombre, clave: `${a.n}`, leer: () => Promise.resolve(porClave.get(`${a.nombre}|${a.tamano}`)) }))
		return subirTareas(lote.id, tareas, { total: lote.total, hechas: lote.subidas, noEstan: faltan.length - tareas.length })
	}

	return {
		subida,
		subir,
		continuar,
		detener: () => { detener.current = true },
		limpiar: () => setSubida(null),
	}
}

export default useCarga

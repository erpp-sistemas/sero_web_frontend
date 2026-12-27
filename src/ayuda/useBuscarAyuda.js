// S21-c: tareas de ayuda para lo escrito en Ctrl+K. Los textos se bajan la primera vez que se escribe algo; nada sale del navegador.
import { useEffect, useMemo, useState } from 'react'
import { buscarAyuda, esPregunta, hayQueBuscar, indiceDe } from './buscar'
import { MODULOS } from './indice'

const useBuscarAyuda = (texto, activo, tiene) => {
	const [leido, setLeido] = useState({ de: null, contenidos: {} })
	const buscando = activo && hayQueBuscar(texto)
	const de = MODULOS.filter((m) => tiene(m.permiso)).map((m) => m.modulo).join()

	useEffect(() => {
		if (!buscando || leido.de === de) return undefined
		let vivo = true
		Promise.all(MODULOS.filter((m) => tiene(m.permiso)).map((m) => m.cargar().then((c) => [m.modulo, c.default])))
			.then((pares) => { if (vivo) setLeido({ de, contenidos: Object.fromEntries(pares) }) })
			.catch(() => {}) // sin los textos no hay grupo de ayuda; la búsqueda de siempre sigue igual
		return () => { vivo = false }
	}, [buscando, de, leido.de, tiene])

	const indice = useMemo(() => indiceDe(MODULOS, leido.contenidos, tiene), [leido, tiene])
	const resultados = useMemo(() => (buscando ? buscarAyuda(indice, texto) : []), [buscando, indice, texto])
	const pregunta = buscando && esPregunta(texto)
	return { resultados, pregunta, sinRespuesta: pregunta && leido.de === de && !resultados.length }
}

export default useBuscarAyuda

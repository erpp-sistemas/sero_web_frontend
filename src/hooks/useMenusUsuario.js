// S02-H2.1 / H2.6 (S07-d: se recarga cuando el editor del menú cambia algo): menús del usuario agrupados para el menú lateral y el buscador. Desde H2.6 salen de GET /me/menu
// (calculado con permisos, misma forma que /MenusUserId); el backend solo devuelve lo que la persona puede ver.
import { useEffect, useMemo, useState } from 'react'
import { obtenerMiMenuRequest } from '../api/usuariosAdmin'
import { EVENTO_MENU_CAMBIO } from '../api/menuAdmin'

// Grupos que el menú marca con la etiqueta "beta" (S05-H5.1; el nombre guardado en la base no la lleva).
const GRUPOS_BETA = new Set(['operacion_grupo'])

// Agrupa como lo hacía el menú anterior: menús padre (parent_menu_id = 0) ordenados por "orden" y sus hijos debajo.
export const agruparMenus = (menus) => {
	const lista = Array.isArray(menus) ? menus : []
	const grupos = lista
		.filter((m) => m.parent_menu_id === 0)
		.sort((a, b) => (a.orden || 0) - (b.orden || 0))
		.map((m) => ({ id: m.menu_id, nombre: m.name, icono: m.icon_mui, recurso: m.recurso, beta: GRUPOS_BETA.has(m.recurso), items: [] }))
	const porId = new Map(grupos.map((g) => [g.id, g]))
	lista.forEach((m) => {
		if (m.parent_menu_id === 0) return
		const grupo = porId.get(m.parent_menu_id)
		if (grupo) {
			grupo.items.push({ id: m.menu_id, nombre: m.name, icono: m.icon_mui, ruta: m.route || '#', grupo: grupo.nombre })
		}
	})
	return grupos.filter((g) => g.items.length > 0)
}

// Ruta con "/" al inicio, para comparar con location.pathname (en la base hay rutas sin "/", p. ej. "account-details").
export const rutaAbsoluta = (ruta) => (ruta && !ruta.startsWith('/') && ruta !== '#' ? `/${ruta}` : ruta)

const useMenusUsuario = (idUsuario) => {
	const [menus, setMenus] = useState([])
	const [cargando, setCargando] = useState(true)
	const [error, setError] = useState(false)
	const [version, setVersion] = useState(0)

	// S07-d: el editor del menú avisa cuando cambia algo; el menú lateral y la búsqueda se vuelven a pedir.
	useEffect(() => {
		const alCambiar = () => setVersion((v) => v + 1)
		window.addEventListener(EVENTO_MENU_CAMBIO, alCambiar)
		return () => window.removeEventListener(EVENTO_MENU_CAMBIO, alCambiar)
	}, [])

	useEffect(() => {
		let vigente = true
		if (!idUsuario) {
			setMenus([])
			setCargando(false)
			return undefined
		}
		// Al recargar por un cambio del editor no se muestra el esqueleto: el menú se actualiza en su lugar.
		if (version === 0) setCargando(true)
		setError(false)
		// idUsuario solo dispara la carga al cambiar de sesión: el backend usa la persona del token.
		obtenerMiMenuRequest()
			.then(({ data }) => {
				if (!vigente) return
				if (Array.isArray(data)) setMenus(data)
				else setError(true)
			})
			.catch(() => {
				if (vigente) setError(true)
			})
			.finally(() => vigente && setCargando(false))
		return () => {
			vigente = false
		}
	}, [idUsuario, version])

	const grupos = useMemo(() => agruparMenus(menus), [menus])
	const pantallas = useMemo(() => grupos.flatMap((g) => g.items), [grupos])

	return { grupos, pantallas, cargando, error }
}

export default useMenusUsuario

// S07-d: funciones del editor del menú (sin componentes, para que el refresco rápido funcione).

// "Superadmin, Director general y 2 más"
export const textoRoles = (ids, roles, max = 2) => {
	const nombres = ids.map((id) => roles.find((r) => r.id_rol === id)?.nombre).filter(Boolean)
	if (!nombres.length) return 'Ningún rol'
	if (nombres.length <= max + 1) return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`
	return `${nombres.slice(0, max).join(', ')} y ${nombres.length - max} más`
}

// Chip de cada aviso (el texto completo va en una línea debajo: toda clasificación se explica, DESIGN.md › e).
export const CHIP_AVISO = {
	oculta: { tipo: 'neutro', texto: 'Oculta' },
	nadie: { tipo: 'advertencia', texto: 'Nadie la ve' },
	vacia: { tipo: 'advertencia', texto: 'Vacía' },
	redirige: { tipo: 'neutro', texto: 'Solo redirige' },
	repetida: { tipo: 'info', texto: 'También en otra sección' },
	nota: { tipo: 'info', texto: 'Nota' },
	fuera_catalogo: { tipo: 'error', texto: 'Fuera del catálogo' },
}

// Menú que vería un rol: secciones visibles con sus opciones visibles (D3), más las opciones fijas de Armazon.jsx.
export const menuDeRol = (estado, idRol) => {
	if (!estado || idRol == null) return []
	const grupos = estado.secciones
		.filter((s) => s.activo)
		.map((s) => ({
			id: `s${s.id_menu}`,
			codigo: s.codigo,
			nombre: s.nombre,
			icono: s.icono,
			fija: false,
			items: s.opciones.filter((o) => o.activo && o.roles_ver.includes(idRol)).map((o) => ({ id: `o${o.id_sub_menu}`, nombre: o.nombre, icono: o.icono, fija: false })),
		}))
	const visibles = grupos.filter((g) => g.items.length > 0)
	for (const f of estado.fijas.filter((x) => x.roles_ver.includes(idRol))) {
		const item = { id: `f${f.id}`, nombre: f.nombre, icono: f.icono, fija: true }
		if (f.dentro_de) {
			const g = visibles.find((x) => x.codigo === f.dentro_de)
			if (g) g.items.push(item)
			else {
				const nombre = estado.secciones.find((s) => s.codigo === f.dentro_de)?.nombre ?? 'Configuración'
				const existente = visibles.find((x) => x.id === `fijo-${f.dentro_de}`)
				if (existente) existente.items.push(item)
				else visibles.push({ id: `fijo-${f.dentro_de}`, nombre, icono: 'ManageAccounts', fija: true, items: [item] })
			}
		} else {
			const existente = visibles.find((x) => x.id === `fijo-${f.grupo}`)
			if (existente) existente.items.push(item)
			else visibles.push({ id: `fijo-${f.grupo}`, nombre: f.grupo, icono: f.grupo_icono, fija: true, items: [item] })
		}
	}
	return visibles
}

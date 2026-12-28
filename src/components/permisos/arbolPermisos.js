// S02-H2.6: estructura y reglas de la cuadrícula de permisos (grupos › pantallas × acciones).
// Reglas iguales a las del backend: una acción necesita "ver" su pantalla y una pantalla necesita "ver" su grupo.
//   Al marcar algo se marcan en cadena lo que necesita; al desmarcar un "ver" se desmarca lo que depende de él.

// Desde el catálogo plano de /admin/usuarios/catalogos (permisos con recurso, recurso_tipo, grupo y codigo_padre)
// arma [{ codigo, nombre, acciones: [{accion, codigo}], pantallas: [{ codigo, nombre, acciones }] }] en el mismo orden.
export const arbolDesdePermisos = (permisos) => {
	const grupos = []
	const porGrupo = new Map()
	const porPantalla = new Map()
	const grupoDe = (codigoGrupo, nombre) => {
		let g = porGrupo.get(codigoGrupo)
		if (!g) {
			g = { codigo: codigoGrupo, nombre, acciones: [], pantallas: [] }
			porGrupo.set(codigoGrupo, g)
			grupos.push(g)
		}
		return g
	}
	// El "ver" de cada recurso: de él sale su padre (codigo_padre).
	const verDe = new Map(permisos.filter((x) => x.recurso && x.accion === 'read').map((x) => [x.recurso, x]))
	const padreDe = (recurso) => verDe.get(recurso)?.codigo_padre?.split('.')[0]
	const modulos = []
	for (const p of permisos) {
		if (!p.recurso) continue
		if (p.recurso_tipo === 'grupo') {
			grupoDe(p.recurso, p.recurso_nombre).acciones.push({ accion: p.accion, codigo: p.codigo, nombre: p.nombre })
			continue
		}
		let pantalla = porPantalla.get(p.recurso)
		if (!pantalla) {
			pantalla = { codigo: p.recurso, nombre: p.recurso_nombre, acciones: [] }
			porPantalla.set(p.recurso, pantalla)
			// Un módulo (permisos dentro de una pantalla) va debajo de esa pantalla, como en Roles y permisos.
			const verPadre = p.recurso_tipo === 'modulo' ? verDe.get(p.recurso_padre) : null
			if (verPadre) {
				pantalla.padre = verPadre.codigo
				modulos.push({ pantalla, padre: p.recurso_padre, grupo: padreDe(p.recurso_padre), nombreGrupo: verPadre.grupo })
			} else {
				grupoDe(padreDe(p.recurso) ?? `sin_grupo_${p.grupo}`, p.grupo).pantallas.push(pantalla)
			}
		}
		pantalla.acciones.push({ accion: p.accion, codigo: p.codigo, nombre: p.nombre })
	}
	for (const m of modulos) {
		const g = grupoDe(m.grupo ?? `sin_grupo_${m.nombreGrupo}`, m.nombreGrupo)
		const despuesDe = g.pantallas.findIndex((p) => p.codigo === m.padre)
		let i = despuesDe < 0 ? g.pantallas.length : despuesDe + 1
		while (i < g.pantallas.length && g.pantallas[i].padre) i += 1
		g.pantallas.splice(i, 0, m.pantalla)
	}
	return grupos
}

// Mapa codigo → lo que necesita (padre) y codigo → lo que depende de él (hijos).
export const dependenciasDe = (grupos) => {
	const padre = new Map()
	const hijos = new Map()
	const enlazar = (h, p) => {
		if (!h || !p || h === p) return
		padre.set(h, p)
		hijos.set(p, [...(hijos.get(p) ?? []), h])
	}
	for (const g of grupos) {
		const verGrupo = g.acciones.find((a) => a.accion === 'read')?.codigo
		for (const a of g.acciones) if (a.accion !== 'read') enlazar(a.codigo, verGrupo)
		for (const p of g.pantallas) {
			const ver = p.acciones.find((a) => a.accion === 'read')?.codigo
			// Un módulo necesita el "ver" de su pantalla; una pantalla, el de su grupo.
			enlazar(ver, p.padre ?? verGrupo)
			for (const a of p.acciones) if (a.accion !== 'read') enlazar(a.codigo, ver)
		}
	}
	return { padre, hijos }
}

// Devuelve el conjunto nuevo después de marcar (true) o desmarcar (false) un código, con sus dependencias.
export const aplicarCambio = (conjunto, codigo, valor, { padre, hijos }) => {
	const nuevo = new Set(conjunto)
	if (valor) {
		for (let c = codigo, vueltas = 0; c && vueltas < 5; c = padre.get(c), vueltas += 1) nuevo.add(c)
	} else {
		const pila = [codigo]
		while (pila.length) {
			const c = pila.pop()
			nuevo.delete(c)
			pila.push(...(hijos.get(c) ?? []))
		}
	}
	return nuevo
}

// Columnas que se usan (en el orden del catálogo de acciones)
export const columnasUsadas = (grupos, acciones) => {
	const usadas = new Set(grupos.flatMap((g) => [...g.acciones, ...g.pantallas.flatMap((p) => p.acciones)]).map((a) => a.accion))
	return acciones.filter((a) => usadas.has(a.codigo))
}

// Catálogo de acciones por omisión (por si la pantalla no lo trae): código en inglés, nombre en español.
export const ACCIONES = [
	{ codigo: 'read', nombre: 'Ver', es_especial: false },
	{ codigo: 'export', nombre: 'Exportar', es_especial: false },
	{ codigo: 'create', nombre: 'Crear', es_especial: false },
	{ codigo: 'update', nombre: 'Editar', es_especial: false },
	{ codigo: 'deactivate', nombre: 'Desactivar', es_especial: false },
	{ codigo: 'delete', nombre: 'Borrar definitivamente', es_especial: true },
	{ codigo: 'approve', nombre: 'Aprobar', es_especial: true },
]

// 2026-12-11: un permiso con nombre propio "<Pantalla> · <Acción>" (p. ej. "Posiciones de predios · Corregir") se
// muestra con ese nombre; su acción propia ("Corregir") aclara la columna genérica ("Editar").
export const nombrePropio = (a) => (typeof a?.nombre === 'string' && a.nombre.includes(' · ') ? a.nombre : null) // claridad: nombres
export const accionPropia = (a, nombreColumna) => {
	const propio = nombrePropio(a)
	const corto = propio?.split(' · ').pop() // claridad: nombres
	return corto && corto.toLowerCase() !== String(nombreColumna).toLowerCase() ? corto : null
}

// Nombre legible de un código ("pagos_validos.export" → "Pagos Validos: Exportar")
export const nombrePermiso = (codigo, grupos, acciones = ACCIONES) => {
	const [recurso, accion] = codigo.split('.')
	let nombre = recurso
	for (const g of grupos) {
		const propio = nombrePropio([g, ...g.pantallas].flatMap((x) => x.acciones ?? []).find((x) => x.codigo === codigo))
		if (propio) return propio.replace(' · ', ': ') // claridad: nombres
		if (g.codigo === recurso) nombre = g.nombre
		const p = g.pantallas.find((x) => x.codigo === recurso)
		if (p) nombre = `${p.nombre} (${g.nombre})`
	}
	return `${nombre}: ${acciones.find((a) => a.codigo === accion)?.nombre ?? accion}`
}

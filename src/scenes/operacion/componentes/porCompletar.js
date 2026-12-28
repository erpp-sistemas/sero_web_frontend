// S22-c: lógica de "Gestiones por completar" (sin React, con pruebas en tests/porCompletar.test.mjs).
export const FALTAS = [
	{ clave: 'fachada', texto: 'Fachada' },
	{ clave: 'evidencia', texto: 'Evidencia' },
	{ clave: 'ubicacion', texto: 'Ubicación' },
]
const NOMBRE = { fachada: 'la foto de fachada', evidencia: 'la foto de evidencia', ubicacion: 'la ubicación' }

export const textoFalta = (falta = []) => {
	if (!falta.length) return 'Nada'
	const partes = falta.map((f) => NOMBRE[f] ?? f)
	const lista = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`
	return `Falta ${lista}`
}

export const claveVisita = (idUsuario, v) => `${idUsuario}|${String(v.hora).slice(0, 19)}|${v.cuenta}`

// Junta lo que sigue pendiente (respuesta del servidor) con lo que se completó aquí: una visita completada ya no viene y se
// muestra como "Lista"; una a medias sigue pendiente con lo que le falte.
export const conHechas = (gestores, hechas = {}) => {
	const grupos = new Map(gestores.map((g) => [g.id_usuario, {
		id_usuario: g.id_usuario, nombre: g.nombre,
		visitas: g.visitas.map((v) => ({ ...v, clave: claveVisita(g.id_usuario, v), cuando: v.hora, hora: String(v.hora).slice(11, 16) })),
	}]))
	for (const [clave, h] of Object.entries(hechas)) {
		if (!grupos.has(h.idUsuario)) grupos.set(h.idUsuario, { id_usuario: h.idUsuario, nombre: h.nombre, visitas: [] })
		const g = grupos.get(h.idUsuario)
		if (!g.visitas.some((v) => v.clave === clave)) g.visitas.push({ ...h.fila, lista: true, llegando: false })
	}
	return [...grupos.values()]
		.map((g) => ({ ...g, visitas: g.visitas.sort((a, b) => String(a.cuando).localeCompare(String(b.cuando))) }))
		.filter((g) => g.visitas.length)
		.sort((a, b) => b.visitas.length - a.visitas.length || a.nombre.localeCompare(b.nombre, 'es'))
}

export const filtrarPorFalta = (visitas, falta) => (falta ? visitas.filter((v) => v.falta.includes(falta)) : visitas)

// Los contadores solo cuentan lo que sigue pendiente (no lo que aún puede llegar ni lo ya listo).
export const contar = (grupos) => {
	const n = { todas: 0, fachada: 0, evidencia: 0, ubicacion: 0 }
	for (const g of grupos) {
		for (const v of g.visitas) {
			if (v.lista || v.llegando) continue
			n.todas += 1
			for (const f of v.falta) n[f] += 1
		}
	}
	return n
}

export const visitaDeDetalle = (visitas = [], fila) =>
	visitas.find((v) => v.cuenta === fila.cuenta && String(v.hora).slice(0, 19) === String(fila.cuando).slice(0, 19)) ?? null

// El cambio recién hecho en esa visita: el más reciente vigente de ese tipo que se pueda deshacer.
export const cambioHecho = (visita, tipo) => visita?.cambios?.find((c) => c.vigente && c.puede_deshacer && !c.sin_efecto && c.tipo === tipo) ?? null

// Una visita de más de 90 días (solo un Superadmin): el comentario es obligatorio, igual que en el detalle del gestor.
export const pideComentarioFoto = (detalle) => Boolean(detalle?.puede_fotos?.reglas)
	&& Math.round((Date.parse(`${String(detalle.generado_en).slice(0, 10)}T00:00:00Z`) - Date.parse(`${detalle.fecha}T00:00:00Z`)) / 86400000) > detalle.puede_fotos.reglas.dias_maximo

// Los avisos de Hoy en campo que se arreglan en Gestiones por completar. fecha: el día que muestra Hoy.
export const destinoDeAlerta = (alerta, fecha) => {
	const ir = (texto, params) => ({ texto, ruta: `/operacion/completar?${new URLSearchParams(params)}` })
	if (alerta.tipo === 'sin_sincronizar_anterior') return ir('Ver esas visitas ›', { dia: alerta.fecha, llegando: '1' })
	if (alerta.tipo === 'sin_evidencia') return ir('Completar ›', { dia: fecha, falta: 'evidencia' })
	const gestor = /^incompletas_(\d+)$/.exec(alerta.tipo)?.[1]
	if (gestor) return ir('Completar ›', { dia: fecha, gestor })
	if (['incompletas_mas', 'incompletas_altas'].includes(alerta.tipo)) return ir('Completar ›', { dia: fecha })
	return null
}

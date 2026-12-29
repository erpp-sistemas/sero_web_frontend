// S21: reglas de la ayuda que no dibujan nada (las revisa tests/ayuda.test.mjs).

const enRuta = (ruta, pathname) => pathname === ruta || pathname.startsWith(`${ruta}/`)
// exacta: su ayuda es solo de esa pantalla (y de las de `tambien`): así /operacion no se queda con las demás de Operación.
export const suya = (m, pathname) => (m.exacta ? pathname === m.ruta || (m.tambien ?? []).some((r) => enRuta(r, pathname)) : enRuta(m.ruta, pathname))
export const moduloDe = (modulos, pathname, tiene) => modulos.find((m) => suya(m, pathname) && tiene(m.permiso)) ?? null

// permiso: uno, o varios (basta con uno). Sin permiso, es para todos los que ven el módulo.
export const alcanza = (permiso, tiene) => !permiso || [].concat(permiso).some(tiene)
// ademas: otras condiciones que también se piden, todas; cada una es un permiso o varios (basta con uno). Así no se explica lo que no se puede hacer.
export const leToca = (x, tiene) => alcanza(x.permiso, tiene) && (x.ademas ?? []).every((p) => alcanza(p, tiene))

// Los puntos de "Para qué sirve" que le tocan: un texto, o { texto, permiso }.
export const puntosDe = (paraQue, tiene) => paraQue.filter((x) => leToca(x, tiene)).map((x) => x.texto ?? x)

// Pasos que esta persona puede ver AHORA: con su permiso y con el control en pantalla. Con menos de dos no hay recorrido.
export const MINIMO = 2
export const pasosDe = (recorrido, tiene, enPantalla) => {
	const pasos = recorrido.filter((p) => alcanza(p.permiso, tiene) && enPantalla(p.marca))
		.map((p) => ({ marca: p.marca, titulo: p.titulo, texto: p.conPermiso && leToca(p.conPermiso, tiene) ? p.conPermiso.texto : p.texto }))
	return pasos.length >= MINIMO ? pasos : []
}

// `en`: la pestaña de la tarea; `tambienEn`: otras donde también aplica.
// Tareas que puede hacer. La que pidió (desde Ctrl+K) o, si no, la de la pestaña donde está va primero y abierta: { tareas, abierta }.
export const tareasDe = (tareas, tiene, busqueda, pedida) => {
	const suyas = tareas.filter((t) => leToca(t, tiene))
	const params = new URLSearchParams(busqueda)
	const aqui = suyas.find((t) => t.clave === pedida) ?? suyas.find((t) => [t.en, ...(t.tambienEn ?? [])].some((en) => en && Object.entries(en).every(([k, v]) => params.get(k) === v)))
	return { tareas: aqui ? [aqui, ...suyas.filter((t) => t !== aqui)] : suyas, abierta: aqui?.clave ?? null }
}

// ¿Falta que vea este recorrido? Nunca, si no se supo qué ha visto (el servicio falló).
export const falta = (estado, { modulo, version }) => Boolean(estado) && estado.recorridos !== false && (estado.visto[`recorrido:${modulo}`]?.version ?? 0) < version

// --- Dónde se dibuja. Medidas en px de la ventana: { top, left, width, height }.
const AIRE = 6 // entre el control y su marco
const ORILLA = 12
// El marco del control, recortado a lo que se ve (`zona`) y a un alto máximo: de una tabla larga se señala el principio.
export const marcoDe = (r, zona, altoMaximo) => {
	const top = Math.max(r.top - AIRE, zona.top + 2)
	const left = Math.max(r.left - AIRE, zona.left + 2)
	const right = Math.min(r.left + r.width + AIRE, zona.left + zona.width - 2)
	const bottom = Math.min(r.top + r.height + AIRE, zona.top + zona.height - 2, top + altoMaximo)
	return right - left < 8 || bottom - top < 8 ? null : { top, left, width: right - left, height: bottom - top }
}
// La tarjeta: debajo del marco; si no cabe, arriba; luego a los lados; y si nada cabe, abajo a la derecha, encima del marco.
export const lugarDe = (marco, tarjeta, ventana) => {
	const entre = (v, max) => Math.max(ORILLA, Math.min(v, max - ORILLA))
	const izquierda = (x) => entre(x, ventana.width - tarjeta.width)
	const arriba = (y) => entre(y, ventana.height - tarjeta.height)
	if (!marco) return { top: arriba((ventana.height - tarjeta.height) / 2), left: izquierda((ventana.width - tarjeta.width) / 2) }
	const abajo = marco.top + marco.height + ORILLA
	if (abajo + tarjeta.height + ORILLA <= ventana.height) return { top: abajo, left: izquierda(marco.left) }
	if (marco.top - tarjeta.height - ORILLA * 2 >= 0) return { top: marco.top - tarjeta.height - ORILLA, left: izquierda(marco.left) }
	const derecha = marco.left + marco.width + ORILLA
	if (derecha + tarjeta.width + ORILLA <= ventana.width) return { top: arriba(marco.top), left: derecha }
	if (marco.left - tarjeta.width - ORILLA * 2 >= 0) return { top: arriba(marco.top), left: marco.left - tarjeta.width - ORILLA }
	return { top: arriba(ventana.height), left: izquierda(ventana.width) }
}

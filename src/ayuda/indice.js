// S21: módulos que ya tienen ayuda. Va en el JavaScript principal, así que solo dice dónde y quién; el contenido se baja aparte.
// permiso: el del módulo; sin él no hay botón "?". version: subirla vuelve a ofrecer el recorrido a todos (solo si cambió mucho).
// Al agregar uno: su archivo en contenido/, sus marcas data-ayuda en la pantalla y `npm run check:ayuda`.
export const MODULOS = [
	{ modulo: 'asignacion', nombre: 'Asignación', ruta: '/asignacion', permiso: 'asignacion_beta.read', version: 1, cargar: () => import('./contenido/asignacion.js') },
]

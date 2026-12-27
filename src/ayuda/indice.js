// S21: módulos que ya tienen ayuda. Va en el JavaScript principal, así que solo dice dónde y quién; el contenido se baja aparte.
// permiso: el del módulo; sin él no hay botón "?". version: subirla vuelve a ofrecer el recorrido a todos (solo si cambió mucho).
// Al agregar uno: su archivo en contenido/, sus marcas data-ayuda en la pantalla y `npm run check:ayuda`.
// conEl: el nombre lleva artículo en las frases (“Ayuda del Inicio”, “Ir al Inicio”).
export const MODULOS = [
	{ modulo: 'asignacion', nombre: 'Asignación', ruta: '/asignacion', permiso: 'asignacion_beta.read', version: 1, cargar: () => import('./contenido/asignacion.js') },
	{ modulo: 'inicio', nombre: 'Inicio', conEl: true, ruta: '/inicio', permiso: 'inicio_beta.read', version: 1, cargar: () => import('./contenido/inicio.js') },
	{ modulo: 'gerente', nombre: 'Tablero de Gerente', conEl: true, ruta: '/tablero/gerente', permiso: 'tablero_gerente.read', version: 1, cargar: () => import('./contenido/gerente.js') },
	{ modulo: 'direccion', nombre: 'Tablero de Dirección', conEl: true, ruta: '/tablero/direccion', permiso: 'tablero_direccion.read', version: 1, cargar: () => import('./contenido/direccion.js') },
]

// Cómo se nombra un módulo dentro de una frase.
export const frasesDe = ({ nombre, conEl }) => ({ de: conEl ? `del ${nombre}` : `de ${nombre}`, el: conEl ? `el ${nombre}` : nombre, a: conEl ? `al ${nombre}` : `a ${nombre}` })

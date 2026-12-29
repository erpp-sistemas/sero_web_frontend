// S21: módulos que ya tienen ayuda. Va en el JavaScript principal, así que solo dice dónde y quién; el contenido se baja aparte.
// permiso: el del módulo; sin él no hay botón "?". version: subirla vuelve a ofrecer el recorrido a todos (solo si cambió mucho).
// Al agregar uno: su archivo en contenido/, sus marcas data-ayuda en la pantalla y `npm run check:ayuda`.
// conEl: el nombre lleva artículo en las frases (“Ayuda del Inicio”, “Ir al Inicio”).
export const MODULOS = [
	{ modulo: 'asignacion', nombre: 'Asignación', ruta: '/asignacion', permiso: 'asignacion_beta.read', version: 1, cargar: () => import('./contenido/asignacion.js') },
	{ modulo: 'inicio', nombre: 'Inicio', conEl: true, ruta: '/inicio', permiso: 'inicio_beta.read', version: 1, cargar: () => import('./contenido/inicio.js') },
	{ modulo: 'gerente', nombre: 'Tablero de Gerente', conEl: true, ruta: '/tablero/gerente', permiso: 'tablero_gerente.read', version: 1, cargar: () => import('./contenido/gerente.js') },
	{ modulo: 'direccion', nombre: 'Tablero de Dirección', conEl: true, ruta: '/tablero/direccion', permiso: 'tablero_direccion.read', version: 1, cargar: () => import('./contenido/direccion.js') },
	{ modulo: 'hoy', nombre: 'Hoy en campo', ruta: '/operacion', permiso: 'operacion.read', exacta: true, tambien: ['/operacion/gestor'], version: 1, cargar: () => import('./contenido/hoy.js') },
	{ modulo: 'desempeno', nombre: 'Desempeño', ruta: '/operacion/desempeno', permiso: 'operacion.read', version: 1, cargar: () => import('./contenido/desempeno.js') },
	{ modulo: 'completar', nombre: 'Gestiones por completar', ruta: '/operacion/completar', permiso: 'operacion_completar.read', version: 1, cargar: () => import('./contenido/completar.js') },
	{ modulo: 'fotos', nombre: 'Fotos de las visitas', ruta: '/operacion/fotos', permiso: 'operacion_fotos.read', version: 1, cargar: () => import('./contenido/fotos.js') },
	{ modulo: 'posiciones', nombre: 'Posiciones de predios', ruta: '/operacion/posiciones', permiso: 'predio_posicion.read', version: 1, cargar: () => import('./contenido/posiciones.js') },
	{ modulo: 'descargas', nombre: 'Descargar gestiones', ruta: '/operacion/descargas', permiso: 'operacion.export', version: 1, cargar: () => import('./contenido/descargas.js') },
	{ modulo: 'pagos', nombre: 'Pagos válidos', ruta: '/pagos-validos-beta', permiso: 'pagos_validos_beta.read', version: 1, cargar: () => import('./contenido/pagos.js') },
	{ modulo: 'fichas', nombre: 'Fichas', ruta: '/fichas-beta', permiso: 'fichas_beta.read', version: 1, cargar: () => import('./contenido/fichas.js') },
	{ modulo: 'cuenta', nombre: 'Información de la cuenta', ruta: '/cuenta', permiso: 'cuenta_beta.read', version: 1, cargar: () => import('./contenido/cuenta.js') },
	{ modulo: 'asistencia', nombre: 'Asistencia', ruta: '/asistencia-beta', permiso: 'asistencia_beta.read', version: 1, cargar: () => import('./contenido/asistencia.js') },
	{ modulo: 'mi-asistencia', nombre: 'Mi asistencia', ruta: '/mi-asistencia', permiso: 'mi_asistencia.read', version: 1, cargar: () => import('./contenido/mi-asistencia.js') },
	{ modulo: 'usuarios', nombre: 'Usuarios', ruta: '/usuarios', permiso: 'usuarios.read', version: 1, cargar: () => import('./contenido/usuarios.js') },
	{ modulo: 'roles', nombre: 'Roles y permisos', ruta: '/roles-y-permisos', permiso: 'roles.read', version: 1, cargar: () => import('./contenido/roles.js') },
	{ modulo: 'plazas', nombre: 'Plazas y servicios', ruta: '/plazas-servicios', permiso: 'plazas.read', version: 1, cargar: () => import('./contenido/plazas.js') },
	{ modulo: 'menu', nombre: 'Menú', ruta: '/configuracion/menu', permiso: 'menus.read', conEl: true, version: 1, cargar: () => import('./contenido/menu.js') },
	{ modulo: 'avisos', nombre: 'Avisos enviados', ruta: '/configuracion/avisos', permiso: 'avisos_envios.read', version: 1, cargar: () => import('./contenido/avisos.js') },
	{ modulo: 'mi-cuenta', nombre: 'Mi cuenta', ruta: '/mi-cuenta', permiso: 'mi_cuenta.read', version: 1, cargar: () => import('./contenido/mi-cuenta.js') },
]

// Cómo se nombra un módulo dentro de una frase.
export const frasesDe = ({ nombre, conEl }) => ({ de: conEl ? `del ${nombre}` : `de ${nombre}`, el: conEl ? `el ${nombre}` : nombre, a: conEl ? `al ${nombre}` : `a ${nombre}` })

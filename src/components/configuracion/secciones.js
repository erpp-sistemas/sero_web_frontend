// S07-e: secciones de la página Configuración (plan docs/sprints/S07-configuracion-plan.md, sección 7; D2, D6, D8).
// Una pantalla aparece si la persona la ve en su menú (mismas reglas que el menú lateral, con las opciones fijas del
// código): así el editor del menú (nombre, ocultar) también manda aquí. Las pantallas del otro desarrollador
// (formularios, dispositivos y seguimiento) solo se ubican; no se cambian.
import { rutaAbsoluta } from '../../hooks/useMenusUsuario'

export const SECCIONES = [
	{
		clave: 'personas',
		nombre: 'Personas y accesos',
		descripcion: 'Quién entra a la web y a la app, con qué rol y qué puede hacer.',
		pantallas: [
			{ ruta: '/usuarios', descripcion: 'Altas, bajas, accesos, plazas y permisos de cada persona.' },
			{ ruta: '/roles-y-permisos', descripcion: 'Qué puede ver y hacer cada rol.' },
		],
	},
	{
		clave: 'plazas',
		nombre: 'Plazas y procesos',
		descripcion: 'Dónde y en qué se trabaja.',
		pantallas: [{ ruta: '/plazas-servicios', descripcion: 'Plazas, servicios, procesos y tareas.' }],
	},
	{
		clave: 'menu',
		nombre: 'Menú',
		descripcion: 'Cómo se ve el menú lateral.',
		pantallas: [{ ruta: '/configuracion/menu', descripcion: 'Secciones y opciones: nombre, ícono, orden y vista previa por rol.' }],
	},
	{
		clave: 'formularios',
		nombre: 'Formularios de la app',
		descripcion: 'Lo que ven y capturan los gestores en el teléfono.',
		pantallas: [
			{ ruta: '/formularios-moviles', descripcion: 'Formularios que recibe la app.' },
			{ ruta: '/catalogos-formularios', descripcion: 'Listas de opciones de los formularios.' },
		],
	},
	{
		clave: 'dispositivos',
		nombre: 'Dispositivos y seguimiento',
		descripcion: 'Teléfonos autorizados y dónde andan los gestores.',
		pantallas: [
			{ ruta: '/dispositivos', descripcion: 'Qué teléfonos pueden usar la app.' },
			{ ruta: '/seguimiento', descripcion: 'Seguimiento de gestores en campo.' },
		],
	},
	{
		clave: 'sistema',
		nombre: 'Sistema',
		descripcion: 'Quién cambió qué.',
		pantallas: [
			{ ruta: '/administracion/auditoria-evidencia', descripcion: 'Cambios a fotos, ubicaciones de visitas y posiciones de predios.' },
			{ ruta: '/configuracion/menu?pestana=historial', requiere: '/configuracion/menu', nombre: 'Cambios del menú', icono: 'HistoryOutlined', descripcion: 'Bitácora del menú, con Deshacer.' },
			{ ruta: '/configuracion/avisos', descripcion: 'A quién se le mandó cada aviso de SERO y si llegó.' },
		],
	},
]

// Para que Ctrl+K también encuentre la portada de Configuración.
export const ENTRADA_BUSCADOR = { id: 'configuracion', nombre: 'Configuración', ruta: '/configuracion', grupo: 'Configuración', icono: 'Settings' }

// S20-c: no está en el menú lateral; la pone el armazón a quien tiene avisos_envios.read.
export const AVISOS = { id: 'configuracion-avisos', nombre: 'Avisos', ruta: '/configuracion/avisos', grupo: 'Configuración', icono: 'NotificationsOutlined' }

const rutaBase = (ruta) => ruta.split('?')[0]

// pantallas: lo que la persona ve en su menú [{ ruta, nombre, icono }]. Devuelve solo las secciones con algo visible.
export const seccionesVisibles = (pantallas) => {
	const porRuta = new Map(pantallas.map((p) => [rutaAbsoluta(p.ruta), p]))
	return SECCIONES.map((s) => ({
		...s,
		pantallas: s.pantallas.flatMap((p) => {
			const enMenu = porRuta.get(rutaBase(p.requiere ?? p.ruta))
			return enMenu ? [{ ...p, nombre: p.nombre ?? enMenu.nombre, icono: p.icono ?? enMenu.icono }] : []
		}),
	})).filter((s) => s.pantallas.length > 0)
}

// Cuántas pantallas distintas hay (la bitácora del menú comparte pantalla con el editor).
export const totalPantallas = (secciones) => new Set(secciones.flatMap((s) => s.pantallas.map((p) => rutaBase(p.ruta)))).size

// La sección y pantalla que se está viendo, o null. Una ruta con "?pestana=…" solo gana si esa parte está en la dirección.
export const pantallaActual = (secciones, pathname, busqueda) => {
	const parametros = new URLSearchParams(busqueda)
	let elegida = null
	for (const seccion of secciones) {
		for (const pantalla of seccion.pantallas) {
			const [base, consulta] = pantalla.ruta.split('?')
			if (pathname !== base && !pathname.startsWith(`${base}/`)) continue
			const pedida = new URLSearchParams(consulta ?? '')
			const coincide = [...pedida].every(([k, v]) => parametros.get(k) === v)
			if (!coincide) continue
			// Gana la más específica (la que pide parámetros).
			if (!elegida || [...pedida].length > elegida.parametros) elegida = { seccion, pantalla, parametros: [...pedida].length }
		}
	}
	return elegida
}

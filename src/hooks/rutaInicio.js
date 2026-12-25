// S19: a dónde se entra. Con el permiso inicio_beta.read, al Inicio nuevo; sin él, a /home, como siempre. Si los permisos no se pueden
// leer (o tardan), también a /home: nadie se queda sin entrada.
import { leerMisPermisos } from './useMisPermisos'

const ESPERA_MS = 4000
export const INICIO = '/inicio'
export const INICIO_ANTERIOR = '/home'

export const rutaDeInicio = async () => {
	try {
		const datos = await Promise.race([leerMisPermisos(), new Promise((_, no) => { setTimeout(() => no(new Error('tarda')), ESPERA_MS) })])
		return datos?.permisos?.includes('inicio_beta.read') ? INICIO : INICIO_ANTERIOR
	} catch {
		return INICIO_ANTERIOR
	}
}

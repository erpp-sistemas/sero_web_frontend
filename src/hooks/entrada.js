// S20: qué se prepara al iniciar sesión: a dónde se entra y con qué plaza.
//   ruta     → a donde estaba si la sesión terminó sola (hooks/sesion.js); si no, a su inicio (S19)
//   contexto → la plaza con la que estaba; si no, la que eligió en Mi cuenta; si no, null (la primera asignada, como siempre)
import { misPreferenciasRequest } from '../api/miCuenta'
import { rutaDeInicio } from './rutaInicio'
import { destinoPara } from './sesion'
import { leerMisPermisos } from './useMisPermisos'

const ESPERA_MS = 3000
const plazaPreferida = async () => {
	const permisos = (await leerMisPermisos())?.permisos ?? []
	if (!permisos.includes('mi_cuenta.read')) return null
	return (await misPreferenciasRequest()).data.plaza
}
const sinRetener = (promesa) => Promise.race([promesa.catch(() => null), new Promise((si) => { setTimeout(() => si(null), ESPERA_MS) })])

export const prepararEntrada = async (idUsuario) => {
	const destino = destinoPara(idUsuario)
	const [ruta, preferida] = await Promise.all([destino?.ruta ?? rutaDeInicio(), destino?.contexto ? null : sinRetener(plazaPreferida())])
	return { ruta, contexto: destino?.contexto ?? preferida }
}

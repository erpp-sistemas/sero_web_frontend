import { coordenadasRequest } from '../api/geocoding'

// La consulta a HERE la hace el backend: la llave nunca llega al navegador (docs/decisiones/seguridad-cuarta-historia.md).
const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Devuelve { latitude, longitude, observation }. Si se llega al tope de consultas por minuto, avisa con alEsperar(true),
// espera y vuelve a intentar sola; si mientras tanto cancelado() es true, devuelve null.
export const getCoordinates = async (address, { cancelado = () => false, alEsperar = () => {} } = {}) => {
    for (;;) {
        try {
            const { data } = await coordenadasRequest(address)
            return data
        } catch (error) {
            const espera = error.response?.status === 429 ? Number(error.response.data?.espera) : 0
            if (!espera) {
                console.error('Error al obtener coordenadas:', error.response?.status ?? error.code)
                return {
                    latitude: 'Error',
                    longitude: 'Error',
                    observation: error.response?.data?.message || 'Error al obtener coordenadas',
                }
            }
            alEsperar(true)
            const hasta = Date.now() + espera * 1000
            while (Date.now() < hasta && !cancelado()) await pausa(250)
            alEsperar(false)
            if (cancelado()) return null
        }
    }
}

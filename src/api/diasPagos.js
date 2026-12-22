// S08-a1: con cuántos días después de la visita calcula la persona los pagos válidos, por plaza y servicio. El servidor da las opciones,
// los límites y lo último que eligió ({ dias, recordado, opciones, minimo, maximo }).
import axios from './axios'

export const diasPagosRequest = (idPlaza, idServicio) => axios.get('/pagos-dias', { params: { place_id: idPlaza, service_id: idServicio } })
export const recordarDiasPagosRequest = (idPlaza, idServicio, dias) => axios.put('/pagos-dias', { place_id: idPlaza, service_id: idServicio, dias })

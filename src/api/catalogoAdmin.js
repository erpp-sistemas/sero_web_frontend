// S02-H2.5: catálogo de plazas, servicios, procesos y tareas (/admin/catalogo). Todas las llamadas llevan la sesión.
import axios from './axios'

export const obtenerCatalogoRequest = () => axios.get('/admin/catalogo')

// tipo: 'plazas' | 'servicios' | 'procesos' | 'tareas'
export const crearEnCatalogoRequest = (tipo, datos) => axios.post(`/admin/catalogo/${tipo}`, datos)

export const editarEnCatalogoRequest = (tipo, id, datos) => axios.put(`/admin/catalogo/${tipo}/${id}`, datos)

export const cambiarEstadoEnCatalogoRequest = (tipo, id, activo) => axios.patch(`/admin/catalogo/${tipo}/${id}/estado`, { activo })

export const impactoRequest = (tipo, id) => axios.get(`/admin/catalogo/${tipo}/${id}/impacto`)

// Porcentaje de comisión de una plaza, por servicio y con mes de inicio (solo Superadmin). cambio = { id_servicio, desde, porcentaje } o
// { id_servicio, id_vigencia } para ver qué pasa al anular.
export const comisionPlazaRequest = (idPlaza) => axios.get(`/admin/catalogo/plazas/${idPlaza}/comision`)
export const simularComisionRequest = (idPlaza, cambio) => axios.post(`/admin/catalogo/plazas/${idPlaza}/comision/simular`, cambio)
export const guardarComisionRequest = (idPlaza, datos) => axios.post(`/admin/catalogo/plazas/${idPlaza}/comision`, datos)
export const anularComisionRequest = (idPlaza, idVigencia, datos) => axios.post(`/admin/catalogo/plazas/${idPlaza}/comision/${idVigencia}/anular`, datos)

// S22-a: desde qué día es obligatorio checar (solo Superadmin). cambio = { grupo: 'campo' | 'oficina', id_servicio (campo), desde, obligatorio, dias: '12345' }
// o { grupo, id_servicio, id_vigencia } para ver qué pasa al anular.
export const checadaPlazaRequest = (idPlaza) => axios.get(`/admin/catalogo/plazas/${idPlaza}/checada`)
export const simularChecadaRequest = (idPlaza, cambio) => axios.post(`/admin/catalogo/plazas/${idPlaza}/checada/simular`, cambio)
export const guardarChecadaRequest = (idPlaza, datos) => axios.post(`/admin/catalogo/plazas/${idPlaza}/checada`, datos)
export const anularChecadaRequest = (idPlaza, idVigencia, datos) => axios.post(`/admin/catalogo/plazas/${idPlaza}/checada/${idVigencia}/anular`, datos)

export const agregarCombinacionRequest = (idPlaza, idServicio, idProceso) =>
	axios.post(`/admin/catalogo/plazas/${idPlaza}/combinaciones`, { id_servicio: idServicio, id_proceso: idProceso })

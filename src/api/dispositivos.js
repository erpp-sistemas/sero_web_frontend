import axios from './axios'

export const dispositivosRequest = (placeId, signal) =>
  axios.get('/devices', { params: { placeId }, signal })

export const decisionDispositivoRequest = (placeId, id, data) =>
  axios.post(`/devices/${encodeURIComponent(id)}/decision`, data, { params: { placeId } })

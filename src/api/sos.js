import axios from './axios'
export const alertasSosRequest = (placeId, signal) => axios.get('/sos/alerts', { params: { placeId }, signal })
export const atenderSosRequest = (placeId, id, action, signal) => axios.post(
  `/sos/alerts/${encodeURIComponent(id)}/actions`, action, { params: { placeId }, signal })

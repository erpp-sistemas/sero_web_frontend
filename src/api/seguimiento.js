import axios from './axios'

export const seguimientoRequest = (placeId, date, signal) =>
  axios.get('/tracking/journeys', { params: { placeId, ...(date ? { date } : {}) }, signal })

export const recorridoSeguimientoRequest = (placeId, journeyId, after = 0, signal) =>
  axios.get(`/tracking/journeys/${encodeURIComponent(journeyId)}/points`,
    { params: { placeId, after }, signal })

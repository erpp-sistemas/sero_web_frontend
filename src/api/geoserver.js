import axios from './axios';


export const getDataGeoserver = (url, placeId) => {
    return axios.post(`/get-data-geoserver`, { url, place_id: placeId })
}
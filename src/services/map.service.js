import {serviceMapByIdPlaza,layerMapByIdPlaza,updateLayerData,sendDataProjectWorkspace,
    getProjectsByUser,sendDataProjectShareWorkspace} from '../api/map';

const readMapList = async (request,placeId) => {
    const {data} = await request(placeId);
    if (!Array.isArray(data)) throw new Error('Respuesta de mapa inválida');
    return data;
};
export const getServicesMapByIdPlaza = placeId => readMapList(serviceMapByIdPlaza,placeId);
export const getLayersMapByIdPlaza = placeId => readMapList(layerMapByIdPlaza,placeId);
export const updateLayerDataByPlazaService = async data => (await updateLayerData(data)).data;
export const sendDataProject = async data => {
    const payload = {...data,polygons:data.polygons?.map(value => {
        const polygon={...value}; delete polygon.marker; delete polygon.points; return polygon;
    })};
    return (await sendDataProjectWorkspace(payload)).data;
};
export const sendDataProjectShare = async data => (await sendDataProjectShareWorkspace(data)).data;
export const getProjectsByUserId = async (userId,placeId) => (await getProjectsByUser(userId,placeId)).data;

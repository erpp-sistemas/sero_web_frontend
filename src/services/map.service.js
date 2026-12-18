import {
    serviceMapByIdPlaza, layerMapByIdPlaza, updateLayerData,
    sendDataProjectWorkspace, getProjectsByUser, sendDataProjectShareWorkspace
} from '../api/map'

// Las fallas deben llegar al consumidor; nunca convertirse en undefined o en una lista vacía.
const readMapList = async (request, placeId) => {
    const { data } = await request(placeId);
    if (!Array.isArray(data)) throw new Error('Respuesta de mapa inválida');
    return data;
};

export const getServicesMapByIdPlaza = (placeId) => readMapList(serviceMapByIdPlaza, placeId);
export const getLayersMapByIdPlaza = (placeId) => readMapList(layerMapByIdPlaza, placeId);

export const updateLayerDataByPlazaService = async (data) => {
    try {
        const res = await updateLayerData(data);
        return res.data;
    } catch (error) {
        console.error(error)
    }
}

export const sendDataProject = async (data) => {
    try {
        if (data.polygons) {
            data.polygons = data.polygons.map(polygon => {
                const { marker, points, ...rest } = polygon;
                return rest;
            });
        }
        const res = await sendDataProjectWorkspace(data);
        return res.data;
    } catch (error) {
        console.error('Error al enviar los datos del proyecto:', error);
        throw error;
    }
}

export const sendDataProjectShare = async (data) => {
    try {
        const res = await sendDataProjectShareWorkspace(data);
        return res.data;
    } catch (error) {
        console.error('Error al enviar los datos del proyecto para compartir:', error);
        throw error;
    }
}

export const getProjectsByUserId = async (userId) => {
    try {
        const res = await getProjectsByUser(userId);
        return res.data;
    } catch (error) {
        console.error('Error al obtener los proyectos:', error);
        throw error;
    }
}



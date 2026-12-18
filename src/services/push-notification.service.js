import { sendNotificationApi, uploadImageApi, saveNotificationBdApi } from '../api/map';

export const uploadImageNotificationService = async (formData, placeId) =>
    (await uploadImageApi(formData,placeId)).data;
export const sendNotificationService = (data) => sendNotificationApi(data);
export const saveNotificationBdService = (data) => saveNotificationBdApi(data);

import api from "./axios";
export const publicServiceCatalog = (params, signal) =>
  api.get("/public-services/catalog", { params, signal });
export const publicServiceIncidents = (params, signal) =>
  api.get("/public-services/incidents", { params, signal });
export const publicServiceDetail = (id, params, signal) =>
  api.get(`/public-services/incidents/${encodeURIComponent(id)}`, {
    params,
    signal,
  });
export const publicServicePhoto = (id, params, signal) =>
  api.get(`/public-services/incidents/${encodeURIComponent(id)}/photo`, {
    params,
    signal,
  });
export const publicServiceAction = (id, params, body, signal) =>
  api.post(
    `/public-services/incidents/${encodeURIComponent(id)}/actions`,
    body,
    { params, signal, timeout: 30000 },
  );
export const savePublicServiceCategory = (params, body, signal) =>
  api.post("/public-services/catalog", body, {
    params,
    signal,
    timeout: 30000,
  });

import axios from "./axios";

export const listMobileCatalogs = (signal) =>
  axios.get("/admin/mobile-catalogs", { signal });
export const getMobileCatalog = (id, signal) =>
  axios.get(`/admin/mobile-catalogs/${id}`, { signal });
export const saveMobileCatalog = (id, definition, version) =>
  axios.post(id ? `/admin/mobile-catalogs/${id}` : "/admin/mobile-catalogs", {
    definition,
    version,
  });

import axios from "./axios";

export const listMobileProcesses = () => axios.get("/admin/mobile-forms");
export const getMobileForm = (id) => axios.get(`/admin/mobile-forms/${id}`);
export const saveMobileForm = (id, definition, version, publish) =>
  axios.post(`/admin/mobile-forms/${id}`, { definition, version, publish });

// Comprobación de sólo lectura: no guarda borradores ni publica versiones.
export const validateMobileForm = (id, definition, signal) =>
  axios.post(`/admin/mobile-forms/${id}/validate`, { definition }, { signal });

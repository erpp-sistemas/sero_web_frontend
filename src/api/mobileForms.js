import axios from "./axios";

export const listMobileProcesses = () => axios.get("/admin/mobile-forms");
export const getMobileForm = (id) => axios.get(`/admin/mobile-forms/${id}`);
export const saveMobileForm = (id, definition, version, publish) =>
  axios.post(`/admin/mobile-forms/${id}`, { definition, version, publish });

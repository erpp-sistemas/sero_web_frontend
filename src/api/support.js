import api from "./axios";
export const supportCatalog = (signal) =>
  api.get("/support/catalog", { signal });
export const supportTickets = (params, signal) =>
  api.get("/support/tickets", { params, signal });
export const supportDetail = (id, after, signal) =>
  api.get(`/support/tickets/${encodeURIComponent(id)}`, {
    params: { after },
    signal,
  });
export const createSupportTicket = (body, signal) =>
  api.post("/support/tickets", body, { signal, timeout: 60000 });
export const supportAction = (id, body, signal) =>
  api.post(`/support/tickets/${encodeURIComponent(id)}/actions`, body, {
    signal,
    timeout: 60000,
  });
export const supportEvidence = (id, signal) =>
  api.get(`/support/tickets/${encodeURIComponent(id)}/evidence`, {
    signal,
    timeout: 15000,
  });
export const supportMessageEvidence = (id, messageId, signal) =>
  api.get(
    `/support/tickets/${encodeURIComponent(id)}/messages/${encodeURIComponent(messageId)}/evidence`,
    { signal, timeout: 15000 },
  );
export const supportArticles = (after, signal) =>
  api.get("/support/articles", { params: { after }, signal });
export const saveSupportArticle = (body, signal) =>
  api.post("/support/articles", body, { signal, timeout: 60000 });

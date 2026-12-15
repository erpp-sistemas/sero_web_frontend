import api from "./axios";
export const notificationInbox = (signal) =>
  api.get("/notifications/inbox", { signal, timeout: 20000 });

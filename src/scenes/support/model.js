export const ticketStates = {
  open: "Abierto",
  attention: "En atención",
  resolved: "Resuelto",
};
export const ticketActions = {
  reply: "Respuesta",
  attention: "En atención",
  resolve: "Resuelto",
  reopen: "Reabierto",
};
export const folioLabel = (folio) => `SOP-${String(folio).padStart(6, "0")}`;
export const emptyTicket = () => ({
  categoryId: "",
  subject: "",
  description: "",
  evidence: null,
});
export const emptyArticle = () => ({
  id: null,
  version: 0,
  title: "",
  body: "",
  topic: "",
  audience: "all",
  action: "none",
  active: true,
});
export const supportError = (error) =>
  error?.response?.status === 409
    ? "El registro cambió. Actualiza para revisar la versión vigente antes de continuar."
    : error?.response?.data?.code === "SUPPORT_DISABLED"
      ? "Soporte aún no está habilitado en el servidor."
      : error?.response?.status === 403
        ? "No tienes permiso para esta acción."
        : error?.response?.status === 422 || error?.response?.status === 413
          ? "Revisa los campos y la imagen (JPG/PNG, hasta 2 MB)."
          : "No se pudo confirmar la solicitud. Reintentar conserva el mismo identificador.";
export const faqMatches = (article, search) => {
  const normalize = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return normalize(
    `${article.title} ${article.body} ${article.topic}`,
  ).includes(normalize(search.trim()));
};

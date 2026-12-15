export const incidentStates = {
  new: "Nueva",
  attention: "En atención",
  resolved: "Resuelta",
  rejected: "No procede",
};
export const incidentActions = {
  take: "Tomar atención",
  resolve: "Resolver",
  reject: "No procede",
  reopen: "Reabrir",
  comment: "Agregar comentario",
};
export function availableActions(incident, userId, superadmin) {
  if (!incident) return [];
  if (incident.state === "new") return ["take", "reject", "comment"];
  if (incident.state === "attention")
    return superadmin || Number(incident.assignedTo) === Number(userId)
      ? ["resolve", "reject", "comment"]
      : ["comment"];
  return ["reopen", "comment"];
}
export function incidentError(error) {
  const status = error.response?.status;
  if (status === 401) return "Tu sesión terminó. Inicia sesión de nuevo.";
  if (status === 403)
    return "No tienes permiso para esta plaza, servicio o acción.";
  if (status === 404)
    return "La incidencia no está disponible en este contexto.";
  if (status === 409)
    return "El registro cambió. Actualiza y revisa la información antes de intentar otra acción.";
  if (error.response?.data?.code === "PUBLIC_SERVICES_DISABLED")
    return "Servicios Públicos aún no está habilitado para esta plaza.";
  if (status === 400 || status === 422)
    return "Revisa los campos y las fechas antes de continuar.";
  return "No se pudo confirmar la operación. Puedes reintentar conservando la misma solicitud.";
}
export function incidentLocation(incident) {
  if (
    !Number.isFinite(incident?.latitude) ||
    !Number.isFinite(incident?.longitude) ||
    Math.abs(incident.latitude) > 90 ||
    Math.abs(incident.longitude) > 180
  )
    return null;
  return `https://www.google.com/maps/search/?api=1&query=${incident.latitude},${incident.longitude}`;
}

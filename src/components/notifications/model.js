export const notificationKey = (item) => `${item.type}:${item.id}`;
export const notificationTitle = (item) =>
  item.type === "sos"
    ? `SOS · Plaza ${item.placeId}`
    : `Nuevo ticket SOP-${String(item.folio).padStart(6, "0")}`;
export const notificationDescription = (item) =>
  item.type === "sos"
    ? ({ new: "Nueva alerta", attention: "En atención", closed: "Cerrada" }[
        item.state
      ] ?? "Alerta SOS")
    : ({ open: "Abierto", attention: "En atención", resolved: "Resuelto" }[
        item.state
      ] ?? "Ticket de soporte");
export function validInbox(data, userId) {
  return (
    Number(data?.userId) === userId &&
    typeof data.capabilities?.sos === "boolean" &&
    typeof data.capabilities?.support === "boolean" &&
    Array.isArray(data.unavailable) &&
    Array.isArray(data.truncated) &&
    [...data.unavailable, ...data.truncated].every((type) =>
      ["sos", "support"].includes(type),
    ) &&
    Array.isArray(data.items) &&
    data.items.length <= 200 &&
    data.items.every(
      (n) =>
        ["sos", "support"].includes(n.type) &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
          n.id,
        ) &&
        Number.isFinite(Date.parse(n.createdAt)) &&
        (n.type !== "sos" ||
          (Number.isInteger(n.placeId) && n.placeId > 0 && n.placeId <= 99)),
    )
  );
}
export function newAnnouncements(items, memory) {
  const seen = new Set(memory.announced ?? []);
  // El primer arranque resume SOS abiertos, sin disparar avisos por tickets antiguos.
  return items.filter(
    (n) =>
      !seen.has(notificationKey(n)) &&
      ((memory.initializedTypes ?? []).includes(n.type) || n.type === "sos") &&
      (n.type === "sos" ? n.state !== "closed" : n.state !== "resolved"),
  );
}
export function rememberSnapshot(memory, items, readyTypes) {
  return {
    ...memory,
    initializedTypes: [
      ...new Set([...(memory.initializedTypes ?? []), ...readyTypes]),
    ],
    announced: [
      ...new Set([...items.map(notificationKey), ...(memory.announced ?? [])]),
    ].slice(0, 2000),
    read: (memory.read ?? []).slice(0, 2000),
  };
}
export const sortNotifications = (items) =>
  [...items].sort(
    (a, b) =>
      (a.type === "sos" ? 0 : 1) - (b.type === "sos" ? 0 : 1) ||
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      a.id.localeCompare(b.id),
  );

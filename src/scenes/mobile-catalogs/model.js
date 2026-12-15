export const columnTypes = {
  text: "Texto",
  number: "Número",
  date: "Fecha",
  email: "Correo",
  tel: "Teléfono",
  url: "Enlace",
  boolean: "Sí / No",
};
export const newCatalog = () => ({
  name: "",
  placeId: null,
  active: true,
  labelKey: "nombre",
  columns: [{ key: "nombre", label: "Nombre", type: "text", required: true }],
  items: [],
});
export function changeColumn(definition, index, next) {
  const previous = definition.columns[index];
  const rename = previous.key !== next.key;
  if (
    rename &&
    definition.columns.some((c, i) => i !== index && c.key === next.key)
  )
    return definition;
  return {
    ...definition,
    columns: definition.columns.map((c, i) => (i === index ? next : c)),
    labelKey:
      definition.labelKey === previous.key ? next.key : definition.labelKey,
    items: rename
      ? definition.items.map((item) => {
          const values = {
            ...item.values,
            [next.key]: item.values[previous.key] ?? "",
          };
          delete values[previous.key];
          return { ...item, values };
        })
      : definition.items,
  };
}
export function removeColumn(definition, index) {
  const key = definition.columns[index].key;
  return {
    ...definition,
    columns: definition.columns.filter((_, i) => i !== index),
    labelKey: definition.labelKey === key ? "" : definition.labelKey,
    items: definition.items.map((item) => ({
      ...item,
      values: Object.fromEntries(
        Object.entries(item.values).filter(([k]) => k !== key),
      ),
    })),
  };
}

export function addColumn(definition, label, type = "text", required = false) {
  let key = label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 65);
  if (!/^[a-z]/.test(key)) key = `dato_${key}`;
  const base = key;
  let suffix = 2;
  while (definition.columns.some((c) => c.key === key))
    key = `${base}_${suffix++}`;
  return {
    ...definition,
    columns: [
      ...definition.columns,
      { key, label: label.trim(), type, required },
    ],
  };
}

export function itemErrors(columns, labelKey, values) {
  const errors = {};
  for (const column of columns) {
    const value = values[column.key] ?? "";
    if ((column.required || column.key === labelKey) && !value.trim()) {
      errors[column.key] = "Este dato es obligatorio.";
      continue;
    }
    if (!value) continue;
    if (value.length > 1000)
      errors[column.key] = "Usa un máximo de 1000 caracteres.";
    if (
      column.type === "number" &&
      (!value.trim() || !Number.isFinite(Number(value)))
    )
      errors[column.key] = "Escribe un número válido.";
    if (column.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      errors[column.key] = "Escribe un correo válido.";
    if (column.type === "tel" && !/^[+0-9 () .-]{3,40}$/.test(value))
      errors[column.key] = "Revisa el teléfono.";
    if (column.type === "boolean" && !["true", "false"].includes(value))
      errors[column.key] = "Selecciona Sí o No.";
    if (column.type === "date") {
      const date = new Date(`${value}T00:00:00Z`);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      )
        errors[column.key] = "Selecciona una fecha válida.";
    }
    if (column.type === "url") {
      try {
        const url = new URL(value);
        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.username ||
          url.password
        )
          throw Error();
      } catch {
        errors[column.key] = "Usa un enlace http:// o https:// válido.";
      }
    }
  }
  return errors;
}

export const placeLabel = (places, id) =>
  id == null
    ? "Todas las plazas"
    : places.find((p) => Number(p.id) === Number(id))?.name ||
      "Plaza no disponible";

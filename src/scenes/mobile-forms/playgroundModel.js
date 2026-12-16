const values = (answer) =>
  Array.isArray(answer)
    ? answer.filter((v) => typeof v === "string")
    : typeof answer === "string"
      ? [answer]
      : [];

// Mismas reglas de visibilidad que FormRules: padres alternativos, respuestas múltiples conjuntas.
export function previewVisibleFields(form, answers) {
  const fields = form?.fields ?? [];
  const byId = new Map(fields.map((f) => [f.id, f]));
  const shown = new Map();
  const visiting = new Set();
  function visible(field) {
    if (shown.has(field.id)) return shown.get(field.id);
    if (visiting.has(field.id)) return false;
    visiting.add(field.id);
    const result = (Array.isArray(field.parentIds) ? field.parentIds : []).some(
      (id) => {
        if (id === 0) return true;
        const parent = byId.get(id);
        if (!parent || !visible(parent)) return false;
        const selected = values(answers[parent.name]);
        return (
          selected.length > 0 &&
          selected.every(
            (v) =>
              v.length > 0 &&
              (Array.isArray(parent.conditions?.[v])
                ? parent.conditions[v]
                : []
              ).includes(field.name),
          )
        );
      },
    );
    visiting.delete(field.id);
    shown.set(field.id, result);
    return result;
  }
  return fields.filter(visible).sort((a, b) => a.order - b.order);
}

export function previewAnswerProblem(field, answer) {
  const selected = values(answer);
  if (!selected.length || selected.every((v) => !v.trim()))
    return field.required
      ? "Este dato es obligatorio en este recorrido."
      : null;
  if (field.control === "catalog") {
    const min = Math.max(field.required ? 1 : 0, field.minSelections ?? 0);
    const max = field.multiple ? (field.maxSelections ?? 200) : 1;
    if (
      !Array.isArray(answer) ||
      selected.length < min ||
      selected.length > max ||
      new Set(selected).size !== selected.length ||
      selected.some(
        (v) => !/^[1-9][0-9]{0,9}$/.test(v) || Number(v) > 2147483647,
      )
    )
      return `Selecciona entre ${min} y ${max} elementos.`;
    return null;
  }
  if (field.control === "select") {
    if (
      field.multiple !== Array.isArray(answer) ||
      selected.length > 200 ||
      new Set(selected).size !== selected.length ||
      selected.some((v) => !field.options.includes(v))
    )
      return "La selección no corresponde a las opciones del campo.";
    return null;
  }
  if (typeof answer !== "string" || answer.length > 4000)
    return "Usa un máximo de 4000 caracteres.";
  const text = answer.trim();
  if (field.inputType === "number" && !Number.isFinite(Number(text)))
    return "Escribe un número válido.";
  if (field.inputType === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))
    return "Escribe un correo válido.";
  const validDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  };
  const validTime = (value) =>
    /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?$/.test(value);
  if (field.inputType === "date" && !validDate(text)) return "Revisa la fecha.";
  if (field.inputType === "time" && !validTime(text)) return "Revisa la hora.";
  if (
    field.inputType === "datetime-local" &&
    (text.split("T").length !== 2 ||
      !validDate(text.split("T")[0]) ||
      !validTime(text.split("T")[1]))
  )
    return "Revisa la fecha y hora.";
  return null;
}

export function previewActions(form, answers) {
  const names = new Set(previewVisibleFields(form, answers).map((f) => f.name));
  return (form.actions ?? []).map((action) => {
    const available =
      names.has(action.anchor) &&
      names.has(action.recipient) &&
      action.conditions.every((condition) => {
        const selected = values(answers[condition.field]);
        return (
          names.has(condition.field) &&
          selected.length > 0 &&
          selected.every((v) => condition.values.includes(v))
        );
      });
    const extras = {};
    if (action.requires.includes("appointment"))
      Object.assign(extras, {
        folio_cita: "FOLIO-DE-PRUEBA",
        fecha_cita: "Fecha de cita de ejemplo",
        zona_cita: "Zona de ejemplo",
      });
    if (action.requires.includes("procedures"))
      extras.tramites = "Trámites de ejemplo (sin solicitud real)";
    const message = action.message.replace(
      /\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*\}\}/g,
      (_, name) =>
        extras[name] ??
        (names.has(name) && values(answers[name]).some((v) => v.trim())
          ? values(answers[name]).join(", ")
          : `«Falta ${name}»`),
    );
    return { ...action, available, message };
  });
}

export const previewTools = [
  ["addressUpdate", "Actualización de domicilio"],
  ["addressVerification", "Domicilio verificado"],
  ["taskChange", "Cambio de tarea"],
  ["seal", "Colocación de sello"],
  ["signature", "Firma de consentimiento"],
];

export function isReviewReport(report) {
  return (
    report &&
    typeof report.valid === "boolean" &&
    Array.isArray(report.issues) &&
    report.issues.length <= 100 &&
    Number.isInteger(report.issueCount) &&
    report.issueCount >= report.issues.length &&
    typeof report.truncated === "boolean" &&
    typeof report.checkedAt === "string" &&
    Number.isFinite(Date.parse(report.checkedAt)) &&
    (report.valid
      ? report.issueCount === 0 && report.issues.length === 0
      : report.issues.length > 0) &&
    report.issues.every(
      (issue) =>
        issue &&
        typeof issue.code === "string" &&
        typeof issue.message === "string" &&
        issue.message.length <= 4000 &&
        ["form", "fields", "tools", "photos", "actions"].includes(
          issue.section,
        ),
    )
  );
}

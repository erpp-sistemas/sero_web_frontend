// Converts only the editable copy; published versions and mobile drafts remain intact.
export function configureCatalogFields(definition) {
  const engine = definition.engineVersion ?? 1;
  const custom = definition.fields.some((f) => f.catalog === "custom");
  if (engine >= 2)
    return custom && engine < 3
      ? { ...definition, engineVersion: 3 }
      : definition;
  const next = structuredClone(definition);
  for (const [trigger, catalog, label] of [
    ["tramite_municipal", "procedures", "Seleccionar trámites"],
    ["reporte_ciudadano", "reports", "Seleccionar reportes ciudadanos"],
  ]) {
    const parent = next.fields.find(
      (f) => f.name === trigger && f.control !== "catalog",
    );
    if (
      !parent ||
      next.fields.some(
        (f) =>
          f.control === "catalog" &&
          (f.catalog === catalog ||
            (f.catalog === "custom" &&
              f.parentIds.includes(parent.id) &&
              parent.options
                .filter((value) => ["Si", "Sí"].includes(value))
                .some((value) =>
                  (parent.conditions[value] ?? []).includes(f.name),
                ))),
      )
    )
      continue;
    const id = Math.max(0, ...next.fields.map((f) => f.id)) + 1;
    let name = `catalogo_${catalog}_${id}`;
    while (next.fields.some((f) => f.name === name)) name += "_nuevo";
    const field = {
      id,
      name,
      label,
      control: "catalog",
      catalog,
      help: "",
      inputType: "text",
      required: true,
      options: [],
      multiple: true,
      minSelections: 1,
      maxSelections: 200,
      parentIds: [parent.id],
      conditions: {},
      order: 0,
    };
    const index = next.fields.indexOf(parent);
    next.fields.splice(index + 1, 0, field);
    for (const value of parent.options.filter((v) =>
      ["Si", "Sí"].includes(v),
    )) {
      parent.conditions[value] = [
        ...new Set([...(parent.conditions[value] || []), name]),
      ];
    }
  }
  next.fields = next.fields.map((f, order) => ({ ...f, order }));
  next.engineVersion = next.fields.some((f) => f.catalog === "custom") ? 3 : 2;
  return next;
}

export function removeFormField(definition, id) {
  const name = definition.fields.find((f) => f.id === id)?.name;
  return {
    ...definition,
    fields: definition.fields
      .filter((f) => f.id !== id)
      .map((field) => ({
        ...field,
        conditions: Object.fromEntries(
          Object.entries(field.conditions).map(([value, names]) => [
            value,
            names.filter((target) => target !== name),
          ]),
        ),
      })),
  };
}

// Vincula varios destinos sin reemplazar la pregunta ni sus otras respuestas.
export function conditionalTargets(fields, parentId) {
  const ancestors = new Set([parentId]);
  const visit = (id) => {
    for (const ancestor of fields.find((f) => f.id === id)?.parentIds ?? []) {
      if (ancestor !== 0 && !ancestors.has(ancestor)) {
        ancestors.add(ancestor);
        visit(ancestor);
      }
    }
  };
  visit(parentId);
  return fields.filter((f) => !ancestors.has(f.id));
}

export function setConditionalFields(definition, parentId, response, names) {
  const parent = definition.fields.find((f) => f.id === parentId);
  if (parent?.control !== "select" || !parent.options.includes(response))
    throw Error("invalid-parent-response");
  const targets = new Set(
    conditionalTargets(definition.fields, parentId).map((f) => f.name),
  );
  if (
    new Set(names).size !== names.length ||
    names.some((name) => !targets.has(name))
  )
    throw Error("invalid-dependent-target");
  return {
    ...definition,
    fields: definition.fields.map((f) => {
      if (f.id === parentId)
        return { ...f, conditions: { ...f.conditions, [response]: names } };
      if (!names.includes(f.name) || f.parentIds.includes(parentId)) return f;
      return {
        ...f,
        parentIds: [...f.parentIds.filter((id) => id !== 0), parentId],
      };
    }),
  };
}

export function addDependentCatalog(definition, parentId, response, catalog) {
  if (!catalog?.active || !Number.isInteger(catalog.id))
    throw Error("invalid-catalog");
  const parent = definition.fields.find((f) => f.id === parentId);
  if (parent?.control !== "select" || !parent.options.includes(response))
    throw Error("invalid-parent-response");
  const id = Math.max(0, ...definition.fields.map((f) => f.id)) + 1;
  let name = `catalogo_${id}`;
  while (definition.fields.some((f) => f.name === name)) name += "_nuevo";
  const field = {
    id,
    name,
    label: `Seleccionar ${catalog.name}`,
    control: "catalog",
    catalog: "custom",
    catalogId: catalog.id,
    inputType: "text",
    options: [],
    multiple: true,
    required: false,
    help: "",
    minSelections: 0,
    maxSelections: 200,
    parentIds: [parentId],
    conditions: {},
    order: 0,
  };
  const fields = [...definition.fields];
  fields.splice(fields.indexOf(parent) + 1, 0, field);
  const linked = setConditionalFields(
    { ...definition, fields },
    parentId,
    response,
    [...new Set([...(parent.conditions[response] ?? []), name])],
  );
  return configureCatalogFields({
    ...linked,
    fields: linked.fields.map((f, order) => ({ ...f, order })),
  });
}

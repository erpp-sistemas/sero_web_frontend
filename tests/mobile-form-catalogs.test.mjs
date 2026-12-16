import test from "node:test";
import assert from "node:assert/strict";
import {
  configureCatalogFields,
  removeFormField,
  legacyCatalogTriggers,
} from "../src/scenes/mobile-forms/catalogFields.js";
const question = (id, name) => ({
  id,
  name,
  label: name,
  control: "select",
  inputType: "text",
  options: ["Si", "No"],
  conditions: { Si: ["contacto"] },
  required: false,
  multiple: false,
  parentIds: [0],
  order: id,
});
test("preparing a legacy form preserves every field and condition without creating inferred selectors", () => {
  const original = {
    fields: [
      question(1, "tramite_municipal"),
      question(2, "reporte_ciudadano"),
    ],
  };
  const before = structuredClone(original);
  const result = configureCatalogFields(original);
  assert.deepEqual(original, before);
  assert.equal(result.engineVersion, 3);
  assert.equal(result.fields, original.fields);
  assert.deepEqual(
    result.fields.map((f) => f.conditions.Si),
    [["contacto"], ["contacto"]],
  );
  assert.equal(result.fields.filter((f) => f.control === "catalog").length, 0);
});
test("conversion is repeatable and deleting a configured selector does not recreate it", () => {
  const result = configureCatalogFields({
    fields: [question(1, "tramite_municipal")],
  });
  assert.deepEqual(configureCatalogFields(result), result);
  result.fields = result.fields.filter((f) => f.control !== "catalog");
  assert.equal(configureCatalogFields(result).fields.length, 1);
});
test("a directly configured selector is retained without inferring another catalog", () => {
  const direct = {
    id: 3,
    name: "mi_lista",
    control: "catalog",
    catalog: "procedures",
    parentIds: [0],
  };
  const result = configureCatalogFields({
    fields: [
      question(1, "tramite_municipal"),
      question(2, "reporte_ciudadano"),
      direct,
    ],
  });
  assert.equal(
    result.fields.filter((f) => f.catalog === "procedures").length,
    1,
  );
  assert.equal(
    result.fields.find((f) => f.name === "mi_lista").parentIds[0],
    0,
  );
  assert.equal(result.fields.filter((f) => f.catalog === "reports").length, 0);
});
test("removing an explicitly linked selector never creates a replacement or changes Contacto", async () => {
  const { addDependentCatalog } =
    await import("../src/scenes/mobile-forms/catalogFields.js");
  const configured = addDependentCatalog(
    {
      fields: [
        question(1, "tramite_municipal"),
        {
          id: 2,
          name: "contacto",
          parentIds: [1],
          conditions: {},
          control: "input",
        },
      ],
    },
    1,
    "Si",
    { id: 7, name: "Trámites", active: true },
  );
  const selector = configured.fields.find((f) => f.control === "catalog");
  const removed = removeFormField(configured, selector.id);
  assert.deepEqual(removed.fields[0].conditions.Si, ["contacto"]);
  assert.equal(removed.engineVersion, 3);
  assert.equal(configureCatalogFields(removed).fields.length, 2);
  assert.equal(configured.fields.length, 3);
});

test("editing a compatible form preserves untouched objects without cloning the full definition", () => {
  const field = { id: 1, catalog: "custom", catalogId: 4 };
  const original = {
    engineVersion: 3,
    fields: [field],
    photos: [{ name: "Foto" }],
  };
  assert.equal(configureCatalogFields(original), original);
  const edited = { ...original, name: "Nombre editado" };
  assert.equal(configureCatalogFields(edited).fields[0], field);
  assert.equal(configureCatalogFields(edited).photos, original.photos);
  const upgrade = configureCatalogFields({ ...original, engineVersion: 2 });
  assert.equal(upgrade.engineVersion, 3);
  assert.equal(upgrade.fields[0], field);
});

test("one response shows Contacto and a separate custom catalog without changing Si/No", async () => {
  const { addDependentCatalog } =
    await import("../src/scenes/mobile-forms/catalogFields.js");
  const parent = question(1, "tramite_municipal");
  const contacto = {
    id: 2,
    name: "contacto",
    label: "Contacto",
    control: "input",
    parentIds: [1],
    conditions: {},
  };
  const original = {
    fields: [parent, contacto],
    photos: [{ name: "Foto" }],
    actions: [],
  };
  const before = structuredClone(original);
  const next = addDependentCatalog(original, 1, "Si", {
    id: 7,
    name: "Trámites municipales",
    active: true,
  });
  assert.deepEqual(original, before);
  assert.equal(next.engineVersion, 3);
  const updated = next.fields.find((f) => f.id === 1);
  assert.equal(updated.control, "select");
  assert.deepEqual(updated.options, ["Si", "No"]);
  assert.deepEqual(updated.conditions.No, undefined);
  const selectors = next.fields.filter((f) => f.control === "catalog");
  assert.equal(selectors.length, 1);
  assert.equal(selectors[0].catalog, "custom");
  assert.equal(selectors[0].catalogId, 7);
  assert.deepEqual(updated.conditions.Si, ["contacto", selectors[0].name]);
  assert.deepEqual(
    next.fields.find((f) => f.name === "contacto").parentIds,
    [1],
  );
});

test("linking an existing catalog and question adds dependencies together and prevents cycles", async () => {
  const { setConditionalFields, conditionalTargets } =
    await import("../src/scenes/mobile-forms/catalogFields.js");
  const parent = question(1, "necesita");
  const contacto = {
    id: 2,
    name: "contacto",
    label: "Contacto",
    control: "input",
    parentIds: [1],
    conditions: {},
  };
  const catalog = {
    id: 3,
    name: "tramites",
    control: "catalog",
    catalog: "custom",
    catalogId: 7,
    parentIds: [0],
    conditions: {},
  };
  const original = { engineVersion: 3, fields: [parent, contacto, catalog] };
  const next = setConditionalFields(original, 1, "Si", [
    "contacto",
    "tramites",
  ]);
  assert.deepEqual(next.fields[0].conditions.Si, ["contacto", "tramites"]);
  assert.deepEqual(next.fields[2].parentIds, [1]);
  assert.deepEqual(original.fields[2].parentIds, [0]);
  assert.ok(!conditionalTargets(next.fields, 3).some((f) => f.id === 1));
  assert.throws(() => setConditionalFields(next, 1, "Otra", ["tramites"]));
  assert.throws(() => setConditionalFields(next, 1, "Si", ["necesita"]));
});

test("linking a catalog to No does not create or relate any catalog to Si", async () => {
  const { addDependentCatalog } =
    await import("../src/scenes/mobile-forms/catalogFields.js");
  const next = addDependentCatalog(
    { fields: [question(1, "tramite_municipal")] },
    1,
    "No",
    { id: 7, name: "Alternativas", active: true },
  );
  const parent = next.fields.find((f) => f.id === 1);
  assert.deepEqual(parent.conditions.Si, ["contacto"]);
  assert.equal(next.fields.filter((f) => f.control === "catalog").length, 1);
  assert.ok(
    next.fields.some(
      (f) => f.catalog === "custom" && parent.conditions.No.includes(f.name),
    ),
  );
});

test("legacy warnings identify only old name-based triggers and disappear on explicit preparation", () => {
  const original = {
    fields: [
      question(1, "tramite_municipal"),
      question(2, "reporte_ciudadano"),
      question(3, "otra_pregunta"),
    ],
  };
  assert.deepEqual(
    legacyCatalogTriggers(original).map((t) => t.kind),
    ["procedures", "reports"],
  );
  assert.equal(
    legacyCatalogTriggers(configureCatalogFields(original)).length,
    0,
  );
  assert.equal(
    legacyCatalogTriggers({ ...original, engineVersion: 2 }).length,
    0,
  );
  assert.equal(original.engineVersion, undefined);
});

test("an ordinary edit can prepare explicit mode without changing identity, photos or actions", () => {
  const original = {
    formId: 11,
    processId: 17,
    fields: [question(50, "tramite_municipal")],
    photos: [{ name: "Evidencia", required: true }],
    actions: [],
  };
  const next = configureCatalogFields({ ...original, name: "Nombre editado" });
  assert.equal(next.formId, original.formId);
  assert.equal(next.processId, original.processId);
  assert.equal(next.fields, original.fields);
  assert.equal(next.photos, original.photos);
  assert.equal(next.actions, original.actions);
  assert.equal(next.engineVersion, 3);
});

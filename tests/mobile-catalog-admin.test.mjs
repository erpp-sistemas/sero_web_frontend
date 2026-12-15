import test from "node:test";
import assert from "node:assert/strict";
import {
  newCatalog,
  changeColumn,
  removeColumn,
} from "../src/scenes/mobile-catalogs/model.js";
import { configureCatalogFields } from "../src/scenes/mobile-forms/catalogFields.js";
test("new catalogs have an explicit label column and independent editable state", () => {
  const one = newCatalog();
  const two = newCatalog();
  one.columns[0].label = "Changed";
  assert.equal(two.columns[0].label, "Nombre");
  assert.equal(two.labelKey, "nombre");
  assert.equal(two.placeId, null);
});
test("renaming a column preserves values and updates the label reference without mutating originals", () => {
  const original = {
    ...newCatalog(),
    items: [{ id: 1, active: true, values: { nombre: "Apoyo A" } }],
  };
  const next = changeColumn(original, 0, {
    ...original.columns[0],
    key: "apoyo",
  });
  assert.equal(next.labelKey, "apoyo");
  assert.deepEqual(next.items[0].values, { apoyo: "Apoyo A" });
  assert.deepEqual(original.items[0].values, { nombre: "Apoyo A" });
});
test("column key collisions do not overwrite data and explicit removal affects only the edited copy", () => {
  const original = {
    ...newCatalog(),
    columns: [
      ...newCatalog().columns,
      { key: "extra", label: "Extra", type: "text", required: false },
    ],
    items: [
      {
        id: 1,
        active: true,
        values: { nombre: "Apoyo", extra: "Información" },
      },
    ],
  };
  assert.equal(
    changeColumn(original, 0, { ...original.columns[0], key: "extra" }),
    original,
  );
  const removed = removeColumn(original, 1);
  assert.deepEqual(removed.items[0].values, { nombre: "Apoyo" });
  assert.equal(original.columns.length, 2);
});
test("linking a custom catalog upgrades the editable form to engine 3 without changing its prior version", () => {
  const original = {
    engineVersion: 2,
    fields: [
      {
        id: 1,
        name: "apoyo",
        control: "catalog",
        catalog: "custom",
        catalogId: 4,
      },
    ],
  };
  const next = configureCatalogFields(original);
  assert.equal(next.engineVersion, 3);
  assert.equal(original.engineVersion, 2);
  assert.equal(next.fields[0].catalogId, 4);
});

test("column names generate stable unique keys without exposing technical keys to authors", async () => {
  const { addColumn } = await import("../src/scenes/mobile-catalogs/model.js");
  const one = addColumn(newCatalog(), "Área de atención");
  const two = addColumn(one, "Área de atención");
  assert.equal(one.columns[1].key, "area_de_atencion");
  assert.equal(two.columns[2].key, "area_de_atencion_2");
  assert.equal(two.columns[0], one.columns[0]);
});
test("item entry checks required and typed data before accepting the editable element", async () => {
  const { itemErrors } = await import("../src/scenes/mobile-catalogs/model.js");
  const columns = [
    ...newCatalog().columns,
    { key: "fecha", type: "date", required: false },
    { key: "monto", type: "number", required: false },
    { key: "sitio", type: "url", required: false },
  ];
  assert.deepEqual(
    Object.keys(
      itemErrors(columns, "nombre", {
        fecha: "2026-02-30",
        monto: "Infinity",
        sitio: "javascript:alert(1)",
      }),
    ).sort(),
    ["fecha", "monto", "nombre", "sitio"],
  );
  assert.deepEqual(
    itemErrors(columns, "nombre", {
      nombre: "Apoyo",
      fecha: "2026-12-08",
      monto: "12.5",
      sitio: "https://example.invalid",
    }),
    {},
  );
});
test("plaza labels use names and do not expose internal IDs as a fallback", async () => {
  const { placeLabel } = await import("../src/scenes/mobile-catalogs/model.js");
  assert.equal(
    placeLabel([{ id: 8, name: "Municipio de prueba" }], "8"),
    "Municipio de prueba",
  );
  assert.equal(placeLabel([], null), "Todas las plazas");
  assert.equal(placeLabel([], 8), "Plaza no disponible");
});

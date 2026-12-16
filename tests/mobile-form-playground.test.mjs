import test from "node:test";
import assert from "node:assert/strict";
import {
  previewVisibleFields,
  previewAnswerProblem,
  previewActions,
  isReviewReport,
} from "../src/scenes/mobile-forms/playgroundModel.js";

const field = (id, name, extra = {}) => ({
  id,
  name,
  label: name,
  control: "input",
  inputType: "text",
  required: false,
  options: [],
  multiple: false,
  parentIds: [0],
  conditions: {},
  order: id,
  ...extra,
});
const form = () => ({
  fields: [
    field(1, "estado", {
      control: "select",
      options: ["Si", "No"],
      conditions: { Si: ["contacto", "lista"] },
    }),
    field(2, "contacto", {
      parentIds: [1],
      control: "select",
      options: ["WhatsApp", "Correo"],
      conditions: { WhatsApp: ["telefono"] },
    }),
    field(3, "telefono", { parentIds: [2], inputType: "tel", required: true }),
    field(4, "lista", {
      parentIds: [1],
      control: "catalog",
      catalog: "custom",
      catalogId: 7,
      multiple: true,
      minSelections: 1,
      maxSelections: 2,
    }),
  ],
  actions: [],
});

test("a hidden parent with retained answers never enables descendants or WhatsApp", () => {
  const definition = form();
  const answers = {
    estado: "No",
    contacto: "WhatsApp",
    telefono: "5512345678",
  };
  assert.deepEqual(
    previewVisibleFields(definition, answers).map((f) => f.name),
    ["estado"],
  );
  definition.actions.push({
    id: "aviso",
    recipient: "telefono",
    anchor: "telefono",
    conditions: [],
    requires: [],
    message: "Hola {{telefono}}",
  });
  const action = previewActions(definition, answers)[0];
  assert.equal(action.available, false);
  assert.equal(action.message, "Hola «Falta telefono»");
  assert.deepEqual(answers, {
    estado: "No",
    contacto: "WhatsApp",
    telefono: "5512345678",
  });
});
test("visibility supports alternative parents, multiple answers together and original display order", () => {
  const definition = form();
  definition.fields[0].multiple = true;
  definition.fields[0].conditions.No = ["lista"];
  let answers = { estado: ["Si", "No"], contacto: "WhatsApp" };
  assert.deepEqual(
    previewVisibleFields(definition, answers).map((f) => f.name),
    ["estado", "lista"],
  );
  definition.fields.push(
    field(5, "alternativa", {
      control: "select",
      options: ["Abrir"],
      conditions: { Abrir: ["contacto"] },
      order: 0,
    }),
  );
  definition.fields[1].parentIds.push(5);
  answers = { ...answers, alternativa: "Abrir" };
  assert.deepEqual(
    previewVisibleFields(definition, answers).map((f) => f.name),
    ["alternativa", "estado", "contacto", "telefono", "lista"],
  );
});
test("cycles, dangling parents and malformed advanced targets do not crash the preview", () => {
  const definition = form();
  definition.fields[0].parentIds = [2];
  assert.deepEqual(
    previewVisibleFields(definition, { estado: "Si", contacto: "WhatsApp" }),
    [],
  );
  definition.fields[0].parentIds = [0];
  definition.fields[0].conditions.Si = null;
  definition.fields[3].parentIds = [999];
  assert.deepEqual(
    previewVisibleFields(definition, { estado: "Si" }).map((f) => f.name),
    ["estado"],
  );
});
test("only visible questions participate in required-answer checks", () => {
  const definition = form();
  const answers = { estado: "No" };
  assert.equal(
    previewVisibleFields(definition, answers).filter((f) =>
      previewAnswerProblem(f, answers[f.name]),
    ).length,
    0,
  );
  assert.ok(previewAnswerProblem(definition.fields[2], ""));
  assert.equal(previewAnswerProblem(field(1, "opcional"), ""), null);
});
test("catalog selection respects cardinality, uniqueness, types and identifier bounds", () => {
  const catalog = form().fields[3];
  assert.equal(previewAnswerProblem(catalog, ["1"]), null);
  for (const answer of [
    ["1", "1"],
    ["1", "2", "3"],
    "1",
    ["0"],
    ["2147483648"],
  ])
    assert.ok(previewAnswerProblem(catalog, answer));
  assert.ok(previewAnswerProblem({ ...catalog, required: true }, []));
  assert.equal(
    previewAnswerProblem({ ...catalog, multiple: false }, ["1"]),
    null,
  );
});
test("input checks reject invalid dates, nonfinite numbers and invalid options", () => {
  for (const [inputType, invalid, valid] of [
    ["date", "2026-02-29", "2028-02-29"],
    ["time", "24:01", "23:59"],
    ["datetime-local", "2026-02-29T12:00", "2026-02-28T12:00"],
    ["number", "Infinity", "-1.5"],
    ["email", "correo", "prueba@example.invalid"],
  ]) {
    const question = field(1, "dato", { inputType });
    assert.ok(previewAnswerProblem(question, invalid));
    assert.equal(previewAnswerProblem(question, valid), null);
  }
  assert.ok(previewAnswerProblem(form().fields[0], "Respuesta inexistente"));
  assert.ok(previewAnswerProblem(form().fields[0], ["Si"]));
  assert.ok(previewAnswerProblem(field(1, "dato"), "a".repeat(4001)));
});
test("message preview uses only visible answers and explicit fake extras without altering the template", () => {
  const definition = form();
  definition.actions = [
    {
      id: "aviso",
      recipient: "telefono",
      anchor: "telefono",
      conditions: [{ field: "contacto", values: ["WhatsApp"] }],
      requires: ["appointment", "procedures"],
      message: "{{telefono}} · {{folio_cita}} · {{tramites}} · {{ausente}}",
    },
  ];
  const before = structuredClone(definition);
  const action = previewActions(definition, {
    estado: "Si",
    contacto: "WhatsApp",
    telefono: "5512345678",
  })[0];
  assert.equal(action.available, true);
  assert.match(action.message, /FOLIO-DE-PRUEBA/);
  assert.match(action.message, /sin solicitud real/);
  assert.match(action.message, /«Falta ausente»/);
  assert.deepEqual(definition, before);
});

test("an incomplete or malformed server reply cannot become a successful configuration check", () => {
  const report = {
    valid: true,
    issues: [],
    issueCount: 0,
    truncated: false,
    checkedAt: "2026-12-16T18:00:00Z",
  };
  assert.ok(isReviewReport(report));
  for (const value of [
    {},
    { ...report, valid: "true" },
    { ...report, issueCount: 1 },
    { ...report, checkedAt: "bad" },
    { ...report, issues: [{ message: "bad" }] },
  ])
    assert.ok(!isReviewReport(value));
  assert.ok(
    isReviewReport({
      ...report,
      valid: false,
      issueCount: 1,
      issues: [
        {
          code: "missing-parent",
          section: "fields",
          message: "Falta un campo padre.",
          index: 1,
        },
      ],
    }),
  );
});

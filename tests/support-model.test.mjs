import test from "node:test";
import assert from "node:assert/strict";
import {
  faqMatches,
  supportError,
  folioLabel,
  emptyTicket,
} from "../src/scenes/support/model.js";
test("FAQ search finds accented topics without case or accent sensitivity", () => {
  assert.equal(
    faqMatches(
      { title: "Fotografías", body: "Envío manual", topic: "Evidencia" },
      " fotografias ",
    ),
    true,
  );
  assert.equal(
    faqMatches(
      { title: "Fotografías", body: "Envío manual", topic: "Evidencia" },
      "ENVIO",
    ),
    true,
  );
  assert.equal(
    faqMatches({ title: "Acceso", body: "Sesión", topic: "Ayuda" }, "pagos"),
    false,
  );
});
test("uncertain sends communicate safe retry and conflicts require refreshing", () => {
  assert.match(supportError({}), /mismo identificador/);
  assert.match(supportError({ response: { status: 409 } }), /Actualiza/);
  assert.match(
    supportError({
      response: { status: 503, data: { code: "SUPPORT_DISABLED" } },
    }),
    /no está habilitado/,
  );
});
test("folio and empty drafts do not invent successful ticket data", () => {
  assert.equal(folioLabel(42), "SOP-000042");
  assert.deepEqual(emptyTicket(), {
    categoryId: "",
    subject: "",
    description: "",
    evidence: null,
  });
});

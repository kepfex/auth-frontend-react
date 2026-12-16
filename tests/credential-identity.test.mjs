import test from "node:test";
import assert from "node:assert/strict";
import { createIdentity, matchesIdentity, fitLogo } from "../src/features/credential-print/lib/credentialIdentity.ts";

const institution = { name: "C.N.E. Aurelio Cárdenas", abbreviation: "acp" };

test("El encabezado usa los datos del colegio y conserva acentos", () => {
  const identity = createIdentity(institution);
  assert.deepEqual(identity.lines, ["C.N.E. AURELIO CÁRDENAS"]);
  assert.equal(identity.initials, "ACP");
  assert.equal(identity.logo, undefined);
});

test("Las dos líneas y la abreviatura evitan invadir el resto de la tarjeta", () => {
  const name = "Colegio Nacional de Educación Secundaria Aurelio Cárdenas de La Unión";
  assert.equal(createIdentity({ ...institution, name }).lines.length, 2);
  assert.deepEqual(createIdentity({ ...institution, name: "Institución ".repeat(16) }).lines, ["ACP"]);
});

test("Sin institución o con cambios se requiere una nueva revisión", () => {
  assert.equal(createIdentity(null), null);
  assert.equal(createIdentity({ ...institution, name: "  " }), null);
  const original = createIdentity(institution);
  assert.ok(matchesIdentity(original, institution));
  assert.equal(matchesIdentity(original, null), false);
  assert.equal(matchesIdentity(original, { ...institution, name: "Nuevo colegio" }), false);
  assert.equal(matchesIdentity(original, { ...institution, abbreviation: "nvo" }), false);
});

test("La insignia reserva espacio y mantiene sus proporciones", () => {
  assert.deepEqual(fitLogo({ width: 180, height: 360 }), { width: 4.5, height: 9 });
  assert.deepEqual(fitLogo({ width: 360, height: 180 }), { width: 9, height: 4.5 });
});

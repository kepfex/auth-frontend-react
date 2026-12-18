import test from "node:test";
import assert from "node:assert/strict";
import { logoDimensions } from "../src/features/institution/lib/logo.ts";
import { createIdentity, matchesIdentity } from "../src/features/credential-print/lib/credentialIdentity.ts";

test("La insignia cabe en 512 px y mantiene la proporción sin ampliar imágenes pequeñas", () => {
  assert.deepEqual(logoDimensions(1920, 960), { width: 512, height: 256 });
  assert.deepEqual(logoDimensions(600, 1200), { width: 256, height: 512 });
  assert.deepEqual(logoDimensions(70, 120), { width: 70, height: 120 });
  assert.throws(() => logoDimensions(0, 5));
  assert.throws(() => logoDimensions(6000, 6000));
});

test("Subir, reemplazar y quitar el escudo invalida la vista previa anterior", async () => {
  const school = { name: "Colegio", abbreviation: "acp", logo_version: null };
  const first = { ...school, logo_version: "1" };
  const second = { ...school, logo_version: "2" };
  const schoolIdentity = await createIdentity(school);
  const firstIdentity = await createIdentity(first);
  const secondIdentity = await createIdentity(second);
  assert.ok(schoolIdentity);
  assert.ok(firstIdentity);
  assert.ok(secondIdentity);
  assert.ok(!matchesIdentity(schoolIdentity, first));
  assert.ok(matchesIdentity(firstIdentity, first));
  assert.ok(!matchesIdentity(firstIdentity, second));
  assert.ok(!matchesIdentity(secondIdentity, school));
});

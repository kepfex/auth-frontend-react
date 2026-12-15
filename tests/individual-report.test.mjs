import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  initials,
  calendar,
  incident,
} from "../src/pages/admin/reports/individual.ts";
test("La ficha requiere lectura y permiso individual", () => {
  const visit = (...allowed) =>
    canVisit("/admin/reports/individual", (p) => allowed.includes(p));
  assert.ok(visit("reportes.ver", "reportes.individual"));
  assert.ok(!visit("reportes.ver"));
  assert.ok(!visit("reportes.individual"));
});
test("Calendario desde lunes, días sin datos y año bisiesto", () => {
  const day = { date: "2026-11-02" };
  const { offset, slots } = calendar("2026-11", [day]);
  assert.equal(offset, 6);
  assert.equal(slots.length, 30);
  assert.equal(slots[0], undefined);
  assert.equal(slots[1], day);
  assert.equal(calendar("2028-02", []).slots.length, 29);
});
test("Iniciales e incidencias independientes del estado diario", () => {
  assert.equal(initials("Aguilar Ríos, Ana Lucía"), "AA");
  assert.ok(incident({ code: "FJ", incidents: [] }));
  assert.ok(incident({ code: "A", incidents: ["T"] }));
  assert.ok(!incident({ code: "A", incidents: [] }));
});

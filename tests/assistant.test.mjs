import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  filterRoster,
  schoolDate,
  todayEvents,
} from "../src/features/assistant/roster.ts";

test("Mis aulas y la administración de asignaciones son accesos distintos", () => {
  const mine = (p) => p === "asignaciones.propias";
  assert.ok(canVisit("/admin/my-classrooms", mine));
  assert.equal(canVisit("/admin/assistant-assignments", mine), false);
  assert.equal(
    canVisit("/admin/my-classrooms", (p) => p === "asignaciones.ver"),
    false,
  );
  assert.equal(canVisit("/admin/students", mine), false);
});
test("La fecha cambia a medianoche de Lima, con domingo igual a 7", () => {
  const before = schoolDate(new Date("2026-12-14T04:59:59Z"));
  assert.equal(before.iso, "2026-12-13");
  assert.equal(before.weekday, 7);
  assert.equal(schoolDate(new Date("2026-12-14T05:00:00Z")).weekday, 1);
});
test("La búsqueda admite código, apellidos sin tildes y nombres en distinto orden", () => {
  const a = {
    student_code: "A2600001",
    paternal_surname: "Álvarez",
    maternal_surname: null,
    first_names: "Rocío",
  };
  const b = { ...a, student_code: "A2600002", paternal_surname: "Velarde" };
  const data = [b, a];
  assert.deepEqual(filterRoster(data, "rocio ALVAREZ"), [a]);
  assert.deepEqual(filterRoster(data, "a2600002"), [b]);
  assert.deepEqual(filterRoster(data, ""), [a, b]);
  assert.deepEqual(data, [b, a]);
});
test("Solo aparecen los eventos del día en secuencia, incluidos los de doble jornada", () => {
  const events = [4, 2, 3, 1].map((sequence) => ({ sequence, day_of_week: 2 }));
  events.push({ sequence: 1, day_of_week: 3 });
  assert.deepEqual(
    todayEvents({ events }, 2).map((e) => e.sequence),
    [1, 2, 3, 4],
  );
  assert.deepEqual(todayEvents(null, 2), []);
  assert.deepEqual(todayEvents({ events }, 7), []);
});

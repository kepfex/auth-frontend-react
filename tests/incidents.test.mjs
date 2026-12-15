import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  initial,
  query,
  summary,
  validPeriod,
} from "../src/pages/admin/reports/incidents.ts";
test("Incidencias requiere lectura y permiso específico", () => {
  const path = "/admin/reports/incidents";
  assert.ok(
    canVisit(path, (p) => ["reportes.ver", "reportes.incidencias"].includes(p)),
  );
  assert.ok(!canVisit(path, (p) => p === "reportes.ver"));
  assert.ok(!canVisit(path, (p) => p === "reportes.incidencias"));
});
test("Rango inclusivo de hasta 93 días sin fechas futuras", () => {
  const now = "2026-12-15";
  assert.equal(initial(now).from, "2026-12-01");
  assert.ok(validPeriod("2026-09-14", now, now));
  assert.ok(!validPeriod("2026-09-13", now, now));
  assert.ok(!validPeriod(now, "2026-12-16", now));
  assert.ok(!validPeriod(now, "2026-12-14", now));
});
test("Conserva el cero del filtro sin justificar y omite campos vacíos", () => {
  assert.deepEqual(
    query({ ...initial("2026-12-15"), q: "  Ana ", justified: "0" }, 2),
    {
      from: "2026-12-01",
      to: "2026-12-15",
      minimum: "1",
      q: "Ana",
      justified: "0",
      page: 2,
    },
  );
});
test("Totales separados por tipo y justificación", () => {
  assert.deepEqual(summary({ T: 3, TJ: 1, F: 2, FJ: 4 }), {
    late: 4,
    absent: 6,
    unjustified: 5,
    justified: 5,
  });
});

import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  symbol,
  day,
  values,
  totals,
  percent,
} from "../src/pages/admin/reports/monthly.ts";

test("El reporte mensual exige lectura y su permiso específico", () => {
  const path = "/admin/reports/monthly";
  assert.ok(
    canVisit(path, (p) => ["reportes.ver", "reportes.mensual"].includes(p)),
  );
  assert.ok(!canVisit(path, (p) => p === "reportes.mensual"));
  assert.ok(!canVisit(path, (p) => p !== "reportes.mensual"));
});
test("Las incidencias se distinguen del estado parcial y se agrupan sin repetirse", () => {
  assert.equal(symbol({ code: "A", incidents: ["T", "T", "SA"] }), "T+SA");
  assert.equal(symbol({ code: "PJ", incidents: ["TJ"] }), "PJ+TJ");
  assert.equal(symbol({ code: "NL", incidents: [] }), "NL");
});
test("Las fechas de fin de semana y de año bisiesto conservan su día", () => {
  assert.deepEqual(day("2026-11-01"), {
    weekday: "Do",
    number: "01",
    weekend: true,
  });
  assert.deepEqual(day("2028-02-29"), {
    weekday: "Ma",
    number: "29",
    weekend: false,
  });
});
test("Se distinguen faltas y parciales justificadas, pendientes y tasas sin cierre", () => {
  const stats = {
    complete: 12,
    days: { P: 1, PJ: 2, F: 3, FJ: 2 },
    pending: 2,
    incidents: { T: 4, TJ: 1, SA: 2 },
    review_count: 1,
    percentages: { presence: 75 },
  };
  assert.deepEqual(values(stats), [12, 1, 2, 3, 2, 2, 4, 1, 2, 1, "75 %"]);
  assert.equal(values(stats).length, totals.length);
  assert.equal(percent(0), "0 %");
  assert.equal(percent(null), "—");
});

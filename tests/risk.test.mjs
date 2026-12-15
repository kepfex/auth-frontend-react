import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import { initial, evidence, reasons } from "../src/pages/admin/reports/risk.ts";
import { query } from "../src/pages/admin/reports/incidents.ts";
test("El acceso exige lectura y reporte de riesgo", () => {
  const path = "/admin/reports/risk";
  assert.ok(
    canVisit(path, (p) => ["reportes.ver", "reportes.riesgo"].includes(p)),
  );
  assert.ok(!canVisit(path, (p) => p === "reportes.ver"));
  assert.ok(!canVisit(path, (p) => p === "reportes.riesgo"));
});
test("Los límites se envían con el período y se restablecen al limpiar", () => {
  const f = initial("2026-12-15");
  assert.deepEqual(query({ ...f, late: "4", criterion: "late" }, 2), {
    from: "2026-12-01",
    to: "2026-12-15",
    streak: "3",
    late: "4",
    presence: "85",
    min_days: "5",
    criterion: "late",
    page: 2,
  });
  assert.equal(initial("2026-12-15").late, "3");
});
test("El detalle solo explica los motivos activos y distingue las faltas justificadas", () => {
  const text = reasons({ late: 4, flags: ["late"] }, { late: 3 });
  assert.deepEqual(text, ["4 tardanzas sin justificar (mínimo 3)"]);
  assert.equal(evidence({ code: "FJ", late: 0 }), "Falta justificada");
  assert.equal(evidence({ code: "A", late: 2 }), "2 tardanzas sin justificar");
});

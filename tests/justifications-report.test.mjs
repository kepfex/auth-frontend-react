import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import { query } from "../src/pages/admin/reports/incidents.ts";
import {
  initial,
  stamp,
  incident,
} from "../src/pages/admin/reports/justifications.ts";
test("Justificaciones requiere el permiso de reporte además de lectura", () => {
  const path = "/admin/reports/justifications";
  assert.ok(
    canVisit(path, (p) =>
      ["reportes.ver", "reportes.justificaciones"].includes(p),
    ),
  );
  assert.ok(
    !canVisit(path, (p) => p === "reportes.ver" || p === "justificaciones.ver"),
  );
  assert.ok(!canVisit(path, (p) => p === "reportes.justificaciones"));
});
test("Filtra por estado y tipo sin enviar parámetros de incidencias", () => {
  assert.deepEqual(
    query({ ...initial("2026-12-15"), status: "pending", target: "mark" }, 1),
    {
      from: "2026-12-01",
      to: "2026-12-15",
      status: "pending",
      target: "mark",
      page: 1,
    },
  );
});
test("Distingue marcas y jornadas y conserva la hora escolar", () => {
  assert.equal(
    incident({ target: "mark", incident: "early", time: "13:04" }),
    "Salida anticipada · 13:04",
  );
  assert.equal(
    incident({ target: "day", incident: "partial", time: null }),
    "Asistencia parcial",
  );
  assert.equal(stamp("2026-12-11 00:12:41"), "11/12/2026 · 00:12");
  assert.equal(stamp(null), "Sin registro");
});

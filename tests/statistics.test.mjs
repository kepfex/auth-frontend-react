import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  groups,
  counts,
  presence,
  percent,
} from "../src/pages/admin/reports/statistics.ts";
test("Estadísticas requiere permiso específico, lectura y alcance institucional", () => {
  const path = "/admin/reports/statistics";
  const permissions = [
    "reportes.ver",
    "reportes.estadisticas",
    "reportes.institucional",
  ];
  assert.ok(canVisit(path, (p) => permissions.includes(p)));
  for (const denied of permissions)
    assert.ok(!canVisit(path, (p) => p !== denied));
});
const metric = (complete, partial, absent, pending = 0) => ({
  closed: complete + partial + absent,
  complete,
  partial,
  absent,
  pending,
  review_count: 0,
  incidents: { T: 1, TJ: 2, SA: 1 },
  days: { FJ: 0 },
});
test("Distingue cero presencia de un día sin cierres", () => {
  assert.equal(percent(presence(counts(metric(0, 0, 0, 1)))), "Sin cierre");
  assert.equal(presence(counts(metric(0, 0, 1))), 0);
  assert.equal(presence(counts(metric(1, 1, 2))), 50);
});
test("Las comparaciones ponderan jornadas y conservan los grupos pendientes", () => {
  const data = {
    rooms: [1, 2, 3].map((id) => ({
      id,
      level_id: 1,
      grade_id: id === 3 ? 2 : 1,
      grade: "A",
      section: String(id),
      level: "Inicial",
      shift: "mañana",
    })),
    result: {
      classrooms: [metric(0, 1, 0), metric(0, 0, 3), metric(0, 0, 0, 2)].map(
        (metrics, i) => ({ grade_section_id: i + 1, metrics }),
      ),
    },
  };
  assert.equal(groups(data, "level").length, 1);
  assert.equal(groups(data, "grade").length, 2);
  assert.equal(groups(data, "room").length, 3);
  assert.equal(groups(data, "room")[2].n.pending, 2);
  assert.equal(presence(groups(data, "shift")[0].n), 25);
  assert.equal(groups(data, "grade")[0].n.late, 6);
});

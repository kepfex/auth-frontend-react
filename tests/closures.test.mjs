import test from "node:test";
import assert from "node:assert/strict";
import {
  targetFor,
  canCorrect,
  projectedStatus,
  executable,
  itemParams,
  reason,
  formatDate,
  time,
  place,
} from "../src/pages/admin/closures/model.ts";
import { canVisit } from "../src/router/access.ts";

const date = "2026-12-14";
const overview = { date, rooms: [{ id: 4 }] };
test("solo cierres.ver permite entrar al panel", () => {
  const path = "/admin/attendance-closures";
  assert.equal(
    canVisit(path, (p) => p === "cierres.ver"),
    true,
  );
  assert.equal(
    canVisit(path, (p) => p !== "cierres.ver"),
    false,
  );
});
test("una selección inválida nunca se convierte en cierre institucional", () => {
  assert.equal(targetFor(date, "3", overview), null);
  assert.equal(targetFor(date, "4"), null);
  assert.equal(targetFor("2026-12-13", "4", overview), null);
  assert.equal(targetFor("", "all", overview), null);
  assert.deepEqual(targetFor(date, "4", overview), {
    date,
    scope: "classroom",
    grade_section_id: 4,
  });
  assert.deepEqual(targetFor(date, "all", overview), {
    date,
    scope: "institution",
  });
});
test("la confirmación exige permiso, jornadas listas y cero fallos", () => {
  const ready = { would_close_count: 1, failed_count: 0 };
  assert.ok(executable(ready, true));
  assert.ok(!executable(ready, false));
  assert.ok(!executable({ ...ready, failed_count: 1 }, true));
  assert.ok(!executable({ ...ready, would_close_count: 0 }, true));
});
test("revisión y resultados aplican filtros distintos", () => {
  assert.deepEqual(itemParams("review"), { requires_review: 1 });
  assert.deepEqual(itemParams("absent"), { outcome: "absent" });
  assert.deepEqual(itemParams(""), {});
  assert.equal(reason("already_closed"), "Jornada ya cerrada");
});
test("la fecha escolar conserva el día y la hora se expresa en Lima", () => {
  assert.equal(formatDate(date), "14/12/2026");
  assert.equal(time("2026-12-15T01:11:00Z"), "20:11");
  assert.equal(place({ classroom: null }), "Toda la institución");
});

test("solo un resultado de cierre y los permisos completos permiten corregir", () => {
  for (const outcome of ["absent", "partial", "present"])
    assert.ok(canCorrect(outcome, () => true));
  for (const outcome of ["skipped", "failed"])
    assert.ok(!canCorrect(outcome, () => true));
  for (const key of [
    "cierres.ver",
    "cierres.ver_errores",
    "cierres.reprocesar",
    "asistencia.ver",
  ])
    assert.ok(!canCorrect("absent", (p) => p !== key));
});
test("la vista previa distingue una marcación faltante de un ajuste de hora", () => {
  const events = [
    { id: 1, time: "07:30:00" },
    { id: 2, time: null },
  ];
  assert.equal(projectedStatus(events, 1), "partial");
  assert.equal(projectedStatus(events, 2), "present");
  assert.equal(
    projectedStatus(
      [...events, { id: 3, time: null }, { id: 4, time: null }],
      2,
    ),
    "partial",
  );
});

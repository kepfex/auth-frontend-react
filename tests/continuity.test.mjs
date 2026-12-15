import test from "node:test";
import assert from "node:assert/strict";
import {
  choices,
  applyChoice,
  restore,
  destinations,
  rosterChanged,
} from "../src/pages/admin/enrollments/continuity.ts";
import { canVisit } from "../src/router/access.ts";
const rows = Array.from({ length: 25 }, (_, i) => ({
  source_enrollment_id: i + 1,
  student_id: 100 + i,
  flags: [],
  decision: "promote",
  grade_section_id: 28,
  blocked: false,
}));
const plan = {
  source: { grade_id: 1 },
  next_grade: { id: 2 },
  classrooms: [
    { id: 23, grade_id: 1 },
    { id: 27, grade_id: 2 },
    { id: 28, grade_id: 2 },
  ],
  items: rows,
};
test("Continuidad requiere los tres permisos", () => {
  const all = [
    "matriculas.ver",
    "matriculas.gestionar",
    "matriculas.continuidad",
  ];
  const path = "/admin/enrollments/continuity";
  assert.equal(
    canVisit(path, (k) => all.includes(k)),
    true,
  );
  for (const absent of all)
    assert.equal(
      canVisit(path, (k) => k !== absent),
      false,
    );
});
test("25 estudiantes se distribuyen en 20, 2, 1 y 2 sin continuidad", () => {
  let items = applyChoice(rows, [1, 2], "promote", 27);
  items = applyChoice(items, [3], "repeat", 23);
  items = applyChoice(items, [4, 5], "not_continuing", 28);
  assert.deepEqual(
    [28, 27, 23, null].map(
      (id) => items.filter((i) => i.grade_section_id === id).length,
    ),
    [20, 2, 1, 2],
  );
  assert.deepEqual(choices(items)[2], {
    source_enrollment_id: 3,
    decision: "repeat",
    grade_section_id: 23,
  });
  assert.deepEqual(restore(plan, { items }), items);
});
test("La edición en grupo respeta bloqueados y limpia destinos", () => {
  const locked = {
    ...rows[1],
    blocked: true,
    decision: "exclude",
    grade_section_id: null,
  };
  const edited = applyChoice([rows[0], locked], [1, 2], "pending", 27);
  assert.equal(edited[0].grade_section_id, null);
  assert.deepEqual(edited[1], locked);
});
test("Al retomar, un alumno nuevo, una alerta o un aula retirada requieren revisión", () => {
  const items = [rows[0], { ...rows[1], grade_section_id: 99 }];
  const result = restore(
    { ...plan, items: [{ ...rows[0], flags: ["retirado"] }, rows[1], rows[2]] },
    { items },
  );
  assert.ok(
    result.every(
      (r) => r.decision === "pending" && r.grade_section_id === null,
    ),
  );
});
test("Distingue repitencia, promoción y egreso", () => {
  assert.deepEqual(
    destinations(plan, "repeat").map((r) => r.id),
    [23],
  );
  assert.deepEqual(
    destinations(plan, "promote").map((r) => r.id),
    [27, 28],
  );
  assert.deepEqual(destinations({ ...plan, next_grade: null }, "promote"), []);
});
test("Detecta cambios del padrón antes de confirmar", () => {
  assert.equal(rosterChanged(rows, [...rows].reverse()), false);
  assert.equal(rosterChanged(rows, rows.slice(1)), true);
  assert.equal(
    rosterChanged(rows, [
      { ...rows[0], flags: ["retirado"] },
      ...rows.slice(1),
    ]),
    true,
  );
});

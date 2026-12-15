import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import { selectGroup, conflicts } from "../src/pages/admin/enrollments/bulk.ts";

const students = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name: "Estudiante " + (i + 1),
  code: "A" + (i + 1),
}));
test("Matrícula masiva funciona sin continuidad y requiere sus tres permisos", () => {
  const permissions = [
    "matriculas.ver",
    "matriculas.gestionar",
    "matriculas.masiva",
  ];
  const path = "/admin/enrollments/bulk";
  assert.equal(
    canVisit(path, (k) => permissions.includes(k)),
    true,
  );
  for (const omit of permissions)
    assert.equal(
      canVisit(path, (k) => k !== omit),
      false,
    );
});
test("Seleccionar páginas y repetir resultados de búsqueda no duplica estudiantes", () => {
  const first = selectGroup([], students.slice(0, 15), true);
  const combined = selectGroup(first, students.slice(15, 20), true);
  assert.deepEqual(
    selectGroup(combined, [students[4]], true),
    students.slice(0, 20),
  );
  assert.equal(first.length, 15);
});
test("Desmarcar una página conserva el resto del grupo", () => {
  assert.deepEqual(
    selectGroup(students, students.slice(0, 15), false),
    students.slice(15),
  );
});
test("Un conflicto en otra página identifica al estudiante de la selección original", () => {
  const chosen = [students[18], students[4], students[23]];
  assert.deepEqual(
    conflicts(
      { "student_ids.2": ["Duplicado"], grade_section_id: ["Error"] },
      chosen,
    ),
    [24],
  );
});

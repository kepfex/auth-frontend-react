import test from "node:test";
import assert from "node:assert/strict";
import { allowed, fileError, nextStep, working } from "../src/pages/admin/imports/school.ts";
import { canVisit } from "../src/router/access.ts";

const types = permissions => allowed(p => permissions.includes(p)).map(c => c.type);
const students = ["importaciones.ver", "estudiantes.crear", "estudiantes.importar"];
test("La carga de estudiantes funciona sin acceso a matrículas o apoderados", () => {
  assert.equal(canVisit("/admin/imports", p => students.includes(p)), true);
  assert.equal(canVisit("/admin/imports", () => false), false);
  assert.deepEqual(types(students), ["students"]);
  for (const key of students) assert.deepEqual(types(students.filter(p => p !== key)), []);
});
test("Integral exige los tres grupos de permisos", () => {
  const family = [...students, "apoderados.importar", "apoderados.gestionar"];
  assert.deepEqual(types(family), ["students", "guardians", "links"]);
  const all = [...family, "matriculas.importar", "matriculas.gestionar"];
  assert.equal(types(all).length, 5);
  for (const key of all) assert.ok(!types(all.filter(p => p !== key)).includes("integral"));
});
test("Excel limita tamaño y extensión antes del envío", () => {
  const size = 10 * 1024 ** 2;
  assert.equal(fileError({ name: "A.XLSX", size }), "");
  assert.ok(fileError({ name: "A.xlsx", size: size + 1 }));
  assert.ok(fileError({ name: "A.xlsx", size: 0 }));
  assert.ok(fileError({ name: "A.xlsx.exe", size }));
});
test("Los datos presentes determinan el paso de confirmación", () => {
  for (const sheet of ["Estudiantes", "Apoderados", "Vinculaciones"])
    assert.equal(nextStep({status: "ready", summary: { sheets: { [sheet]: 1 } }}), "family");
  const summary = { sheets: { Estudiantes: 2, Matriculas: 2 } };
  assert.equal(nextStep({status: "ready", summary}), "family");
  assert.equal(nextStep({status: "families_imported", summary}), "enrollments");
  assert.equal(nextStep({status: "ready", summary: {sheets: {Matriculas: 1}}}), "enrollments");
});
test("No se confirma una carga en curso, con errores o ya terminada", () => {
  for (const status of ["uploaded","validating","enrolling","importing_family","failed","completed","needs_review"]) {
    assert.equal(nextStep({status, summary: {sheets: {Estudiantes: 2}}}), null);
    assert.equal(working(status), !["failed","completed","needs_review"].includes(status));
  }
});

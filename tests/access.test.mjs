// Ejecutar con Node 22.18+ o Node 24, sin dependencias de prueba adicionales.
import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";

const allow =
  (...permissions) =>
  (path) =>
    canVisit(path, (p) => permissions.includes(p));

test("Solo el panel y el kiosco son visibles sin permisos de gestión", () => {
  const visit = allow();
  assert.ok(visit("/admin"));
  assert.ok(visit("/kiosk/attendance"));
  for (const path of [
    undefined,
    "/admin/no-registrado",
    "/admin/users",
    "/admin/roles",
    "/admin/employees/2",
  ])
    assert.equal(visit(path), false);
});
test("Consultar un alumno no autoriza el registro ni el paso de apoderados", () => {
  const visit = allow("estudiantes.ver");
  assert.ok(visit("/admin/students/17"));
  for (const path of [
    "/admin/students/new",
    "/admin/students/NEW/",
    "/admin/students/%6Eew",
    "/admin/students/17/setup/guardians",
  ])
    assert.equal(visit(path), false);
  assert.ok(
    allow(
      "estudiantes.ver",
      "personas.buscar",
      "estudiantes.crear",
    )("/admin/students/new"),
  );
});
test("Matrícula requiere catálogos y la creación también requiere estudiantes", () => {
  const read = [
    "matriculas.ver",
    "configuracion.ver",
    "aulas.ver",
    "catalogos.ver",
  ];
  assert.ok(allow(...read)("/admin/enrollments"));
  assert.equal(allow(...read)("/admin/enrollments/new"), false);
  assert.ok(
    allow(
      ...read,
      "matriculas.gestionar",
      "estudiantes.ver",
    )("/admin/enrollments/new"),
  );
});
test("Las asignaciones propias no conceden acceso al listado general", () => {
  assert.equal(
    allow(
      "asignaciones.propias",
      "configuracion.ver",
      "aulas.ver",
    )("/admin/assistant-assignments"),
    false,
  );
});
test("Los permisos efectivos de distintos roles se pueden combinar", () => {
  const visit = allow("usuarios.ver", "personal.ver", "credenciales.ver");
  assert.ok(visit("/admin/users"));
  assert.ok(visit("/admin/employees/8"));
  assert.equal(visit("/admin/roles"), false);
  assert.equal(visit("/admin/credentials"), false);
});

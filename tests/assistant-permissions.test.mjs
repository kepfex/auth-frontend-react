import test from "node:test";
import assert from "node:assert/strict";
import { label, missingRequirements } from "../src/pages/admin/roles/matrix.ts";

const rooms = "asignaciones.propias";
const daily = "asistencia.asignada";
const manual = "asistencia.registrar_manual";
const read = "justificaciones.ver";
const create = "justificaciones.crear";
const role = {
  requires: { [daily]: rooms, [manual]: daily, [read]: daily, [create]: daily },
};

test("Muestra todas las dependencias pendientes sin agregar permisos", () => {
  const selected = Object.freeze([rooms, manual, read, create]);
  assert.deepEqual(missingRequirements(role, selected), [
    [manual, daily],
    [read, daily],
    [create, daily],
  ]);
  assert.deepEqual(missingRequirements(role, [daily, manual]), [
    [daily, rooms],
  ]);
});
test("Permite desactivar el módulo, dejar solo aulas y separar lectura y creación", () => {
  for (const list of [
    [],
    [rooms],
    [rooms, daily],
    [rooms, daily, read],
    [rooms, daily, create],
    [rooms, daily, manual],
  ])
    assert.deepEqual(missingRequirements(role, list), []);
});
test("Respeta las reglas recibidas para cada rol", () => {
  assert.deepEqual(missingRequirements({}, [manual]), []);
  assert.deepEqual(missingRequirements({ requires: { x: "y" } }, ["x"]), [
    ["x", "y"],
  ]);
});

test("La matriz identifica cierres y exige consulta para simular o ver errores", () => {
  const role = {
    requires: {
      "cierres.simular": "cierres.ver",
      "cierres.ver_errores": "cierres.ver",
    },
  };
  assert.equal(label("cierres.ver").group, "Cierre diario de asistencia");
  assert.equal(label("cierres.ejecutar").action, "Ejecutar cierre");
  assert.equal(label("cierres.reprocesar").action, "Corregir y reprocesar jornadas cerradas");
  const selected = ["cierres.simular", "cierres.ver_errores"];
  assert.equal(missingRequirements(role, selected).length, 2);
  assert.deepEqual(missingRequirements(role, [...selected, "cierres.ver"]), []);
});

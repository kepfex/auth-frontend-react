import test from "node:test";
import assert from "node:assert/strict";
import { label, missingRequirements } from "../src/pages/admin/roles/matrix.ts";

test("Los doce permisos de reportes tienen nombres legibles y diferenciados", () => {
  const keys = [
    "ver", "institucional", "asignados", "diario", "mensual", "individual",
    "incidencias", "justificaciones", "estadisticas", "riesgo", "exportar_excel", "exportar_pdf",
  ].map((key) => "reportes." + key);
  const actions = keys.map((key) => {
    const result = label(key);
    assert.equal(result.group, "Reportes y seguimiento");
    assert.notEqual(result.action, key);
    return result.action;
  });
  assert.equal(new Set(actions).size, keys.length);
});

test("La matriz exige alcance, lectura y asignaciones del auxiliar", () => {
  const role = { requires: {
    "reportes.asignados": "asignaciones.propias",
    "reportes.ver": "reportes.asignados",
    "reportes.diario": "reportes.ver",
    "reportes.exportar_excel": "reportes.ver",
  }};
  const selected = ["reportes.diario", "reportes.exportar_excel"];
  assert.equal(missingRequirements(role, selected).length, 2);
  selected.push("reportes.ver", "reportes.asignados");
  assert.deepEqual(missingRequirements(role, selected), [
    ["reportes.asignados", "asignaciones.propias"],
  ]);
  assert.deepEqual(missingRequirements(role, [...selected, "asignaciones.propias"]), []);
});

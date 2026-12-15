import test from "node:test";
import assert from "node:assert/strict";
import {
  canExport,
  excelParams,
  excelPermissions,
} from "../src/pages/admin/reports/excel.ts";
test("La descarga elimina la paginación y conserva los filtros, incluido el cero", () => {
  assert.deepEqual(
    excelParams({
      from: "2026-12-01",
      page: 2,
      per_page: 10,
      q: "",
      justified: "0",
      minimum: 2,
      grade_id: undefined,
    }),
    { from: "2026-12-01", justified: "0", minimum: 2 },
  );
});
test("Cada reporte requiere lectura, su permiso y exportación Excel", () => {
  assert.equal(Object.keys(excelPermissions).length, 7);
  for (const [name, permission] of Object.entries(excelPermissions)) {
    const allowed = [
      "reportes.ver",
      "reportes." + permission,
      "reportes.exportar_excel",
    ];
    assert.ok(canExport(name, (p) => allowed.includes(p)));
    for (const revoked of allowed)
      assert.ok(!canExport(name, (p) => p !== revoked));
  }
});
test("El historial conserva el mes y el año escolar elegidos", () => {
  const params = { student_id: 11, academic_year_id: 2, period: "2026-11" };
  assert.deepEqual(excelParams(params), params);
});

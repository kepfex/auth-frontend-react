import test from "node:test";
import assert from "node:assert/strict";
import {
  canExport,
  excelPermissions,
} from "../src/pages/admin/reports/excel.ts";
for (const [report, key] of Object.entries(excelPermissions)) {
  test("El PDF de " + key + " exige permisos propios y del reporte", () => {
    const grants = new Set([
      "reportes.ver",
      "reportes." + key,
      "reportes.exportar_pdf",
    ]);
    const can = (p) => grants.has(p);
    assert.equal(canExport(report, can, "pdf"), true);
    assert.equal(canExport(report, can), false);
    for (const p of [...grants]) {
      grants.delete(p);
      assert.equal(canExport(report, can, "pdf"), false);
      grants.add(p);
    }
  });
}

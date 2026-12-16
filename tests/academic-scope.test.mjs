import test from "node:test";
import assert from "node:assert/strict";
import { academicScope, forPeriod, reportFields, inScope } from "../src/pages/admin/reports/academic-scope.ts";
import { choices, empty, updateFilter } from "../src/pages/admin/reports/daily.ts";
import { initial, query } from "../src/pages/admin/reports/incidents.ts";
import { excelParams } from "../src/pages/admin/reports/excel.ts";
const year = {id: 5, start_date: "2026-03-16", end_date: "2026-12-18"};
const scope = academicScope(year, 2, "2026-03-18");
const fields = {academic_year_id:"Año", educational_level_id:"Nivel", grade_id:"Grado", shift:"Turno", grade_section_id:"Sección"};
test("Con selector global no hay campos duplicados", () => {
  assert.deepEqual(reportFields(fields, scope), ["grade_id","shift","grade_section_id"]);
  assert.deepEqual(reportFields(fields, null), Object.keys(fields));
});
test("El rango inicial respeta el primer día de clases y la fecha de hoy", () => {
  const f=forPeriod(initial(scope.last),scope);
  assert.equal(f.from,year.start_date);
  assert.equal(f.to,"2026-03-18");
  assert.equal(f.educational_level_id,"2");
  assert.equal(f.academic_year_id,"5");
});
test("Un año anterior abre en su último día y uno futuro queda fuera del rango", () => {
  assert.equal(academicScope(year,2,"2027-01-01").last,year.end_date);
  const next=academicScope(year,2,"2025-03-01");
  assert.ok(next.start > next.last);
});
test("Cambiar nivel o año reinicia la vista", () => {
  assert.notEqual(scope.key,academicScope(year,1,scope.last).key);
  assert.notEqual(scope.key,academicScope({...year,id:6},2,scope.last).key);
});
test("Se excluyen las aulas de otros años y niveles antes de elegir grado", () => {
  const r={id:1,year_id:5,level_id:2,grade_id:10,grade:"Primero",section:"A",shift:"mañana"};
  const rows=[r,{...r,id:2,level_id:1,grade_id:11},{...r,id:3,year_id:4}];
  const filtered=inScope(rows,scope);
  assert.deepEqual(filtered,[r]);
  assert.equal(inScope(rows,null).length,3);
  assert.deepEqual([...choices(filtered,5,{...empty,...scope.ids,grade_id:"10"}).grade_section_id.keys()],["1"]);
});
test("Las exportaciones conservan el contexto y omiten paginación", () => {
  const filters=forPeriod(initial(scope.last),scope);
  const params=excelParams(query(filters,3));
  assert.equal(params.academic_year_id,"5");
  assert.equal(params.educational_level_id,"2");
  assert.equal(params.page,undefined);
  assert.equal(updateFilter({...empty,...scope.ids},"grade_id","10").educational_level_id,"2");
});
test("Los perfiles sin selector global mantienen su rango local",()=>{
  const local=initial("2026-03-18");
  assert.deepEqual(forPeriod(local,null),local);
});

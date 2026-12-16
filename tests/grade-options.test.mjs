import test from "node:test";
import assert from "node:assert/strict";
import { gradeOptions } from "../src/features/classrooms/components/grade-options.ts";
import { choices, empty, updateFilter } from "../src/pages/admin/reports/daily.ts";
import { targetFor } from "../src/pages/admin/closures/model.ts";

const rooms = Array.from({length:25}, (_,i) => ({
  id:i+1, grade:{id:1+Math.floor(i/5),name:"Grado "+(1+Math.floor(i/5))},
  section:{name:"ABCDE"[i%5]}, shift:"mañana",
}));
test("25 aulas se distribuyen en cinco grados de cinco secciones", () => {
  const {groups,gradeByRoom}=gradeOptions(rooms);
  assert.equal(groups.size,5);
  assert.deepEqual(groups.get("2").items.map(r=>r.id),["6","7","8","9","10"]);
  assert.equal(gradeByRoom.get("18"),"4");
  assert.equal(gradeOptions([]).groups.size,0);
});
test("El turno distingue aulas con la misma sección", () => {
  const {groups}=gradeOptions([rooms[0],{...rooms[0],id:50,shift:"tarde"}]);
  assert.deepEqual(groups.get("1").items,[{id:"1",label:"A · mañana"},{id:"50",label:"A · tarde"}]);
});
const room={id:12,grade_id:3,grade:"Primero",section:"B",level:"Secundaria",level_id:2,year_id:4,year:"2026",shift:"mañana"};
test("Dos niveles con el mismo grado mantienen opciones independientes",()=>{
  const {groups}=gradeOptions([room,{...room,id:14,grade_id:8,level:"Primaria",detail:"20/30"}]);
  assert.equal(groups.size,2);
  assert.equal(groups.get("8").items[0].label,"B · mañana · 20/30");
});
test("Reportes requieren grado para elegir sección y limpian el aula al cambiar de grado",()=>{
  assert.equal(choices([room],4,empty).grade_section_id.size,0);
  assert.equal(choices([room],4,{...empty,grade_id:"3"}).grade_section_id.get("12"),"B · mañana");
  assert.equal(updateFilter({...empty,grade_id:"3",grade_section_id:"12"},"grade_id","8").grade_section_id,"");
});
test("Un grado incompleto no puede ejecutar un cierre institucional",()=>{
  const date="2026-12-16", data={date,rooms:[room]};
  assert.equal(targetFor(date,"classroom",data),null);
  assert.deepEqual(targetFor(date,"12",data),{date,scope:"classroom",grade_section_id:12});
});

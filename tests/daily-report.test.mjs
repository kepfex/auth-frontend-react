import test from "node:test";
import assert from "node:assert/strict";
import { canVisit } from "../src/router/access.ts";
import {
  empty,
  updateFilter,
  choices,
  hours,
} from "../src/pages/admin/reports/daily.ts";

test("La ruta de asistencia diaria exige ambos permisos de lectura", () => {
  const path = "/admin/reports/daily";
  assert.equal(
    canVisit(path, (p) => p === "reportes.diario"),
    false,
  );
  assert.equal(
    canVisit(path, (p) => p === "reportes.ver"),
    false,
  );
  assert.ok(
    canVisit(path, (p) => ["reportes.ver", "reportes.diario"].includes(p)),
  );
});
test("Se limpian solo los filtros dependientes al cambiar de nivel o turno", () => {
  const all = {
    ...empty,
    academic_year_id: "1",
    educational_level_id: "2",
    grade_id: "3",
    shift: "mañana",
    grade_section_id: "4",
    q: "Ana",
    status: "TJ",
  };
  assert.deepEqual(updateFilter(all, "shift", "tarde"), {
    ...all,
    shift: "tarde",
    grade_section_id: "",
  });
  assert.deepEqual(updateFilter(all, "educational_level_id", "1"), {
    ...empty,
    academic_year_id: "1",
    educational_level_id: "1",
    q: "Ana",
    status: "TJ",
  });
  assert.deepEqual(updateFilter(all, "status", ""), { ...all, status: "" });
});
test("Se listan solo las aulas del año, nivel, grado y turno elegidos", () => {
  const room = {
    id: 1,
    year_id: 1,
    year: "2026",
    level_id: 1,
    level: "Inicial",
    grade_id: 2,
    grade: "3 años",
    section: "A",
    shift: "mañana",
  };
  const rooms = [
    room,
    { ...room, id: 2, year_id: 2 },
    { ...room, id: 3, shift: "tarde" },
    { ...room, id: 4, level_id: 2 },
    { ...room, id: 5, grade_id: 4 },
  ];
  const opts = choices(rooms, 1, {
    ...empty,
    educational_level_id: "1",
    grade_id: "2",
    shift: "mañana",
  });
  assert.deepEqual([...opts.grade_section_id.keys()], ["1"]);
  assert.deepEqual([...opts.shift.keys()], ["mañana", "tarde"]);
});
test("Una segunda entrada conserva su posición incluso si falta la primera", () => {
  const row = {
    events: [
      { type: "entry", id: 1 },
      { type: "exit", id: 2 },
      { type: "entry", id: 3 },
      { type: "exit", id: 4 },
    ],
    marks: [
      { event: 3, type: "entry", time: "13:02:00" },
      { event: 4, type: "exit", time: "16:30:00" },
    ],
  };
  assert.equal(hours(row, "entry"), "— / 13:02");
  assert.equal(hours(row, "exit"), "— / 16:30");
  assert.equal(hours({ events: [], marks: [] }, "entry"), "—");
});

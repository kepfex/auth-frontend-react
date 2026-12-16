import { test } from "node:test";
import assert from "node:assert/strict";
import { attendanceCalendarExceptionFormSchema as schema } from "../src/features/attendance-schedules/types/attendance-calendar-exception.schema.ts";
import { newPair } from "../src/features/attendance-schedules/utils/schedule-editor.ts";

const base = {
  type: "non_working", scope: "institution", grade_section_id: null,
  name: "Feriado", reason: null, date: "2026-12-08", is_active: true,
  schedule_name: "", events: [],
};
const override = { ...base, type: "schedule_override", schedule_name: "Clausura", events: newPair() };

test("Solo un día no lectivo admite alcance institucional", () => {
  assert.equal(schema.safeParse(base).success, true);
  assert.equal(schema.safeParse(override).success, false);
  assert.equal(schema.safeParse({ ...override, scope: "level" }).success, true);
});

test("El horario excepcional por aula exige aula y pares de eventos ordenados", () => {
  const room = { ...override, scope: "classroom", grade_section_id: 5 };
  assert.equal(schema.safeParse(room).success, true);
  assert.equal(schema.safeParse({ ...room, grade_section_id: null }).success, false);
  assert.equal(schema.safeParse({ ...room, events: [] }).success, false);
  assert.equal(schema.safeParse({ ...room, events: newPair("14:00","08:00") }).success, false);
});

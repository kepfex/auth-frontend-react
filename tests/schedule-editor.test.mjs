import { test } from "node:test";
import assert from "node:assert/strict";
import { newPair, copyDays, nextPair, markingWindow } from "../src/features/attendance-schedules/utils/schedule-editor.ts";
import { attendanceScheduleFormSchema } from "../src/features/attendance-schedules/schemas/attendance-schedule.schema.ts";

const week = () => Array.from({length: 7}, (_, i) => ({
  day_of_week: i + 1, enabled: i < 5, events: newPair(),
}));

test("Copia varios bloques sin compartir eventos ni cambiar la identidad del día", () => {
  const days = week();
  days[0].events.push(...newPair("16:00","18:00"));
  const result = copyDays(days, 0, [0, 2, 5]);
  assert.equal(result[5].enabled, true);
  assert.equal(result[5].day_of_week, 6);
  assert.equal(result[5].events.length, 4);
  assert.equal(result[1], days[1]);
  result[5].events[0].expected_time = "07:00";
  assert.equal(days[0].events[0].expected_time, "08:00");
  assert.equal(result[2].events[0].expected_time, "08:00");
  assert.equal(days[5].enabled, false);
  assert.equal(copyDays(days, 6, [0]), days);
});

test("La ventana usa los márgenes de marcación sin sumar la tolerancia", () => {
  const [a,b] = newPair("00:15","23:20");
  assert.equal(markingWindow(a), "23:15 (día anterior) a 01:15");
  assert.equal(markingWindow(b), "22:20 a 00:20 (día siguiente)");
  assert.equal(markingWindow({...a, expected_time:""}), "");
  assert.equal(markingWindow({...a, expected_time:"08:00", window_before_minutes:0}), "08:00 a 09:00");
});

test("Los bloques nuevos son consecutivos y no pasan de 23:59", () => {
  assert.deepEqual(nextPair(newPair()), newPair("16:00","18:00"));
  assert.equal(nextPair(newPair("08:00","23:58")), null);
});

test("La validación localiza un error de orden en un día distinto del actual", () => {
  const days = week();
  days[4].events = newPair("15:00","12:00");
  const result = attendanceScheduleFormSchema.safeParse({name:"Horario", scope:"level", grade_section_id:null,
    valid_from:"2026-03-01", valid_until:"2026-12-20", is_active:true, days});
  assert.equal(result.success,false);
  assert.deepEqual(result.error.issues[0].path,["days",4,"events",1,"expected_time"]);
});

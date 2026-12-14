import test from "node:test";
import assert from "node:assert/strict";
import {
  limaTime,
  manualError,
  manualPayload,
} from "../src/features/assistant/manual.ts";
const date = "2026-12-14";
const now = new Date("2026-12-14T21:30:00Z");
const events = [1, 2, 3, 4].map((sequence) => ({
  id: sequence + 10,
  sequence,
}));
const day = {
  marks: [
    { event_id: 11, time: "07:56" },
    { event_id: 13, time: "13:55" },
  ],
};
const check = (time, evt = events[1]) =>
  manualError(evt, events, day, time, date, now);
test("La hora actual usa Lima aunque el dispositivo use UTC", () => {
  assert.equal(limaTime(now), "16:30");
  assert.equal(limaTime(new Date("2026-12-14T05:04:00Z")), "00:04");
});
test("Se permite completar una salida omitida entre dos entradas", () => {
  assert.equal(check("12:33"), "");
  assert.match(check("07:54"), /posterior/);
  assert.match(check("14:02"), /anterior/);
});
test("Una marca QR o manual existente impide repetir el mismo evento", () => {
  assert.match(check("08:00", events[0]), /ya tiene/);
  assert.match(check("14:02", events[2]), /ya tiene/);
});
test("El diálogo descarta eventos que se retiraron del horario", () => {
  assert.match(check("12:30", { id: 90 }), /horario cambió/);
});
test("La hora debe ser válida y no futura en la fecha de hoy", () => {
  assert.match(check(""), /válida/);
  assert.match(check("25:01"), /válida/);
  assert.match(check("16:31", events[3]), /futura/);
  assert.match(
    manualError(events[1], events, day, "12:30", "2026-12-13", now),
    /fecha cambió/,
  );
});
test("El servidor determina el autor, origen y estado de la marca", () => {
  assert.deepEqual(manualPayload(8, 12, date, "12:33", "  Sin tarjeta  "), {
    enrollment_id: 8,
    attendance_schedule_event_id: 12,
    recorded_at: "2026-12-14 12:33:00",
    observation: "Sin tarjeta",
  });
  assert.equal(manualPayload(8, 12, date, "12:33", "   ").observation, null);
});

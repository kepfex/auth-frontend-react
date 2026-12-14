import test from "node:test";
import assert from "node:assert/strict";
import {
  incidentKey,
  validateEvidence,
  submission,
  localDate,
} from "../src/features/assistant/justifications.ts";

const day = {
  day_id: 17,
  mark_id: null,
  label: "Asistencia parcial",
  blocked: false,
};
const mark = { ...day, mark_id: 23, label: "Tardanza" };
const reason = "Atención médica";

test("Distingue jornada, marcación y fecha local", () => {
  assert.notEqual(incidentKey(day), incidentKey(mark));
  assert.notEqual(incidentKey(mark), incidentKey({ ...mark, mark_id: 24 }));
  assert.equal(localDate("2026-12-11"), "11/12/2026");
});

test("El motivo se valida después de quitar espacios", () => {
  for (const n of [9, 3001])
    assert.ok(validateEvidence(" " + "á".repeat(n) + " ", null));
  for (const n of [10, 3000])
    assert.equal(validateEvidence("á".repeat(n), null), "");
});

test("Comprueba extensión y tamaño del sustento opcional", () => {
  const max = 5 * 1024 * 1024;
  for (const name of ["a.PDF", "a.jpg", "a.jpeg", "a.png"])
    assert.equal(validateEvidence(reason, { name, size: max }), "");
  for (const size of [0, max + 1])
    assert.ok(validateEvidence(reason, { name: "a.pdf", size }));
  assert.ok(validateEvidence(reason, { name: "a.pdf.txt", size: 123 }));
});

test("Envía solo los datos de jornada o marca sin decidir estado ni autor", () => {
  const base = { attendance_day_id: "17", reason };
  assert.deepEqual(
    Object.fromEntries(submission(day, " " + reason + " ", null)),
    base,
  );
  const file = new File(["abc"], "cita.pdf", { type: "application/pdf" });
  assert.deepEqual(Object.fromEntries(submission(mark, reason, file)), {
    ...base,
    attendance_mark_id: "23",
    attachment: file,
  });
});

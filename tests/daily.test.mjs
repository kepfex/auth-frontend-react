import test from "node:test";
import assert from "node:assert/strict";
import {
  classify,
  lateEntry,
  markFor,
} from "../src/features/assistant/daily.ts";

const late = { event_id: 3, type: "entry", time: "14:18", status: "late" };
const first = { event_id: 1, type: "entry", time: "07:56", status: "on_time" };
test("No se deducen faltas de una jornada sin datos", () => {
  assert.equal(classify(undefined, true), "pending");
  assert.equal(classify({ status: "pending", marks: [] }, true), "pending");
  assert.equal(classify({ status: "absent", marks: [] }, true), "absent");
});
test("Un día sin eventos no se cuenta como pendiente", () => {
  assert.equal(classify(undefined, false), "unscheduled");
  assert.equal(
    classify({ status: "pending", marks: [] }, false),
    "unscheduled",
  );
});
test("Una entrada tardía no reemplaza el estado de la jornada", () => {
  for (const status of ["present", "partial"]) {
    const day = { status, marks: [first, late] };
    assert.equal(classify(day, true), status);
    assert.equal(lateEntry(day), true);
  }
});
test("Una salida tardía no cuenta como tardanza de entrada", () => {
  assert.equal(lateEntry({ marks: [first, { ...late, type: "exit" }] }), false);
  assert.equal(lateEntry(undefined), false);
});
test("La doble jornada vincula cada marca por evento incluso si llega desordenada", () => {
  const day = { marks: [late, first] };
  assert.equal(markFor(day, 1).time, "07:56");
  assert.equal(markFor(day, 2), undefined);
  assert.equal(markFor(day, 3).time, "14:18");
});
test("Las marcas pendientes de asociación se distinguen de la falta de datos", () => {
  assert.equal(
    classify(
      { status: "pending", marks: [{ event_id: null, status: "unmatched" }] },
      true,
    ),
    "review",
  );
});

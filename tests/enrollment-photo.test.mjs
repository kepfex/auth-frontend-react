import test from "node:test";
import assert from "node:assert/strict";
import { enrollmentPhotoLink, enrollmentReturnPath } from "../src/features/enrollments/utils/enrollment-photo.ts";

test("Solo abre el editor para una foto pendiente con lectura y edición", () => {
  const info = "/admin/students/32?tab=information";
  assert.equal(enrollmentPhotoLink(32, false, true, true), info + "&photo=1");
  assert.equal(enrollmentPhotoLink(32, true, true, true), info);
  assert.equal(enrollmentPhotoLink(32, undefined, true, true), info);
  assert.equal(enrollmentPhotoLink(32, false, true, false), info);
  assert.equal(enrollmentPhotoLink(32, false, false, true), undefined);
});

test("El regreso conserva los filtros y la página solo dentro de Matrículas", () => {
  const search = "?grade=2&classroom=9&search=Ana+Le%C3%B3n&status=matriculado&photo=without&page=3";
  assert.equal(enrollmentReturnPath(search + "&edit=1"), "/admin/enrollments" + search);
  assert.equal(enrollmentReturnPath(""), "/admin/enrollments");
  assert.equal(enrollmentReturnPath(undefined), undefined);
  assert.equal(enrollmentReturnPath("//other.example"), "/admin/enrollments");
});

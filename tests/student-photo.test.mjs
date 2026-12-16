import assert from "node:assert/strict";
import test from "node:test";
import { photoFilterParam, photoPath, photoProblem, withPhoto } from "../src/features/students/utils/student-photo.ts";

test("La ficha y la miniatura usan las rutas de 7N-C", () => {
  assert.equal(photoPath(42), "/students/42/photo");
  assert.equal(photoPath(42, "thumbnail"), "/students/42/photo/thumbnail");
});
test("La actualización de foto conserva la identidad, el estado y el QR", () => {
  const student = {id: 42, person: {first_names: "Ana"}, qr_status: "active", status: "activo"};
  const info = {has_photo: true, photo_version: "a", photo_updated_at: "2026-12-15T18:00:00Z"};
  const first = withPhoto(student, {...info, id: 11});
  assert.deepEqual(first, {...student, ...info});
  assert.equal(withPhoto(first, {...info, photo_version: "b"}).photo_version, "b");
  assert.equal(first.photo_version, "a");
  assert.equal(withPhoto(undefined, info), undefined);
});
test("Eliminar la imagen limpia la versión y la fecha", () => {
  const reset = {has_photo:false, photo_version:null, photo_updated_at:null};
  assert.deepEqual(withPhoto({id: 1, has_photo: true, photo_version: "x"}, reset), {id:1, ...reset});
});
test("Los avisos distinguen permisos, validación, GD y almacenamiento", () => {
  assert.match(photoProblem(403), /cuenta/);
  assert.equal(photoProblem(422, "", "Imagen inválida"), "Imagen inválida");
  assert.match(photoProblem(503, "Activa PHP GD"), /PHP GD/);
  assert.match(photoProblem(503), /almacenamiento/);
  assert.doesNotMatch(photoProblem(500, "SQLSTATE"), /SQLSTATE/);
});
test("El filtro distingue sin fotografía de todos en la consulta", () => {
  assert.equal(photoFilterParam("all"), undefined);
  assert.equal(photoFilterParam("with"), 1);
  assert.equal(photoFilterParam("without"), 0);
});

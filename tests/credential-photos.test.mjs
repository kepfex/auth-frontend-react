import test from "node:test";
import assert from "node:assert/strict";
import { createIdentity } from "../src/features/credential-print/lib/credentialIdentity.ts";
import { hasCredentialChanged } from "../src/features/credential-print/lib/credentialPrint.ts";
import { buildCredentialsPdf } from "../src/features/credential-print/lib/generateCredentialsPdf.ts";

const student = {
  student_id: 1, enrollment_id: 22, student_status: "activo", student_code: "A2600001",
  full_name: "Ana Prueba", qr: { uuid: "00000000-0000-4000-8000-000000000001", is_active: true },
  has_photo: false, photo_version: null,
};
const identity = await createIdentity({ name: "Colegio de prueba", abbreviation: "CP" });
assert.ok(identity);
const options = {
  identity,
  data: { grade: "Segundo", section: "B", level: "Secundaria" }, academicYearName: "2026",
};

test("Alta, reemplazo y retiro de una foto requieren revisar la selección", () => {
  const photo = { ...student, has_photo: true, photo_version: "v1" };
  assert.equal(hasCredentialChanged(student, photo), true);
  assert.equal(hasCredentialChanged(photo, { ...photo, photo_version: "v2" }), true);
  assert.equal(hasCredentialChanged(photo, student), true);
  assert.equal(hasCredentialChanged(photo, { ...photo }), false);
});

test("Sin foto o sin permiso usa silueta sin descargar archivos y pagina de ocho en ocho", async () => {
  const progress = [];
  const students = Array.from({ length: 9 }, (_, index) => ({
    ...student, student_id: index + 1, has_photo: index % 2 ? false : null,
  }));
  const pdf = await buildCredentialsPdf({ ...options, students, loadPortrait: () => assert.fail(),
    onProgress: count => progress.push(count) });
  assert.equal(pdf.getNumberOfPages(), 2);
  assert.deepEqual(progress, [4, 8, 9]);
});

test("Una descarga fallida interrumpe el PDF e identifica al estudiante", async () => {
  await assert.rejects(buildCredentialsPdf({ ...options,
    students: [{ ...student, has_photo: true, photo_version: "v1" }],
    loadPortrait: async () => { throw new Error("404"); },
  }), /A2600001/);
});

test("El QR inactivo bloquea el PDF antes de consultar retratos", async () => {
  await assert.rejects(buildCredentialsPdf({ ...options,
    students: [{ ...student, qr: { ...student.qr, is_active: false } }],
    loadPortrait: () => assert.fail(),
  }), /QR habilitado/);
});

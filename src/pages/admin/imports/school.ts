const students = ["estudiantes.importar", "estudiantes.crear"];
const guardians = ["apoderados.importar", "apoderados.gestionar"];
const enrollments = ["matriculas.importar", "matriculas.gestionar"];

export const choices = [
  { type: "students", title: "Estudiantes", detail: "Fichas personales, códigos y QR", permissions: students },
  { type: "guardians", title: "Apoderados", detail: "Datos personales y códigos", permissions: guardians },
  { type: "links", title: "Vinculaciones", detail: "Relaciones entre estudiantes y apoderados", permissions: guardians },
  { type: "enrollments", title: "Matrículas", detail: "Estudiantes ya registrados", permissions: enrollments },
  { type: "integral", title: "Carga integral", detail: "Familias y matrículas en dos pasos", permissions: [...students, ...guardians, ...enrollments] },
] as const;

export type Choice = typeof choices[number];
export type Kind = Choice["type"];
export function allowed(can: (p: string) => boolean) {
  return choices.filter(c => can("importaciones.ver") && c.permissions.every(can));
}
export function fileError(file: Pick<File, "name" | "size">) {
  if (!/\.xlsx$/i.test(file.name)) return "Selecciona un libro de Excel con extensión .xlsx.";
  if (!file.size) return "El archivo está vacío.";
  if (file.size > 10 * 1024 ** 2) return "El archivo supera los 10 MB. Divide la carga en varios libros.";
  return "";
}
export type Batch = {
  type: Kind;
  key: string;
  status: "uploaded" | "validating" | "ready" | "importing_family" | "families_imported" |
    "enrolling" | "completed" | "failed" | "needs_review";
  processed: number;
  total: number;
  summary: null | {
    sheets?: Record<string, number>;
    message?: string;
    invalid?: number;
    family?: Record<string, number>;
    enrollments?: { created: number; reused: number };
  };
  issues: null | {
    current_page: number;
    last_page: number;
    data: { sheet: string; row_number: number; errors: string[] }[];
  };
};
export function nextStep(batch: Pick<Batch, "status" | "summary">) {
  const sheets = batch.summary?.sheets;
  if (!sheets) return null;
  if (batch.status === "ready" && (sheets.Estudiantes || sheets.Apoderados || sheets.Vinculaciones))
    return "family";
  if (["ready", "families_imported"].includes(batch.status) && sheets.Matriculas)
    return "enrollments";
  return null;
}
export const working = (s?: string) =>
  ["uploaded", "validating", "importing_family", "enrolling"].includes(s ?? "");

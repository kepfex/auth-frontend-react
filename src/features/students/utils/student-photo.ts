import type { Student, PhotoFilter } from "../types/student.types";
import type { PhotoInfo, PhotoSize } from "../types/student-photo.types";

export function photoPath(id: number, size: PhotoSize = "portrait") {
  return `/students/${id}/photo` + (size === "thumbnail" ? "/thumbnail" : "");
}

export function withPhoto(student: Student | undefined, info: PhotoInfo) {
  if (!student) return undefined;
  return { ...student, has_photo: info.has_photo, photo_version: info.photo_version,
    photo_updated_at: info.photo_updated_at };
}

export function photoProblem(status?: number, message?: string, fieldError?: string) {
  if (status === 403) return "Tu cuenta no puede modificar fotografías.";
  if (status === 422) return fieldError || "Revisa la fotografía.";
  if (status === 503) return message?.includes("GD")
    ? "El servidor necesita PHP GD para guardar fotografías. Comunícalo a Administración."
    : "No se pudo guardar la fotografía. Revisa el almacenamiento del servidor.";
  return "No se pudo confirmar el cambio de fotografía. Comprueba la conexión y vuelve a intentarlo.";
}

export function photoFilterParam(filter: PhotoFilter) {
  if (filter === "all") return undefined;
  return filter === "with" ? 1 : 0;
}

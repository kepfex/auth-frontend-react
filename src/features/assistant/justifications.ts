export type Incident = {
  day_id: number;
  mark_id: number | null;
  label: string;
  blocked: boolean;
};
export type Justification = {
  id: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
  status_label: string;
  attendance_day: { date: string; status_label: string };
  attendance_mark?: { status: string; recorded_at: string };
  attachment: { exists: boolean; name: string | null };
  submitted_by?: { username: string | null };
  reviewed_by?: { username: string | null };
  reviewed_at: string | null;
  review_comment: string | null;
  created_at: string;
};
export function incidentKey(item: Incident) {
  return item.day_id + "-" + (item.mark_id ?? "day");
}
export function validateEvidence(
  reason: string,
  file: Pick<File, "name" | "size"> | null,
) {
  const n = Array.from(reason.trim()).length;
  if (n < 10 || n > 3000)
    return "El motivo debe tener entre 10 y 3000 caracteres.";
  if (file && !/\.(pdf|jpe?g|png)$/i.test(file.name))
    return "Selecciona un archivo PDF, JPG o PNG.";
  if (file && (file.size < 1 || file.size > 5 * 1024 * 1024))
    return "El archivo debe tener contenido y pesar como máximo 5 MB.";
  return "";
}
export function submission(item: Incident, reason: string, file: File | null) {
  const data = new FormData();
  data.set("attendance_day_id", String(item.day_id));
  if (item.mark_id !== null)
    data.set("attendance_mark_id", String(item.mark_id));
  data.set("reason", reason.trim());
  if (file) data.set("attachment", file);
  return data;
}
export function localDate(value: string) {
  return value.split("-").reverse().join("/");
}
export function limaStamp(value: string) {
  return new Date(value).toLocaleString("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  });
}

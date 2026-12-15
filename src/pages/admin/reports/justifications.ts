import type { Room } from "./daily";
export const statuses = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
};
type Status = keyof typeof statuses;
export type Entry = {
  id: number;
  student_id: number;
  student_code: string;
  name: string;
  date: string;
  room_id: number;
  status: Status;
  incident: string | null;
  target: "day" | "mark";
  time: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  closed: boolean;
};
export type Report = {
  rooms: Room[];
  scope: string;
  from: string;
  to: string;
  year_id: number | null;
  result: null | {
    items: Entry[];
    total: number;
    counts: Record<Status, number>;
    page: number;
    last_page: number;
  };
};
export function initial(today: string) {
  return {
    from: today.slice(0, 8) + "01",
    to: today,
    q: "",
    academic_year_id: "",
    educational_level_id: "",
    grade_id: "",
    shift: "",
    grade_section_id: "",
    status: "",
    target: "",
  };
}
const labels: Record<string, string> = {
  late: "Tardanza",
  early: "Salida anticipada",
  absent: "Falta",
  partial: "Asistencia parcial",
  present: "Asistencia completa",
  pending: "Jornada pendiente",
  on_time: "A tiempo",
  unmatched: "Sin coincidencia",
};
export function incident(entry: Pick<Entry, "incident" | "target" | "time">) {
  const label =
    labels[entry.incident ?? ""] ??
    (entry.target === "day" ? "Jornada" : "Marcación");
  return entry.target === "mark" && entry.time
    ? label + " · " + entry.time
    : label;
}
export function stamp(value: string | null) {
  if (!value) return "Sin registro";
  const [date, time] = value.split(/[ T]/);
  return (
    date.split("-").reverse().join("/") + (time ? " · " + time.slice(0, 5) : "")
  );
}

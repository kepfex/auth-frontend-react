import type { Room, Row, Metrics } from "./daily";
export type Identity = { id: number; student_code: string; name: string };
export type Day = Omit<Row, "name" | "student_code" | "room_id"> & {
  date: string;
  room: Pick<Room, "id" | "grade" | "section" | "level" | "shift">;
  justifications: { status: string; target: string }[] | null;
  changes:
    | {
        event: string;
        before: string;
        after: string;
        at: string;
        old_time: string | null;
        new_time: string;
      }[]
    | null;
};
export type Profile = Identity & {
  enrollment_id: number;
  enrolled_on: string | null;
  status: string | null;
  photo: string | null;
  days: Day[];
  metrics: Metrics;
};
export type Data = {
  years: { id: number; name: string }[];
  year_id: number | null;
  scope: string;
  matches: Identity[];
  more?: boolean;
  profile: Profile | null;
};
export const names: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  present: "Presente",
  partial: "Parcial",
  absent: "Ausente",
};
export const monthName = (s: string) =>
  new Date(s + "-01T12:00:00Z").toLocaleDateString("es-PE", {
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
  });
export const initials = (name: string) =>
  name
    .split(",")
    .reverse()
    .map((p) => p.trim()[0])
    .join("")
    .toUpperCase();
export const incident = (d: Day) =>
  ["F", "FJ", "P", "PJ", "REV"].includes(d.code) || d.incidents.length > 0;
export function calendar(month: string, days: Day[]) {
  const offset = (new Date(month + "-01T12:00:00Z").getUTCDay() + 6) % 7;
  const index = new Map(days.map((d) => [d.date, d]));
  const [y, m] = month.split("-").map(Number);
  return {
    offset,
    slots: Array.from(
      { length: new Date(Date.UTC(y, m, 0)).getUTCDate() },
      (_, i) => index.get(month + "-" + String(i + 1).padStart(2, "0")),
    ),
  };
}

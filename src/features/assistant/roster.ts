import type { AttendanceSchedule } from "../attendance-schedules/types/attendance-schedule.types";
import type { Classroom } from "../classrooms/types/classroom.types";

export type Room = Pick<
  Classroom,
  "id" | "grade" | "section" | "shift" | "academic_year"
>;
export interface Pupil {
  enrollment_id: number;
  student_id: number;
  student_code: string;
  first_names: string;
  paternal_surname: string;
  maternal_surname: string | null;
}
export interface Roster {
  date?: string;
  weekday?: number;
  schedule_reason?: string | null;
  attendance?: import("./daily").Day[] | null;
  data: Pupil[];
  schedule: AttendanceSchedule | null;
}

export function roomName(room: Room) {
  return [room.grade.name, room.section.name].join(" ");
}
export function surname(p: Pupil) {
  return [p.paternal_surname, p.maternal_surname].filter(Boolean).join(" ");
}
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function filterRoster(list: Pupil[], term: string) {
  const tokens = normalize(term.trim()).split(/\s+/);
  return list
    .filter((p) => {
      const text = normalize(
        [surname(p), p.first_names, p.student_code].join(" "),
      );
      return tokens.every((word) => text.includes(word));
    })
    .sort((a, b) =>
      (surname(a) + " " + a.first_names).localeCompare(
        surname(b) + " " + b.first_names,
        "es",
      ),
    );
}

// La jornada institucional usa la hora de Lima aunque el dispositivo esté en otra zona.
export function schoolDate(now: Date) {
  const timeZone = "America/Lima";
  const iso = now.toLocaleDateString("sv-SE", { timeZone });
  const weekday = new Date(iso + "T00:00:00Z").getUTCDay() || 7;
  const label = now.toLocaleDateString("es-PE", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return { iso, weekday, label };
}
export function todayEvents(
  schedule: AttendanceSchedule | null,
  weekday: number,
) {
  return (schedule?.events ?? [])
    .filter((e) => e.day_of_week === weekday)
    .sort((a, b) => a.sequence - b.sequence);
}

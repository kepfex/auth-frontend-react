import type { Room } from "./daily";
export const labels = {
  streak: "Faltas consecutivas",
  late: "Tardanzas",
  presence: "Baja presencia",
};
export type Flag = keyof typeof labels;
type Limits = Record<Flag | "min_days", number>;
export type Student = {
  student_id: number;
  student_code: string;
  name: string;
  room_id: number;
  closed: number;
  last_closed: string;
  pending: number;
  review: number;
  present: number;
  justified: number;
  late: number;
  streak: number;
  presence: number;
  start: string | null;
  end: string | null;
  flags: Flag[];
  events: { date: string; room_id: number; code: string; late: number }[];
};
export type Report = {
  rooms: Room[];
  scope: string;
  from: string;
  to: string;
  year_id: number | null;
  result: null | {
    total: number;
    evaluated: number;
    limits: Limits;
    counts: Record<Flag, number>;
    items: Student[];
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
    criterion: "",
    streak: "3",
    late: "3",
    presence: "85",
    min_days: "5",
  };
}
export function reasons(s: Student, l: Limits) {
  const texts = {
    streak:
      s.streak +
      " faltas consecutivas sin justificar (mínimo " +
      l.streak +
      ")",
    late: s.late + " tardanzas sin justificar (mínimo " + l.late + ")",
    presence:
      s.presence +
      " % de presencia, por debajo del " +
      l.presence +
      " % en " +
      s.closed +
      " jornadas cerradas",
  };
  return s.flags.map((f) => texts[f]);
}
export function evidence(e: Student["events"][number]) {
  return [
    e.code === "FJ"
      ? "Falta justificada"
      : e.code === "F"
        ? "Falta sin justificar"
        : "",
    e.late === 1
      ? "1 tardanza sin justificar"
      : e.late > 1
        ? e.late + " tardanzas sin justificar"
        : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

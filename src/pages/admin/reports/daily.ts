export type Room = {
  id: number;
  year_id: number;
  year: string;
  level_id: number;
  level: string;
  grade_id: number;
  grade: string;
  section: string;
  shift: string;
};
type Kind = "entry" | "exit";
export type Mark = {
  event: number | null;
  type: Kind;
  time: string;
  source: string;
  status: string;
  minutes: number | null;
  justified: boolean;
};
export type Row = {
  student_code: string;
  name: string;
  room_id: number;
  closed: boolean;
  code: string;
  review: string | null;
  incidents: string[];
  corrections: number;
  marks: Mark[];
  events: { id: number; type: Kind; expected: string }[];
};
export type Metrics = {
  complete: number;
  partial: number;
  absent: number;
  pending: number;
  closed: number;
  review_count: number;
  percentages: { presence: number | null };
  incidents: { T: number; TJ: number; SA: number };
  days: { FJ: number; PJ: number; NM: number; NL: number };
};
export type Report = {
  rooms: Room[];
  year_id: number | null;
  scope: string;
  date: string;
  result: null | {
    metrics: Metrics;
    items: Row[];
    page: number;
    last_page: number;
    total: number;
  };
};
export const labels: Record<string, string> = {
  A: "Presente",
  P: "Parcial",
  PJ: "Parcial justificada",
  F: "Ausente",
  FJ: "Falta justificada",
  PE: "Pendiente",
  REV: "Por revisar",
  T: "Tardanza",
  TJ: "Tardanza justificada",
  SA: "Salida anticipada",
  NL: "Día no lectivo",
  NM: "Sin matrícula vigente",
};
export const empty = {
  academic_year_id: "",
  educational_level_id: "",
  grade_id: "",
  shift: "",
  grade_section_id: "",
  status: "",
  q: "",
};
export type Filters = typeof empty;
export function updateFilter(
  filters: Filters,
  key: keyof Filters,
  value: string,
) {
  const next = { ...filters, [key]: value };
  if (key === "academic_year_id") next.educational_level_id = "";
  if (["academic_year_id", "educational_level_id"].includes(key))
    next.grade_id = "";
  if (["academic_year_id", "educational_level_id", "grade_id"].includes(key))
    next.shift = "";
  if (!["status", "q", "grade_section_id"].includes(key))
    next.grade_section_id = "";
  return next;
}
export const roomName = (room: Pick<Room, "grade" | "section">) => room.grade + " " + room.section;
export function choices(rooms: Room[], year: number | null, f: Filters) {
  const inYear = rooms.filter(
    (r) => r.year_id === Number(f.academic_year_id || year),
  );
  const inLevel = inYear.filter(
    (r) =>
      !f.educational_level_id || r.level_id === Number(f.educational_level_id),
  );
  const inGrade = inLevel.filter(
    (r) => !f.grade_id || r.grade_id === Number(f.grade_id),
  );
  const inShift = inGrade.filter((r) => !f.shift || r.shift === f.shift);
  return {
    academic_year_id: new Map(rooms.map((r) => [String(r.year_id), r.year])),
    educational_level_id: new Map(
      inYear.map((r) => [String(r.level_id), r.level]),
    ),
    grade_id: new Map(
      inLevel.map((r) => [
        String(r.grade_id),
        r.grade + (f.educational_level_id ? "" : " · " + r.level),
      ]),
    ),
    shift: new Map(inGrade.map((r) => [r.shift, r.shift])),
    grade_section_id: new Map(
      inShift.map((r) => [
        String(r.id),
        roomName(r) + " · " + r.level + " · " + r.shift,
      ]),
    ),
  };
}
export function hours(row: Row, kind: Kind) {
  const events = row.events.filter((e) => e.type === kind);
  const marks = row.marks.filter((m) => m.type === kind);
  const times = events.map(
    (e) => marks.find((m) => m.event === e.id)?.time.slice(0, 5) ?? "—",
  );
  return (
    [
      ...times,
      ...marks
        .filter((m) => !events.some((e) => e.id === m.event))
        .map((m) => m.time.slice(0, 5)),
    ].join(" / ") || "—"
  );
}

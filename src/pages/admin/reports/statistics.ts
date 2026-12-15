import type { Room, Metrics } from "./daily";
export type Numbers = {
  closed: number;
  complete: number;
  partial: number;
  absent: number;
  pending: number;
  review: number;
  late: number;
  early: number;
  justifiedAbsences: number;
  justifiedLate: number;
};
export type Group = { id: string; name: string; n: Numbers };
export type Report = {
  from: string;
  to: string;
  year_id: number | null;
  rooms: Room[];
  result: null | {
    metrics: Metrics;
    classrooms: { grade_section_id: number; metrics: Metrics }[];
    timeline: { date: string; metrics: Metrics }[];
  };
};
export const dimensions = {
  level: "Nivel",
  grade: "Grado",
  room: "Aula",
  shift: "Turno",
};
export type Dimension = keyof typeof dimensions;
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
  };
}
export function counts(m: Metrics): Numbers {
  return {
    closed: m.closed,
    complete: m.complete,
    partial: m.partial,
    absent: m.absent,
    pending: m.pending,
    review: m.review_count,
    late: m.incidents.T + m.incidents.TJ,
    early: m.incidents.SA,
    justifiedAbsences: m.days.FJ,
    justifiedLate: m.incidents.TJ,
  };
}
export function presence(n: Numbers) {
  return n.closed ? (100 * (n.complete + n.partial)) / n.closed : null;
}
export function percent(value: number | null) {
  return value === null
    ? "Sin cierre"
    : value.toLocaleString("es-PE", { maximumFractionDigits: 2 }) + " %";
}
export function groups(data: Report, dimension: Dimension) {
  const rooms = new Map(data.rooms.map((r) => [r.id, r]));
  const result = new Map<string, Group>();
  for (const row of data.result?.classrooms ?? []) {
    const r = rooms.get(row.grade_section_id);
    if (!r) continue;
    const n = counts(row.metrics);
    if (!n.closed && !n.pending && !n.review) continue;
    const grade = r.level + " · " + r.grade;
    const [id, name] = {
      level: [String(r.level_id), r.level],
      grade: [String(r.grade_id), grade],
      room: [String(r.id), grade + " " + r.section + " · " + r.shift],
      shift: [r.shift, r.shift],
    }[dimension];
    const found = result.get(id);
    if (!found) result.set(id, { id, name, n });
    else
      for (const k of Object.keys(n) as (keyof Numbers)[]) found.n[k] += n[k];
  }
  return [...result.values()].sort(
    (a, b) =>
      (presence(b.n) ?? -1) - (presence(a.n) ?? -1) ||
      a.name.localeCompare(b.name, "es", { numeric: true }),
  );
}

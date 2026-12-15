import type { Room, Metrics } from "./daily";
type Totals = Metrics & {
  days: Record<string, number>;
  percentages: { complete: number | null };
};
export type Cell = { code: string; incidents: string[] };
export type Pupil = {
  enrollment_id: number;
  student_code: string;
  name: string;
  cells: Record<string, Cell>;
  metrics: Totals;
};
export type Column = {
  date: string;
  holiday: string | null;
  non_working: boolean;
  metrics: Totals;
};
export type Matrix = { columns: Column[]; students: Pupil[]; metrics: Totals };
export type Monthly = {
  month: string;
  rooms: Room[];
  scope: string;
  matrix?: Matrix;
};
export function symbol(cell: Cell) {
  const combined = [...new Set(cell.incidents)];
  if (!combined.length) return cell.code;
  if (cell.code === "A") return combined.join("+");
  return [cell.code, ...combined].join("+");
}
export function percent(n: number | null) {
  return n === null
    ? "—"
    : n.toLocaleString("es-PE", { maximumFractionDigits: 2 }) + " %";
}
export function day(date: string) {
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  return {
    number: date.slice(-2),
    weekday: ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"][weekday],
    weekend: weekday === 0 || weekday === 6,
  };
}
export const totals = [
  "A",
  "P",
  "PJ",
  "F",
  "FJ",
  "PE",
  "T",
  "TJ",
  "SA",
  "REV",
  "Presencia",
];
export function values(m: Totals) {
  return [
    m.complete,
    m.days.P,
    m.days.PJ,
    m.days.F,
    m.days.FJ,
    m.pending,
    m.incidents.T,
    m.incidents.TJ,
    m.incidents.SA,
    m.review_count,
    percent(m.percentages.presence),
  ];
}

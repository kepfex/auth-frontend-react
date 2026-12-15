import type { Room } from "./daily";
export type Code = "T" | "TJ" | "F" | "FJ";
type Counts = Record<Code, number>;
export type Pupil = Counts & {
  student_id: number;
  student_code: string;
  name: string;
  total: number;
  events: { date: string; room_id: number; code: Code }[];
};
export type Data = {
  scope: string;
  year_id: number | null;
  rooms: Room[];
  from: string;
  to: string;
  result: null | {
    total: number;
    totals: Counts;
    pending: number;
    review: number;
    items: Pupil[];
    page: number;
    last_page: number;
  };
};
export function initial(today: string) {
  return {
    from: today.slice(0, 8) + "01",
    to: today,
    kind: "",
    justified: "",
    minimum: "1",
    q: "",
    academic_year_id: "",
    educational_level_id: "",
    grade_id: "",
    shift: "",
    grade_section_id: "",
  };
}
export type Criteria = ReturnType<typeof initial>;
export function query(f: Record<string, string>, page: number) {
  return {
    ...Object.fromEntries(
      Object.entries(f)
        .map(([k, v]) => [k, v.trim()])
        .filter(([, v]) => v !== ""),
    ),
    page,
  };
}
export function validPeriod(from: string, to: string, today: string) {
  return (
    !!from &&
    !!to &&
    from <= to &&
    to <= today &&
    Date.parse(to) - Date.parse(from) <= 92 * 86400000
  );
}
export function summary(c: Counts) {
  return {
    late: c.T + c.TJ,
    absent: c.F + c.FJ,
    unjustified: c.F + c.T,
    justified: c.FJ + c.TJ,
  };
}

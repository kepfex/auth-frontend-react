export interface Mark {
  id: number;
  event_id: number | null;
  type: "entry" | "exit";
  time: string;
  status: "late" | "early" | "on_time" | "unmatched";
  status_label: string;
  source: string;
}
export interface Day {
  enrollment_id: number;
  status: "present" | "partial" | "pending" | "absent";
  marks: Mark[];
}
export const states = {
  present: "Completa",
  partial: "Parcial",
  pending: "Sin marcación",
  absent: "Ausente",
  unscheduled: "Sin horario",
  review: "Por revisar",
};
export type State = keyof typeof states;
export function classify(day: Day | undefined, scheduled: boolean): State {
  if (day && day.status !== "pending") return day.status;
  if (day?.marks.length) return "review";
  return scheduled ? "pending" : "unscheduled";
}
export function lateEntry(day?: Day) {
  return !!day?.marks.some((m) => m.type === "entry" && m.status === "late");
}
export function markFor(day: Day | undefined, id: number) {
  return day?.marks.find((m) => m.event_id === id);
}

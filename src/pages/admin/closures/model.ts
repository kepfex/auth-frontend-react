export type Counts = {
  present: number;
  partial: number;
  absent: number;
  pending: number;
};
export type Overview = {
  date: string;
  counts: Counts;
  rooms: { id: number; name: string; counts: Counts; grade_id: number; grade: string; level: string; section: string; shift: string }[];
};
export type Target =
  | { date: string; scope: "classroom"; grade_section_id: number }
  | { date: string; scope: "institution" };
export type Totals = {
  attendance_date: string;
  total_enrollments: number;
  present_count: number;
  partial_count: number;
  absent_count: number;
  skipped_count: number;
  review_count: number;
  failed_count: number;
};
export type Preview = Totals & {
  would_close_count: number;
  skipped_by_reason?: Record<string, number>;
  failed_ids?: number[];
  issues?: Record<string, string>;
};
export type Run = Totals & {
  id: number;
  source: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  duration_ms: number | null;
  closed_count: number;
  executed_by: { name: string } | null;
  classroom: { grade: string; section: string; shift: string } | null;
  error_code?: string | null;
};
export type Item = {
  id: number;
  enrollment_id: number;
  grade_section_id: number;
  outcome: string;
  reason: string | null;
  requires_review: boolean;
};
export const states: Record<string, string> = {
  completed: "Completado",
  completed_with_errors: "Con errores",
  running: "En curso",
  failed: "Fallido",
};
export const origins: Record<string, string> = {
  automatic: "Automático",
  manual: "Manual",
  console: "Consola",
};
export const outcomes: Record<string, string> = {
  present: "Presente",
  partial: "Parcial",
  absent: "Ausente",
  skipped: "Omitida",
  failed: "Fallida",
};
const reasons: Record<string, string> = {
  before_enrollment: "Fecha anterior a la matrícula",
  non_working_day: "Día no lectivo",
  already_closed: "Jornada ya cerrada",
  no_events: "Día sin eventos",
  waiting: "Horario de marcación o margen vigente",
  no_schedule: "Sin horario",
  enrollment_review: "Revisar vigencia de matrícula",
  student_review: "Revisar estudiante",
  classroom_review: "Revisar aula",
  marks_review: "Revisar marcaciones",
  invalid_margin: "Margen inválido",
  schedule_conflict: "Conflicto de horarios",
  invalid_override: "Horario especial inválido",
  invalid_events: "Revisar eventos del horario",
  inactive_override_schedule: "Horario especial inactivo",
  enrollment_changed: "Matrícula modificada",
  enrollment_failed: "Error al procesar la matrícula",
  automatic_timeout: "Ejecución sin actividad",
  run_interrupted: "Ejecución interrumpida",
};
export const reason = (code: string) => reasons[code] ?? code;
export const formatDate = (iso: string) => iso.split("-").reverse().join("/");
export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
export function targetFor(
  date: string,
  room: string,
  overview?: Overview,
): Target | null {
  if (!date || overview?.date !== date) return null;
  if (room === "all") return { date, scope: "institution" };
  const selected = overview.rooms.find((r) => String(r.id) === room);
  return selected
    ? { date, scope: "classroom", grade_section_id: selected.id }
    : null;
}
export function itemParams(filter: string) {
  if (filter === "review") return { requires_review: 1 };
  return filter ? { outcome: filter } : {};
}
export function executable(data: Preview, allowed: boolean) {
  return allowed && data.would_close_count > 0 && data.failed_count === 0;
}
export function place(run: Run) {
  const r = run.classroom;
  return r
    ? r.grade + " " + r.section + " · " + r.shift
    : "Toda la institución";
}
export const opts = { retry: false, gcTime: 0 } as const;

export type CorrectionEvent = {
  id: number;
  label: string;
  start: string;
  end: string;
  time: string | null;
  source: string | null;
};
export type CorrectionDay = {
  student: string;
  date: string;
  original: string;
  status: string;
  version: number;
  blocked: boolean;
  events: CorrectionEvent[];
  history: {
    id: number;
    actor: string;
    reason: string;
    at: string;
    event: string;
    old_time: string | null;
    new_time: string;
    before: string;
    after: string;
  }[];
};
export function projectedStatus(events: CorrectionEvent[], id: number) {
  return events.every((e) => e.time || e.id === id) ? "present" : "partial";
}
export function canCorrect(outcome: string, can: (key: string) => boolean) {
  return (
    ["absent", "present", "partial"].includes(outcome) &&
    [
      "cierres.ver",
      "cierres.ver_errores",
      "cierres.reprocesar",
      "asistencia.ver",
    ].every(can)
  );
}

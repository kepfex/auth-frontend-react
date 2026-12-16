import type { AttendanceScanResponse, AttendanceMarkStatus } from "../types/attendance-scan.types";

export const statusStyles = {
  on_time: "bg-emerald-100 text-emerald-950",
  late: "bg-amber-100 text-amber-950",
  early: "bg-violet-100 text-violet-950",
  unmatched: "bg-slate-200 text-slate-950",
} satisfies Record<AttendanceMarkStatus, string>;

export function scanKind(result: AttendanceScanResponse) {
  if (result.result === "accepted") return "accepted";
  if (result.result === "duplicate") return "duplicate";
  if (result.result === "invalid") return "invalid";
  switch (result.reason) {
    case "inactive_card": return "inactive";
    case "outside_window": return "window";
    case "no_events_today":
    case "no_schedule":
    case "inactive_override_schedule":
    case "non_working_day": return "schedule";
    case "no_grade_section":
    case "no_active_enrollment":
    case "ambiguous_enrollment": return "enrollment";
    default: return "rejected";
  }
}

export function scanTone(result: AttendanceScanResponse) {
  if (result.result === "duplicate") return "warning";
  if (!result.accepted) return "error";
  return result.attendance?.status === "on_time" ? "success" : "warning";
}

export function difference(minutes: number | null) {
  if (minutes == null) return "—";
  if (minutes === 0) return "0 min";
  return Math.abs(minutes) + (minutes < 0 ? " min antes" : " min después");
}

const lima = new Intl.DateTimeFormat("es-PE", {
  hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Lima",
});
export function kioskTime(iso: string) {
  const value = Date.parse(iso);
  return Number.isFinite(value) ? lima.format(value) : "—";
}

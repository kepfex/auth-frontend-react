import type { Day } from "./daily";
import type { AttendanceScheduleEvent as Event } from "../attendance-schedules/types/attendance-schedule.types";

export function limaTime(now: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
}
export function manualError(
  event: Event,
  events: Event[],
  day: Day | undefined,
  time: string,
  date: string,
  now: Date,
) {
  if (!events.some((e) => e.id === event.id))
    return "El horario cambió. Vuelve a consultar las marcaciones.";
  if (day?.marks.some((m) => m.event_id === event.id))
    return "Este evento ya tiene una marcación. Vuelve al detalle para consultarla.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return "Ingresa una hora válida.";
  const today = now.toLocaleDateString("sv-SE", { timeZone: "America/Lima" });
  if (date !== today)
    return "La fecha cambió. Actualiza Mis aulas antes de registrar.";
  if (time > limaTime(now)) return "La hora de marcación no puede ser futura.";
  for (const mark of day?.marks ?? []) {
    const other = events.find((e) => e.id === mark.event_id);
    if (!other) continue;
    if (other.sequence < event.sequence && time <= mark.time)
      return "Ingresa una hora posterior a las " + mark.time + ".";
    if (other.sequence > event.sequence && time > mark.time)
      return "Ingresa una hora anterior a las " + mark.time + ".";
  }
  return "";
}
export function manualPayload(
  enrollment: number,
  event: number,
  date: string,
  time: string,
  note: string,
) {
  return {
    enrollment_id: enrollment,
    attendance_schedule_event_id: event,
    recorded_at: date + " " + time + ":00",
    observation: note.trim() || null,
  };
}

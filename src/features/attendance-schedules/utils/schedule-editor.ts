import type { AttendanceScheduleFormValues } from "../schemas/attendance-schedule.schema";

type Day = AttendanceScheduleFormValues["days"][number];
export type Events = Day["events"];

export function newPair(entry = "08:00", exit = "15:00"): Events {
  return [
    { event_type: "entry", expected_time: entry, tolerance_minutes: 10, window_before_minutes: 60, window_after_minutes: 60 },
    { event_type: "exit", expected_time: exit, tolerance_minutes: 0, window_before_minutes: 60, window_after_minutes: 60 },
  ];
}

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function clock(value: number) {
  const n = (value + 1440) % 1440;
  return [Math.floor(n / 60), n % 60].map(part => String(part).padStart(2, "0")).join(":");
}

export function markingWindow(event: Events[number]) {
  const time = minutes(event.expected_time);
  const before = event.window_before_minutes;
  const after = event.window_after_minutes;
  if (!Number.isFinite(time) || ![before, after].every(n => Number.isInteger(n) && n >= 0 && n <= 360)) return "";
  const start = time - before;
  const end = time + after;
  return clock(start) + (start < 0 ? " (día anterior)" : "") + " a " +
    clock(end) + (end >= 1440 ? " (día siguiente)" : "");
}

export function nextPair(events: Events) {
  const last = minutes(events.at(-1)?.expected_time ?? "");
  if (!Number.isFinite(last) || last > 1437) return null;
  return newPair(clock(Math.min(last + 60, 1438)), clock(Math.min(last + 180, 1439)));
}

export function copyDays(days: Day[], source: number, targets: number[]) {
  const day = days[source];
  if (!day?.enabled) return days;
  return days.map((item, index) => index !== source && targets.includes(index)
    ? { ...item, enabled: true, events: day.events.map(event => ({ ...event })) }
    : item);
}

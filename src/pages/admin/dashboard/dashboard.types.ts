export type AttendanceMetrics = {
  school_days: number;
  closed: number;
  pending: number;
  complete: number;
  partial: number;
  absent: number;
  days: Record<string, number>;
  incidents: { T: number; TJ: number; SA: number };
  justified_early_exits: number;
  review_count: number;
  review_reasons: Record<string, number>;
  percentages: {
    complete: number | null;
    presence: number | null;
    absence: number | null;
  };
};

export type DashboardTimelineItem = {
  date: string;
  metrics: AttendanceMetrics;
};

export type DashboardAttendanceResponse = {
  rooms: {
    id: number;
    year_id: number;
    year: string;
    level_id: number;
    level: string;
    grade_id: number;
    grade: string;
    section: string;
    shift: string;
  }[];
  year_id: number | null;
  scope: "institution" | "assigned";
  from: string;
  to: string;
  result: null | {
    metrics: AttendanceMetrics;
    classrooms: { grade_section_id: number; metrics: AttendanceMetrics }[];
    timeline: DashboardTimelineItem[];
  };
};

export function sumMetrics(items: DashboardTimelineItem[]): AttendanceMetrics | null {
  if (!items.length) return null;
  const total: AttendanceMetrics = {
    school_days: 0, closed: 0, pending: 0, complete: 0, partial: 0, absent: 0,
    days: {}, incidents: { T: 0, TJ: 0, SA: 0 }, justified_early_exits: 0,
    review_count: 0, review_reasons: {}, percentages: { complete: null, presence: null, absence: null },
  };
  for (const { metrics } of items) {
    total.school_days += metrics.school_days;
    total.closed += metrics.closed;
    total.pending += metrics.pending;
    total.complete += metrics.complete;
    total.partial += metrics.partial;
    total.absent += metrics.absent;
    total.review_count += metrics.review_count;
    total.justified_early_exits += metrics.justified_early_exits;
    for (const [key, value] of Object.entries(metrics.days)) total.days[key] = (total.days[key] ?? 0) + value;
    for (const key of ["T", "TJ", "SA"] as const) total.incidents[key] += metrics.incidents[key] ?? 0;
    for (const [key, value] of Object.entries(metrics.review_reasons)) total.review_reasons[key] = (total.review_reasons[key] ?? 0) + value;
  }
  const present = total.complete + total.partial;
  total.percentages = {
    complete: total.closed ? (100 * total.complete) / total.closed : null,
    presence: total.closed ? (100 * present) / total.closed : null,
    absence: total.closed ? (100 * total.absent) / total.closed : null,
  };
  return total;
}

export function presencePercent(metrics: AttendanceMetrics | null | undefined) {
  if (!metrics?.closed) return null;
  return (100 * (metrics.complete + metrics.partial)) / metrics.closed;
}

export function formatPercent(value: number | null) {
  return value === null ? "Sin cierre" : value.toLocaleString("es-PE", { maximumFractionDigits: 1 }) + " %";
}

export function shortDate(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("es-PE", { weekday: "short", day: "2-digit" });
}

export function groupTimelineByWeek(items: DashboardTimelineItem[]) {
  const weeks = new Map<string, DashboardTimelineItem[]>();
  for (const item of items) {
    const date = new Date(item.date + "T12:00:00");
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    const monday = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
    weeks.set(monday, [...(weeks.get(monday) ?? []), item]);
  }
  return [...weeks.entries()].map(([start, days], index) => ({
    label: "Sem. " + (index + 1),
    range: shortDate(start),
    metrics: sumMetrics(days),
  }));
}

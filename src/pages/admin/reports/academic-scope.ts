type Year = { id: number; start_date: string; end_date: string };
export function academicScope(year: Year, level: number, today: string) {
  const start = year.start_date.slice(0, 10);
  const end = year.end_date.slice(0, 10);
  const last = end < today ? end : today;
  return {
    start, last,
    key: [year.id, level, start, last].join(":"),
    ids: { academic_year_id: String(year.id), educational_level_id: String(level) },
  };
}
export type Scope = ReturnType<typeof academicScope> | null;

export function forPeriod<T extends { from: string; to: string }>(defaults: T, scope: Scope) {
  if (!scope) return defaults;
  return { ...defaults, ...scope.ids, from: defaults.from < scope.start ? scope.start : defaults.from };
}

export function reportFields<T extends Record<string,string>>(fields: T, scope: Scope) {
  return (Object.keys(fields) as (keyof T)[]).filter(
    key => !scope || (key !== "educational_level_id" && key !== "academic_year_id"),
  );
}

export function inScope<T extends { year_id: number; level_id: number }>(rooms: T[], scope: Scope) {
  if (!scope) return rooms;
  return rooms.filter(r => r.year_id === Number(scope.ids.academic_year_id) &&
    r.level_id === Number(scope.ids.educational_level_id));
}

export type Candidate = { id: number; code: string; name: string };
export function selectGroup(
  selected: Candidate[],
  rows: Candidate[],
  add: boolean,
) {
  const result = new Map(selected.map((s) => [s.id, s]));
  for (const s of rows) {
    if (add) result.set(s.id, s);
    else result.delete(s.id);
  }
  return [...result.values()];
}
export function conflicts(
  errors: Record<string, string[]>,
  selected: Candidate[],
) {
  return Object.keys(errors).flatMap((key) => {
    const match = /^student_ids\.(\d+)$/.exec(key);
    const row = match ? selected[Number(match[1])] : null;
    return row ? [row.id] : [];
  });
}

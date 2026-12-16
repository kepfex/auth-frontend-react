type Base = { id: number; shift: string };
export type RoomOption = Base & ({
  grade: { id?: number; name: string };
  grade_id?: number;
  section: { name: string };
} | {
  grade_id: number; grade: string; section: string; level: string;
  detail?: string;
});

export function gradeOptions(rooms: readonly RoomOption[]) {
  const groups = new Map<string, { label: string; items: { id: string; label: string }[] }>();
  const gradeByRoom = new Map<string, string>();
  for (const r of rooms) {
    const key = typeof r.grade === "string"
      ? String(r.grade_id)
      : String(r.grade.id ?? r.grade_id ?? r.grade.name);
    const label = "level" in r ? [r.grade, r.level].filter(Boolean).join(" · ") : r.grade.name;
    const section = typeof r.section === "string" ? r.section : r.section.name;
    const extra = "detail" in r && r.detail ? " · " + r.detail : "";
    if (!groups.has(key)) groups.set(key, { label, items: [] });
    const group = groups.get(key)!;
    group.items.push({ id: String(r.id), label: section + " · " + r.shift + extra });
    gradeByRoom.set(String(r.id), key);
  }
  return { groups, gradeByRoom };
}

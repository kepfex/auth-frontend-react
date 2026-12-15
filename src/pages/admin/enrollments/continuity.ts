export const labels = {
  promote: "Promover",
  repeat: "Repetir grado",
  not_continuing: "No continúa",
  pending: "Pendiente",
  exclude: "Excluir",
};
export type Decision = keyof typeof labels;
export type Year = {
  id: number;
  name: string;
  is_active: boolean;
  enrollments_count: number;
};
export type Room = {
  id: number;
  grade_id: number;
  grade: string;
  level: string;
  section: string;
  shift: string;
  occupied: number;
  capacity: number;
  enrollments_count: number;
  added: number;
  projected: number;
};
export type Choice = {
  source_enrollment_id: number;
  decision: Decision;
  grade_section_id: number | null;
};
export type Row = Choice & {
  student_id: number;
  name: string | null;
  student_code: string;
  blocked: boolean;
  flags: string[];
};
export type Plan = {
  source: Room & { year: string };
  target_year: Year;
  next_grade: { id: number; name: string } | null;
  default_grade_section_id: number | null;
  items: Row[];
  classrooms: Room[];
  summary: { projected_new: number };
};
export type Draft = {
  id: number;
  source_grade_section_id: number;
  academic_year_id: number;
  enrollment_date: string;
  grade_section_id: number | null;
};
export type Detail = Draft & {
  status: "draft" | "completed";
  version: string;
  items: (Choice & { student_id: number })[];
  summary: { created: number; total: number };
};
export const roomName = (room: Room) =>
  [room.level, room.grade + " " + room.section, room.shift].join(" · ");
export const choices = (rows: Row[]): Choice[] =>
  rows.map(({ source_enrollment_id, decision, grade_section_id }) => ({
    source_enrollment_id,
    decision,
    grade_section_id,
  }));
export function destinations(plan: Plan, decision: Decision) {
  const grade =
    decision === "promote"
      ? plan.next_grade?.id
      : decision === "repeat"
        ? plan.source.grade_id
        : null;
  return plan.classrooms.filter((room) => room.grade_id === grade);
}
export function applyChoice(
  rows: Row[],
  ids: number[],
  decision: Decision,
  room: number | null,
) {
  return rows.map((row) =>
    row.blocked || !ids.includes(row.source_enrollment_id)
      ? row
      : {
          ...row,
          decision,
          grade_section_id:
            decision === "promote" || decision === "repeat" ? room : null,
        },
  );
}
export function restore(plan: Plan, draft: Detail) {
  const saved = new Map(
    draft.items.map((item) => [item.source_enrollment_id, item]),
  );
  return plan.items.map((row) => {
    if (row.blocked) return row;
    const item = saved.get(row.source_enrollment_id);
    if (
      !item ||
      row.student_id !== item.student_id ||
      ((item.decision === "promote" || item.decision === "repeat") &&
        (row.flags.length > 0 ||
          !destinations(plan, item.decision).some(
            (r) => r.id === item.grade_section_id,
          )))
    ) {
      return { ...row, decision: "pending" as const, grade_section_id: null };
    }
    return {
      ...row,
      decision: item.decision,
      grade_section_id: item.grade_section_id,
    };
  });
}
export const flagLabels: Record<string, string> = {
  already_enrolled: "Ya tiene matrícula",
  missing_person: "Sin datos personales",
  student_inactivo: "Inactivo",
  student_egresado: "Egresado",
  trasladado: "Trasladado",
  retirado: "Retirado",
  unfinished: "Año sin culminar",
  possible_graduate: "Posible egresado",
  missing_next_grade: "Sin grado siguiente",
};
export function rosterChanged(before: Row[], after: Row[]) {
  const prior = new Map(before.map((row) => [row.source_enrollment_id, row]));
  return (
    before.length !== after.length ||
    after.some((row) => {
      const old = prior.get(row.source_enrollment_id);
      return (
        !old ||
        old.student_id !== row.student_id ||
        old.blocked !== row.blocked ||
        old.flags.join() !== row.flags.join()
      );
    })
  );
}

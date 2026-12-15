import { useState } from "react";
import { Pencil, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  labels,
  roomName,
  flagLabels,
  destinations,
  applyChoice,
  type Decision,
  type Plan,
  type Row,
} from "./continuity";

export const control =
  "block h-10 w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-600 bg-background px-3 text-sm font-normal text-foreground focus:ring-2 focus:ring-primary";
const actions = Object.keys(labels) as Decision[];
export function Students({
  plan,
  change,
}: {
  plan: Plan;
  change: (rows: Row[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<Row[]>([]);
  const [action, setAction] = useState<Decision>("pending");
  const [target, setTarget] = useState(0);
  const visible = plan.items.filter(
    (row) =>
      (!filter || row.decision === filter) &&
      [row.name, row.student_code]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const eligible = visible.filter((r) => !r.blocked);
  const checked =
    eligible.length > 0 &&
    eligible.every((r) => selected.includes(r.source_enrollment_id));
  const rooms = destinations(plan, action);
  const needsRoom = action === "promote" || action === "repeat";
  function edit(rows: Row[]) {
    setEditing(rows);
    setAction(rows.length === 1 ? rows[0].decision : "promote");
    setTarget(
      (rows.length === 1
        ? rows[0].grade_section_id
        : plan.default_grade_section_id) ?? 0,
    );
  }
  function apply() {
    change(
      applyChoice(
        plan.items,
        editing.map((r) => r.source_enrollment_id),
        action,
        target || null,
      ),
    );
    setEditing([]);
    setSelected([]);
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <label className="relative grow">
          <Search className="absolute size-4 left-3 top-3 text-muted-foreground" />
          <input
            aria-label="Buscar estudiante"
            className={control + " pl-9"}
            placeholder="Nombre o código"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected([]);
            }}
          />
        </label>
        <select
          className={control + " sm:w-auto"}
          aria-label="Filtrar decisiones"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setSelected([]);
          }}
        >
          <option value="">Todas las decisiones</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {labels[a]} ({plan.items.filter((r) => r.decision === a).length})
            </option>
          ))}
        </select>
        <Button
          variant="outline"
          disabled={!selected.length}
          onClick={() =>
            edit(
              eligible.filter((r) => selected.includes(r.source_enrollment_id)),
            )
          }
        >
          Editar selección ({selected.length})
        </Button>
      </div>
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 max-h-[52dvh] overflow-y-auto">
        <label className="flex items-center gap-3 p-3 text-sm bg-muted sticky top-0 z-10">
          <input
            type="checkbox"
            className="size-4"
            disabled={!eligible.length}
            checked={checked}
            onChange={() =>
              setSelected(
                checked ? [] : eligible.map((r) => r.source_enrollment_id),
              )
            }
          />
          Seleccionar para editar · {visible.length} visibles
        </label>
        {!visible.length && (
          <p className="p-5 text-sm">No hay coincidencias.</p>
        )}
        {visible.map((r) => {
          const room = plan.classrooms.find((c) => c.id === r.grade_section_id);
          const id = r.source_enrollment_id;
          return (
            <div
              key={id}
              className="flex items-center gap-3 border-t border-slate-200 dark:border-slate-700 p-3 text-sm hover:bg-muted/40"
            >
              <input
                type="checkbox"
                className="size-4 shrink-0"
                aria-label={"Seleccionar " + r.student_code}
                disabled={r.blocked}
                checked={selected.includes(id)}
                onChange={() =>
                  setSelected(
                    selected.includes(id)
                      ? selected.filter((i) => i !== id)
                      : [...selected, id],
                  )
                }
              />
              <div className="grid flex-1 gap-2 md:grid-cols-[1.3fr_0.7fr_1fr] md:items-center">
                <div>
                  <p className="font-medium">{r.name ?? "Sin nombre"}</p>
                  <span className="text-xs text-muted-foreground">
                    {r.student_code}
                  </span>
                  {r.flags.map((f) => (
                    <span
                      key={f}
                      className="ml-2 text-xs text-amber-700 dark:text-amber-300"
                    >
                      {flagLabels[f] ?? f}
                    </span>
                  ))}
                </div>
                <span
                  className={
                    "w-fit rounded-md px-2 py-1 text-xs font-medium " +
                    (room
                      ? "bg-teal-100 text-teal-900"
                      : r.decision === "pending"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-muted text-muted-foreground")
                  }
                >
                  {labels[r.decision]}
                </span>
                <div className="text-muted-foreground">
                  {room ? roomName(room) : "Sin nueva matrícula"}
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                disabled={r.blocked}
                aria-label={"Editar " + r.student_code}
                onClick={() => edit([r])}
              >
                <Pencil />
              </Button>
            </div>
          );
        })}
      </div>
      <Dialog
        open={!!editing.length}
        onOpenChange={(open) => {
          if (!open) setEditing([]);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar decisión</DialogTitle>
            <DialogDescription>
              {editing.length === 1
                ? editing[0].name
                : editing.length + " estudiantes seleccionados"}
            </DialogDescription>
          </DialogHeader>
          <label>
            Decisión
            <select
              className={control}
              value={action}
              onChange={(e) => {
                setAction(e.target.value as Decision);
                setTarget(
                  e.target.value === "promote"
                    ? (plan.default_grade_section_id ?? 0)
                    : 0,
                );
              }}
            >
              {actions.map((a) => (
                <option key={a} value={a}>
                  {labels[a]}
                </option>
              ))}
            </select>
          </label>
          {needsRoom && (
            <label>
              Aula de destino
              <select
                className={control}
                value={target}
                onChange={(e) => setTarget(+e.target.value)}
              >
                <option value="0">
                  {rooms.length
                    ? "Selecciona un aula"
                    : "Sin aulas disponibles"}
                </option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {roomName(r)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing([])}>
              Cancelar
            </Button>
            <Button
              onClick={apply}
              disabled={needsRoom && !rooms.some((r) => r.id === target)}
            >
              Aplicar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

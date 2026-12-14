import { Justifications } from "./Justifications";
import { ManualForm } from "./ManualForm";
import { useAccess } from "@/features/users/accounts";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Search, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogHeader,
  DialogDescription,
  DialogTitle,
  DialogContent,
} from "@/components/ui/dialog";
import { filterRoster, surname, type Pupil } from "@/features/assistant/roster";
import {
  classify,
  lateEntry,
  markFor,
  states,
  type State,
  type Day,
} from "@/features/assistant/daily";
import type { AttendanceScheduleEvent as Event } from "@/features/attendance-schedules/types/attendance-schedule.types";

const colors: Record<State, string> = {
  present: "bg-emerald-50 text-emerald-800",
  partial: "bg-blue-50 text-blue-800",
  pending: "bg-slate-100 text-slate-700",
  absent: "bg-rose-50 text-rose-800",
  unscheduled: "bg-slate-100 text-slate-700",
  review: "bg-amber-50 text-amber-800",
};
function badge(state: State) {
  return (
    <span
      className={
        "inline-block rounded-full px-2 py-1 text-xs font-medium " +
        colors[state]
      }
    >
      {states[state]}
    </span>
  );
}
function name(p: Pupil) {
  return surname(p) + ", " + p.first_names;
}
const muted = "text-xs text-slate-500 dark:text-slate-400";
type Filter = State | "late" | "all";
export function DailyPanel({
  room,
  pupils,
  days,
  events,
  date,
  reason,
}: {
  room: string;
  pupils: Pupil[];
  days: Day[];
  events: Event[];
  date: string;
  reason?: string | null;
}) {
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<number | null>(null);
  const { can } = useAccess();
  const [target, setTarget] = useState<Event | null>(null);
  const [busy, setBusy] = useState(false);
  const [justify, setJustify] = useState(false);
  const accessible = can("justificaciones.ver") || can("justificaciones.crear");
  const manual = can("asistencia.registrar_manual");
  function close() {
    setJustify(false);
    setTarget(null);
    setSelected(null);
  }
  const byId = new Map(days.map((d) => [d.enrollment_id, d]));
  const rows = filterRoster(pupils, "").map((p) => {
    const day = byId.get(p.enrollment_id);
    return {
      p,
      day,
      state: classify(day, events.length > 0),
      late: lateEntry(day),
    };
  });
  const active = rows.find((row) => row.p.enrollment_id === selected);
  const filters: Filter[] = [
    "all",
    ...(Object.keys(states).filter(
      (s) =>
        rows.some((r) => r.state === s) ||
        (events.length && s !== "unscheduled" && s !== "review"),
    ) as State[]),
    "late",
  ];
  const matches = (f: Filter, r: (typeof rows)[number]) =>
    f === "all" || (f === "late" ? r.late : r.state === f);
  const current = filters.includes(filter) ? filter : "all";
  const found = new Set(filterRoster(pupils, term).map((p) => p.enrollment_id));
  const visible = rows.filter(
    (row) => matches(current, row) && found.has(row.p.enrollment_id),
  );
  return (
    <section className="@container/daily space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Asistencia de hoy</h3>
        <span className={muted}>{date.split("-").reverse().join("/")}</span>
      </div>
      <div className="grid grid-cols-2 gap-2 @sm/daily:grid-cols-3 @3xl/daily:flex">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={current === f}
            onClick={() => setFilter(f === current ? "all" : f)}
            className="flex flex-1 flex-col gap-1 rounded-xl border border-slate-200 bg-card px-3 py-2 text-left hover:border-indigo-400 aria-pressed:border-indigo-500 aria-pressed:ring-1 aria-pressed:ring-indigo-500 dark:border-slate-700"
          >
            <span
              className={
                "text-xs font-medium " +
                (f === "late" ? "text-amber-700 dark:text-amber-400" : "")
              }
            >
              {f === "all"
                ? "Todos"
                : f === "late"
                  ? "Con tardanza"
                  : states[f]}
            </span>
            <span className="text-xl font-bold tabular-nums">
              {rows.filter((r) => matches(f, r)).length}
            </span>
          </button>
        ))}
      </div>
      <p className={muted}>
        {reason === "non_working_day"
          ? "Día no lectivo según el calendario escolar."
          : events.length
            ? "La tardanza cuenta una vez por estudiante y puede coincidir con una jornada parcial o completa."
            : "Sin programación para hoy. No se presumen faltas."}
      </p>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-card shadow-sm dark:border-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <span role="status" className="text-sm font-medium">
            {visible.length} de {rows.length} estudiantes
          </span>
          <div className="relative w-full @xl/daily:w-64">
            <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
            <Input
              type="search"
              aria-label="Buscar estudiante"
              placeholder="Nombre, apellido o código"
              className="border-slate-200 pl-9 dark:border-slate-700"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
        </div>
        {!visible.length ? (
          <div className="space-y-2 px-4 pb-4 text-sm">
            <p>No hay estudiantes con esos criterios.</p>
            <button
              className="text-indigo-600 underline"
              onClick={() => {
                setTerm("");
                setFilter("all");
              }}
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <ul>
            {visible.map(({ p, day, state, late }) => (
              <li
                key={p.enrollment_id}
                className="border-t border-slate-100 dark:border-slate-800"
              >
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                  onClick={() => setSelected(p.enrollment_id)}
                >
                  <span className="min-w-32 flex-1">
                    <span className="block break-words text-sm font-semibold">
                      {name(p)}
                    </span>
                    <span className={muted}>{p.student_code}</span>
                  </span>
                  {!!events.length && (
                    <span className="order-last flex w-full flex-wrap gap-3 @2xl/daily:order-none @2xl/daily:w-auto">
                      {events.map((e) => {
                        const mark = markFor(day, e.id);
                        return (
                          <span key={e.id} className="flex flex-col">
                            <span className={muted}>{e.event_type_label}</span>
                            <span
                              className={
                                "text-sm font-semibold tabular-nums " +
                                (mark?.status === "late"
                                  ? "text-amber-700 dark:text-amber-400"
                                  : "")
                              }
                            >
                              {mark?.time ?? "—"}
                            </span>
                          </span>
                        );
                      })}
                    </span>
                  )}
                  <span className="flex flex-col items-end gap-1 @2xl/daily:w-28">
                    {badge(state)}
                    {late && (
                      <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                        Tardanza
                      </span>
                    )}
                  </span>
                  <ChevronRight size={16} className="text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open && !busy) close();
        }}
      >
        {active && (
          <DialogContent
            showCloseButton={!busy}
            onInteractOutside={(e) => {
              if (target || justify) e.preventDefault();
            }}
            className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
          >
            <DialogHeader className="pr-6">
              <DialogTitle>{name(active.p)}</DialogTitle>
              <DialogDescription>
                {room} · {active.p.student_code} ·{" "}
                {justify
                  ? "Justificaciones"
                  : date.split("-").reverse().join("/")}
              </DialogDescription>
            </DialogHeader>
            {justify && accessible ? (
              <Justifications
                enrollment={active.p.enrollment_id}
                today={date}
                busy={busy}
                setBusy={setBusy}
                back={() => setJustify(false)}
              />
            ) : target && manual ? (
              <ManualForm
                enrollment={active.p.enrollment_id}
                date={date}
                event={target}
                events={events}
                day={active.day}
                busy={busy}
                setBusy={setBusy}
                back={() => setTarget(null)}
                close={close}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Marcaciones de hoy</h3>
                  {badge(active.state)}
                </div>
                {accessible && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setJustify(true)}
                  >
                    Justificaciones
                  </Button>
                )}
                {events.map((e) => {
                  const mark = markFor(active.day, e.id);
                  return (
                    <div
                      key={e.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"
                    >
                      <div>
                        <b>{e.event_type_label}</b>
                        <p className={muted}>
                          Programada a las {e.expected_time}
                        </p>
                      </div>
                      <div className="text-right">
                        {mark ? (
                          <>
                            <b>{mark.time}</b>
                            <p>
                              {mark.status_label} · {mark.source}
                            </p>
                          </>
                        ) : manual ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={
                              "Registrar " +
                              e.event_type_label +
                              " de " +
                              e.expected_time
                            }
                            onClick={() => setTarget(e)}
                          >
                            Registrar
                          </Button>
                        ) : (
                          <span>Sin marcación</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {active.day?.marks
                  .filter((m) => !events.some((e) => e.id === m.event_id))
                  .map((m) => (
                    <p className="rounded-lg bg-muted p-3 text-sm" key={m.id}>
                      {m.type === "entry" ? "Entrada" : "Salida"} · {m.time} ·{" "}
                      {m.status_label} · {m.source} · Sin evento en el horario
                      actual
                    </p>
                  ))}
                {!events.length && !active.day?.marks.length && (
                  <p>Sin marcaciones ni horario disponible.</p>
                )}
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

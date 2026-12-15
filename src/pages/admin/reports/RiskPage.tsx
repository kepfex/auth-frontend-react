import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  UserRoundSearch,
  Clock3,
  ChartNoAxesCombined,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAccess } from "@/features/users/accounts";
import { panel, primary, field, muted, Pager } from "../closures/common";
import { formatDate } from "../closures/model";
import { roomName, type Room } from "./daily";
import {
  initial,
  labels,
  evidence,
  reasons,
  type Flag,
  type Report,
  type Student,
} from "./risk";
import { PeriodReport, style } from "./PeriodReport";

const colors = {
  streak: "bg-rose-50 text-rose-800",
  late: "bg-amber-50 text-amber-900",
  presence: "bg-indigo-50 text-indigo-800",
};
const inputs = [
  ["streak", "Faltas consecutivas", 93],
  ["late", "Tardanzas acumuladas", 186],
  ["presence", "Presencia inferior a (%)", 100],
  ["min_days", "Mínimo de jornadas para el %", 93],
] as const;
function classroom(r: Room | undefined) {
  return r ? r.level + " · " + roomName(r) + " · " + r.shift : "";
}
function Detail({
  s,
  data,
  rooms,
  history,
  close,
}: {
  s: Student;
  data: Report;
  rooms: Map<number, Room>;
  history: boolean;
  close: () => void;
}) {
  if (!data.result) return null;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="sm:max-w-xl max-h-[90dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="pr-6">{s.name}</DialogTitle>
          <DialogDescription>
            {s.student_code} · {formatDate(data.from)} – {formatDate(data.to)}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto space-y-4 pr-1">
          <div>
            <h3 className="font-semibold mb-2">Motivos de seguimiento</h3>
            <ul className="space-y-2">
              {reasons(s, data.result.limits).map((text, i) => (
                <li
                  key={s.flags[i]}
                  className={"rounded-lg p-3 " + colors[s.flags[i]]}
                >
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-muted/60 p-4 space-y-1">
            <p>
              <strong>
                {s.present} de {s.closed}
              </strong>{" "}
              jornadas con presencia · {s.presence} %
            </p>
            <p>
              Faltas sin justificar {s.closed - s.present - s.justified} ·
              Justificadas {s.justified}
            </p>
            <p>
              Pendientes de cierre {s.pending} · Por revisar {s.review}
            </p>
            {s.start && s.end && (
              <p>
                Mayor secuencia sin justificar · {s.streak}{" "}
                {s.streak === 1 ? "falta" : "faltas"} · {formatDate(s.start)}
                {s.end !== s.start && " – " + formatDate(s.end)}
              </p>
            )}
          </div>
          <div>
            <h3 className="font-semibold">Fechas de las incidencias</h3>
            <p className={muted}>
              Las faltas justificadas reducen el porcentaje de presencia, pero
              interrumpen la secuencia de faltas sin justificar.
            </p>
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {[...s.events].reverse().map((e) => (
                <li
                  key={e.date}
                  className="py-3 flex flex-wrap gap-x-4 gap-y-1"
                >
                  <b>{formatDate(e.date)}</b>
                  <div>
                    {evidence(e)}
                    <p className={muted}>{classroom(rooms.get(e.room_id))}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {history && (
          <Button asChild className={primary}>
            <Link
              to={
                "/admin/reports/individual?student_id=" +
                s.student_id +
                "&academic_year_id=" +
                data.year_id
              }
            >
              Ver historial anual
              <ChevronRight />
            </Link>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
const layout =
  "grid grid-cols-[1fr_auto] @3xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_100px_20px] items-center gap-3 px-4";
function Results({
  data,
  history,
  change,
}: {
  data: Report;
  history: boolean;
  change: (page: number) => void;
}) {
  const [id, select] = useState<number>();
  const r = data.result;
  if (!r)
    return (
      <p className={panel + " p-6"} role="status">
        No hay aulas disponibles para este período.
      </p>
    );
  const selected = r.items.find((s) => s.student_id === id);
  const rooms = new Map(data.rooms.map((room) => [room.id, room]));
  const l = r.limits;
  return (
    <>
      <p className={muted}>
        {formatDate(data.from)} – {formatDate(data.to)} ·{" "}
        {data.scope === "assigned"
          ? "Solo fechas y aulas asignadas"
          : "Alcance institucional"}{" "}
        · Estudiantes con cierres en la búsqueda {r.evaluated}
      </p>
      <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
        {[
          {
            title: "En seguimiento",
            value: r.total,
            note: "Estudiantes distintos",
            Icon: UserRoundSearch,
            color: "bg-teal-50 text-teal-700",
          },
          {
            title: labels.streak,
            value: r.counts.streak,
            note: "Desde " + l.streak + " sin justificar",
            Icon: CalendarDays,
            color: colors.streak,
          },
          {
            title: labels.late,
            value: r.counts.late,
            note: "Desde " + l.late + " sin justificar",
            Icon: Clock3,
            color: colors.late,
          },
          {
            title: labels.presence,
            value: r.counts.presence,
            note:
              "Menos del " +
              l.presence +
              " % · mín. " +
              l.min_days +
              " jornadas",
            Icon: ChartNoAxesCombined,
            color: colors.presence,
          },
        ].map(({ title, value, note, Icon, color }) => (
          <div key={title} className={panel + " p-3 @xl:p-4"}>
            <div className="flex items-center justify-between gap-1 text-sm font-medium">
              {title}
              <Icon className={"rounded-lg p-1.5 size-7 shrink-0 " + color} />
            </div>
            <strong className="block text-2xl mt-1">{value}</strong>
            <span className={muted}>{note}</span>
          </div>
        ))}
      </div>
      <section className={panel + " overflow-hidden"}>
        <div className="p-5">
          <h2 className="font-semibold">Estudiantes para revisar</h2>
          <p className={muted}>
            Un estudiante puede cumplir varios criterios. Selecciona una fila
            para consultar los motivos y las fechas.
          </p>
        </div>
        {!r.total ? (
          <p className="text-center p-6" role="status">
            {r.evaluated
              ? "Ningún estudiante cumple los criterios seleccionados."
              : "No hay jornadas cerradas para esta búsqueda."}
          </p>
        ) : (
          <>
            <div
              className={
                layout +
                " hidden @3xl:grid bg-muted/60 text-sm py-3 font-medium"
              }
            >
              <span>Estudiante y última aula con cierre</span>
              <span>Criterios cumplidos</span>
              <span>Presencia</span>
            </div>
            {r.items.map((s) => (
              <button
                type="button"
                key={s.student_id}
                className={
                  layout +
                  " py-4 text-left w-full border-t border-slate-200 dark:border-slate-700 hover:bg-muted/50 text-sm"
                }
                onClick={() => select(s.student_id)}
              >
                <span className="min-w-0 col-span-2 @3xl:col-span-1">
                  <strong className="break-words">{s.name}</strong>
                  <span className="block text-muted-foreground">
                    {s.student_code} · {classroom(rooms.get(s.room_id))}
                  </span>
                </span>
                <span className="flex flex-wrap gap-1.5 col-span-2 @3xl:col-span-1">
                  {s.flags.map((f) => (
                    <span
                      key={f}
                      className={
                        "inline-flex items-center text-xs rounded-md font-medium py-1 px-2 " +
                        colors[f]
                      }
                    >
                      {labels[f]}
                      {f !== "presence" && " · " + s[f]}
                    </span>
                  ))}
                </span>
                <span>
                  <b>
                    <span className="@3xl:hidden">Presencia </span>
                    {s.presence} %
                  </b>
                  <span className="block text-xs text-muted-foreground">
                    {s.present} de {s.closed} jornadas
                  </span>
                </span>
                <ChevronRight className="size-4" />
              </button>
            ))}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              <Pager
                page={r.page}
                last={r.last_page}
                total={r.total}
                change={change}
              />
            </div>
          </>
        )}
      </section>
      {selected && (
        <Detail
          s={selected}
          data={data}
          history={history}
          rooms={rooms}
          close={() => select(undefined)}
        />
      )}
    </>
  );
}
export function RiskPage() {
  const { id, can, session } = useAccess(true);
  const [expanded, toggle] = useState(false);
  if (!id || !can("reportes.ver") || !can("reportes.riesgo")) return null;
  return (
    <PeriodReport<ReturnType<typeof initial>, Report>
      key={id}
      user={id}
      permissions={session.data?.permissions}
      endpoint="risk"
      initial={initial}
      title="Estudiantes en riesgo"
      description="Identifica casos para revisar la asistencia. Los criterios solo se aplican a esta consulta."
      controls={(f, update) => (
        <>
          <label className={style}>
            Criterio
            <select
              aria-label="Criterio"
              className={field}
              value={f.criterion}
              onChange={(e) => update("criterion", e.target.value)}
            >
              <option value="">Cualquiera</option>
              {(Object.keys(labels) as Flag[]).map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            className="self-end h-10"
            aria-expanded={expanded}
            onClick={() => toggle(!expanded)}
          >
            <SlidersHorizontal />
            {expanded ? "Ocultar criterios" : "Ajustar criterios"}
          </Button>
          <div
            className={
              "col-span-full rounded-xl bg-muted/60 p-4 space-y-3 " +
              (!expanded ? "hidden" : "")
            }
          >
            <div className="grid gap-3 @md:grid-cols-2 @4xl:grid-cols-4">
              {inputs.map(([k, label, max]) => (
                <label key={k} className={style}>
                  {label}
                  <input
                    className={field}
                    type="number"
                    min={1}
                    max={max}
                    step={1}
                    required
                    value={f[k]}
                    onInvalid={() => toggle(true)}
                    onChange={(e) => update(k, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <p className={muted}>
              Se cuentan las faltas consecutivas y las tardanzas sin justificar.
              Los días no lectivos se omiten. Una jornada pendiente, por revisar
              o fuera del alcance interrumpe la secuencia. La presencia incluye
              las asistencias parciales.
            </p>
          </div>
        </>
      )}
      render={(data, change) => (
        <Results
          data={data}
          history={can("reportes.individual")}
          change={change}
        />
      )}
    />
  );
}

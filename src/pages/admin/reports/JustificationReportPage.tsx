import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Clock3,
  FileText,
  CircleCheck,
  CircleX,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { useAccess } from "@/features/users/accounts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { panel, field, muted, primary, Pager } from "../closures/common";
import { formatDate } from "../closures/model";
import { roomName, type Room } from "./daily";
import { PeriodReport, style } from "./PeriodReport";
import {
  initial,
  incident,
  stamp,
  statuses,
  type Report,
  type Entry,
} from "./justifications";

const colors = {
  pending: "bg-amber-50 text-amber-900",
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-rose-50 text-rose-800",
};
function Status({ value }: { value: Entry["status"] }) {
  return (
    <span
      className={
        "inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold " +
        colors[value]
      }
    >
      <span className="size-1.5 bg-current rounded-full" />
      {statuses[value]}
    </span>
  );
}
function Detail({
  entry: e,
  room,
  history,
  close,
}: {
  entry: Entry;
  room: Room;
  history: boolean;
  close: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Justificación #{e.id}</DialogTitle>
          <DialogDescription>Seguimiento de la solicitud</DialogDescription>
        </DialogHeader>
        <div className="flex items-start flex-wrap gap-3 justify-between">
          <div>
            <p className="font-semibold text-base">{e.name}</p>
            <p className={muted}>{e.student_code}</p>
          </div>
          <Status value={e.status} />
        </div>
        <div className="p-4 rounded-xl bg-muted/60 space-y-1">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4" />
            <strong>{formatDate(e.date)}</strong> ·{" "}
            {e.closed ? "Jornada cerrada" : "Jornada abierta"}
          </div>
          <p>
            {room.level} · {roomName(room)} · {room.shift}
          </p>
        </div>
        <dl className="grid gap-3">
          {[
            ["Aplicada a", e.target === "day" ? "Jornada" : "Marcación"],
            ["Estado actual de asistencia", incident(e)],
            ["Solicitud registrada", stamp(e.submitted_at)],
            [
              "Revisión",
              e.status === "pending"
                ? "Pendiente de revisión"
                : stamp(e.reviewed_at),
            ],
          ].map(([k, v]) => (
            <div className="flex justify-between gap-2 flex-wrap" key={k}>
              <dt className={muted}>{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className={muted + " border-t border-slate-200 pt-3"}>
          Los motivos y archivos son privados. La gestión de justificantes se
          realiza desde Mis aulas.
        </p>
        {history && (
          <Button asChild className={primary}>
            <Link
              to={
                "/admin/reports/individual?student_id=" +
                e.student_id +
                "&academic_year_id=" +
                room.year_id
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
      <p role="status" className={panel + " p-6"}>
        No hay aulas disponibles para este período.
      </p>
    );
  const selected = r.items.find((e) => e.id === id);
  const rooms = new Map(data.rooms.map((room) => [room.id, room]));
  const current = selected && rooms.get(selected.room_id);
  const grid =
    "grid grid-cols-2 @3xl:grid-cols-[1fr_2fr_1.4fr_1fr_18px] px-4 gap-3 items-center";
  return (
    <>
      <p className={muted}>
        {formatDate(data.from)} – {formatDate(data.to)} ·{" "}
        {data.scope === "assigned"
          ? "Solo fechas y aulas asignadas"
          : "Alcance institucional"}
      </p>
      <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
        {[
          {
            title: "Solicitudes",
            value: r.total,
            Icon: FileText,
            color: "text-indigo-600",
          },
          {
            title: "Pendientes",
            value: r.counts.pending,
            Icon: Clock3,
            color: "text-amber-600",
          },
          {
            title: "Aprobadas",
            value: r.counts.approved,
            Icon: CircleCheck,
            color: "text-emerald-600",
          },
          {
            title: "Rechazadas",
            value: r.counts.rejected,
            Icon: CircleX,
            color: "text-rose-600",
          },
        ].map(({ title, value, Icon, color }) => (
          <div key={title} className={panel + " p-4"}>
            <div className="flex justify-between text-sm gap-1">
              {title}
              <Icon className={"size-5 " + color} />
            </div>
            <strong className="text-2xl">{value}</strong>
          </div>
        ))}
      </div>
      <section className={panel + " overflow-hidden"}>
        <div className="p-5">
          <h2 className="font-semibold">Solicitudes de justificación</h2>
          <p className={muted}>
            Las pendientes aparecen primero. Selecciona una solicitud para
            consultar su detalle.
          </p>
        </div>
        {!r.total ? (
          <p role="status" className="text-center p-6">
            No hay solicitudes con estos filtros.
          </p>
        ) : (
          <>
            <div
              className={
                grid + " hidden @3xl:grid py-3 bg-muted/60 text-sm font-medium"
              }
            >
              <span>Asistencia</span>
              <span>Estudiante y aula</span>
              <span>Incidencia actual</span>
              <span>Estado</span>
            </div>
            {r.items.map((e) => {
              const room = rooms.get(e.room_id);
              return (
                <button
                  key={e.id}
                  onClick={() => select(e.id)}
                  className={
                    grid +
                    " border-t border-slate-200 dark:border-slate-700 text-left text-sm py-4 w-full hover:bg-muted/50"
                  }
                >
                  <span>
                    {formatDate(e.date)}
                    <span className="block text-xs text-muted-foreground">
                      #{e.id}
                    </span>
                  </span>
                  <span className="col-span-2 @3xl:col-span-1 min-w-0">
                    <strong className="break-words">{e.name}</strong>
                    <span className="block text-muted-foreground">
                      {e.student_code}{" "}
                      {room && "· " + room.level + " · " + roomName(room)}
                    </span>
                  </span>
                  <span>
                    {incident(e)}
                    <span className="block text-xs text-muted-foreground">
                      {e.target === "day" ? "Jornada" : "Marcación"}
                    </span>
                  </span>
                  <span className="row-start-1 col-start-2 @3xl:row-auto @3xl:col-auto justify-self-end @3xl:justify-self-start">
                    <Status value={e.status} />
                  </span>
                  <ChevronRight className="size-4 justify-self-end" />
                </button>
              );
            })}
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
      {selected && current && (
        <Detail
          entry={selected}
          room={current}
          history={history}
          close={() => select(undefined)}
        />
      )}
    </>
  );
}
export function JustificationReportPage() {
  const { id, can, session } = useAccess(true);
  if (!id || !can("reportes.ver") || !can("reportes.justificaciones"))
    return null;
  return (
    <PeriodReport<ReturnType<typeof initial>, Report>
      key={id}
      user={id}
      permissions={session.data?.permissions}
      endpoint="justifications"
      title="Justificaciones"
      description="Consulta las solicitudes por fecha de asistencia, incluso si la jornada sigue abierta."
      initial={initial}
      controls={(f, update) => (
        <>
          <label className={style}>
            Estado
            <select
              aria-label="Estado"
              className={field}
              value={f.status}
              onChange={(e) => update("status", e.target.value)}
            >
              <option value="">Todos</option>
              {Object.entries(statuses).map(([v, label]) => (
                <option value={v} key={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className={style}>
            Tipo de solicitud
            <select
              aria-label="Tipo de solicitud"
              className={field}
              value={f.target}
              onChange={(e) => update("target", e.target.value)}
            >
              <option value="">Todos</option>
              <option value="day">Jornada</option>
              <option value="mark">Marcación</option>
            </select>
          </label>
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

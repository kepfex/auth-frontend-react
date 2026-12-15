import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Clock3, CheckCircle2 } from "lucide-react";
import { labels, roomName, type Row, type Room, type Mark } from "./daily";
import { formatDate, reason } from "../closures/model";
const states: Record<string, string> = {
  on_time: "A tiempo",
  late: "Tardanza",
  early: "Salida anticipada",
  unmatched: "Sin coincidencia",
};
const issues: Record<string, string> = {
  invalid_closed_status: "Cierre con estado pendiente",
  before_enrollment: "Marca anterior a la matrícula",
};
export function DayBadge({ code }: { code: string }) {
  const style: Record<string, string> = {
    A: "bg-emerald-50 text-emerald-800",
    F: "bg-rose-50 text-rose-800",
    P: "bg-amber-50 text-amber-800",
    PJ: "bg-sky-50 text-sky-800",
    FJ: "bg-sky-50 text-sky-800",
    REV: "bg-orange-50 text-orange-800",
    PE: "bg-indigo-50 text-indigo-800",
  };
  return (
    <span
      className={
        "rounded-full font-semibold px-2.5 py-1 text-xs inline-flex items-center gap-1.5 " +
        (style[code] ?? "bg-muted")
      }
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" />
      {labels[code] ?? code}
    </span>
  );
}
function MarkDetail({ mark }: { mark?: Mark }) {
  if (!mark) return <span className="text-muted-foreground">Sin marca</span>;
  return (
    <div className="text-right">
      <strong className="tabular-nums">
        {mark.time} · {mark.source}
      </strong>
      <p className="text-muted-foreground">
        {states[mark.status] ?? mark.status}
        {mark.minutes !== null && mark.minutes !== 0
          ? " · " + (mark.minutes > 0 ? "+" : "") + mark.minutes + " min"
          : ""}
      </p>
      {mark.justified && (
        <p className="text-sky-700 dark:text-sky-300">Justificación aprobada</p>
      )}
    </div>
  );
}
export function DayDetail({
  row,
  room,
  date,
  close,
}: {
  row: Row;
  room: Pick<Room, "grade" | "section" | "level" | "shift">;
  date: string;
  close: () => void;
}) {
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[88dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalle de asistencia</DialogTitle>
          <DialogDescription>
            {formatDate(date)} · {room.level} · {roomName(room)} · {room.shift}
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-xl bg-muted/60 p-4 flex justify-between flex-wrap items-center gap-3">
          <div>
            <div className="font-semibold">{row.name}</div>
            <div className="text-sm text-muted-foreground">
              {row.student_code}
            </div>
          </div>
          <DayBadge code={row.code} />
        </div>
        {row.review && (
          <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3">
            {issues[row.review] ?? reason(row.review)}
          </p>
        )}
        {row.code === "PE" && (
          <p className="text-sm">
            La jornada sigue abierta. Las marcas son provisionales hasta el
            cierre.
          </p>
        )}
        {["PJ", "FJ"].includes(row.code) && (
          <p className="text-sm text-sky-700 dark:text-sky-300">
            Justificación de jornada aprobada
          </p>
        )}
        <div className="space-y-2 text-sm">
          <h3 className="flex gap-2 items-center font-semibold">
            <Clock3 className="size-4" />
            Horario y marcaciones
          </h3>
          {row.events.map((e) => (
            <div
              key={e.id}
              className="py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
            >
              <div>
                <strong>{e.type === "entry" ? "Entrada" : "Salida"}</strong>
                <p className="text-muted-foreground">
                  Prevista a las {e.expected}
                </p>
              </div>
              <MarkDetail mark={row.marks.find((m) => m.event === e.id)} />
            </div>
          ))}
          {row.marks
            .filter((m) => !row.events.some((e) => e.id === m.event))
            .map((m, i) => (
              <div
                key={i}
                className="flex justify-between border-b border-slate-200 dark:border-slate-700 py-2"
              >
                {m.type === "entry" ? "Entrada" : "Salida"}
                <MarkDetail mark={m} />
              </div>
            ))}
          {!row.events.length && !row.marks.length && (
            <p className="text-muted-foreground">
              Sin eventos disponibles para esta fecha.
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-wrap items-center text-sm text-muted-foreground">
          {row.closed && (
            <>
              <CheckCircle2 className="size-4" />
              Jornada cerrada ·{" "}
            </>
          )}
          Hora de Lima
          {row.corrections > 0 && (
            <span>· Correcciones aplicadas: {row.corrections}</span>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

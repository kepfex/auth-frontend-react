import { CalendarCheck2, Clock3, UserRoundCheck, UserRoundX } from "lucide-react";
import type { AttendanceMetrics } from "../dashboard.types";
import { formatPercent } from "../dashboard.types";

function KpiCard({
  label, value, detail, icon: Icon, tone,
}: {
  label: string; value: string | number; detail: string; icon: typeof UserRoundCheck; tone: string;
}) {
  return (
    <article className="min-w-0 rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={"grid size-9 shrink-0 place-items-center rounded-lg " + tone}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}

export function AttendanceKpiCards({ metrics, date }: { metrics: AttendanceMetrics | null; date: string }) {
  const present = metrics ? metrics.complete + metrics.partial : 0;
  const late = metrics ? metrics.incidents.T + metrics.incidents.TJ : 0;
  const hasClosure = !!metrics?.closed;
  return (
    <section aria-labelledby="today-attendance-title" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="today-attendance-title" className="text-lg font-semibold">Asistencia del día</h2>
          <p className="text-sm text-muted-foreground">Indicadores de asistencia para el {new Date(date + "T12:00:00").toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })}.</p>
        </div>
        {metrics && (
          <p className="text-xs text-muted-foreground">
            {metrics.closed.toLocaleString("es-PE")} jornadas cerradas
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label="Presencia" value={formatPercent(hasClosure ? metrics!.percentages.presence : null)}
          detail={hasClosure ? present.toLocaleString("es-PE") + " presentes o parciales" : "Aún no hay cierre"}
          icon={UserRoundCheck} tone="bg-emerald-500/10 text-emerald-600" />
        <KpiCard label="Presentes" value={hasClosure ? present.toLocaleString("es-PE") : "—"}
          detail="Jornadas completas y parciales" icon={CalendarCheck2} tone="bg-sky-500/10 text-sky-600" />
        <KpiCard label="Ausencias" value={hasClosure ? metrics!.absent.toLocaleString("es-PE") : "—"}
          detail={hasClosure ? (metrics!.days.FJ ?? 0) + " justificadas" : "Sin datos de cierre"}
          icon={UserRoundX} tone="bg-rose-500/10 text-rose-600" />
        <KpiCard label="Tardanzas" value={hasClosure ? late.toLocaleString("es-PE") : "—"}
          detail={hasClosure ? (metrics!.incidents.TJ ?? 0) + " justificadas" : "Sin datos de cierre"}
          icon={Clock3} tone="bg-amber-500/10 text-amber-600" />
      </div>
      {metrics && (metrics.pending > 0 || metrics.review_count > 0) && (
        <p className="text-xs text-muted-foreground">
          Pendientes de cierre: {metrics.pending} · Registros por revisar: {metrics.review_count}
        </p>
      )}
    </section>
  );
}

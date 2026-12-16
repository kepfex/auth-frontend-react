import type { DashboardTimelineItem } from "../dashboard.types";
import { formatPercent, groupTimelineByWeek, presencePercent, shortDate } from "../dashboard.types";

function Bar({ label, value, caption }: { label: string; value: number | null; caption: string }) {
  return (
    <div className="min-w-0 flex-1 text-center">
      <p className="mb-2 text-xs font-medium tabular-nums">{value === null ? "—" : Math.round(value) + "%"}</p>
      <div className="mx-auto flex h-32 w-full max-w-12 items-end overflow-hidden rounded-t-md bg-muted/70">
        <div className="w-full rounded-t-md bg-primary transition-[height]" style={{ height: (value ?? 0) + "%" }} />
      </div>
      <p className="mt-2 truncate text-[11px] text-muted-foreground" title={caption}>{label}</p>
    </div>
  );
}

export function AttendanceTrendChart({ timeline }: { timeline: DashboardTimelineItem[] }) {
  const lastWeek = timeline.slice(-7);
  const monthlyWeeks = groupTimelineByWeek(timeline);
  const weekHasData = lastWeek.some((day) => day.metrics.closed > 0);
  const monthHasData = monthlyWeeks.some((week) => (week.metrics?.closed ?? 0) > 0);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="min-w-0 rounded-xl border bg-card p-4 shadow-sm">
        <div className="mb-4">
          <h2 className="font-semibold">Últimos 7 días</h2>
          <p className="text-sm text-muted-foreground">Porcentaje de presencia por día.</p>
        </div>
        {weekHasData ? (
          <div className="flex min-w-0 items-end gap-2">
            {lastWeek.map((day) => (
              <Bar key={day.date} label={shortDate(day.date)} caption={day.date}
                value={presencePercent(day.metrics)} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">Todavía no hay jornadas cerradas en los últimos días.</p>
        )}
      </section>
      <section className="min-w-0 rounded-xl border bg-card p-4 shadow-sm">
        <div className="mb-4">
          <h2 className="font-semibold">Este mes</h2>
          <p className="text-sm text-muted-foreground">Evolución de presencia agrupada por semana.</p>
        </div>
        {monthHasData ? (
          <div className="flex min-w-0 items-end gap-3">
            {monthlyWeeks.map((week) => (
              <Bar key={week.label} label={week.label}
                caption={week.range + " · " + (week.metrics?.closed ?? 0) + " jornadas cerradas"}
                value={presencePercent(week.metrics)} />
            ))}
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">No hay jornadas cerradas durante este mes.</p>
        )}
        {monthHasData && (
          <p className="mt-3 text-xs text-muted-foreground">
            Cada porcentaje se calcula sobre las jornadas cerradas de esa semana.
          </p>
        )}
      </section>
    </div>
  );
}

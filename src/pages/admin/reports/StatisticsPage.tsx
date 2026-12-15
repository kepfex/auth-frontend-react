import { useState } from "react";
import {
  CalendarCheck,
  UserRoundCheck,
  UserRoundMinus,
  Clock3,
  ChevronRight,
  Info,
} from "lucide-react";
import { useAccess } from "@/features/users/accounts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { panel, field, muted } from "../closures/common";
import { formatDate } from "../closures/model";
import { PeriodReport } from "./PeriodReport";
import {
  counts,
  dimensions,
  groups,
  initial,
  percent,
  presence,
  type Numbers,
  type Dimension,
  type Report,
  type Group,
} from "./statistics";

const section = panel + " p-4 @2xl:p-5 min-w-0";
const palette = ["#4f46e5", "#e99a16", "#e5536a"];
function Distribution({ n }: { n: Numbers }) {
  const first = n.closed ? (100 * n.complete) / n.closed : 0;
  const second = presence(n) ?? 0;
  return (
    <section className={section}>
      <h2 className="font-semibold">Jornadas cerradas</h2>
      <div className="flex flex-wrap items-center justify-center gap-5 mt-5">
        <div
          className="rounded-full size-36 p-4 shrink-0"
          style={{
            background: n.closed
              ? "conic-gradient(" +
                palette[0] +
                " 0 " +
                first +
                "%, " +
                palette[1] +
                " 0 " +
                second +
                "%, " +
                palette[2] +
                " 0)"
              : "#cbd5e1",
          }}
        >
          <div className="bg-card rounded-full h-full grid place-content-center text-center">
            <b className="text-2xl">{n.closed}</b>
            <span className={muted}>Total</span>
          </div>
        </div>
        <div className="space-y-3 text-sm grow min-w-36">
          {["Completas", "Parciales", "Ausencias"].map((label, i) => (
            <div className="flex items-center gap-2" key={label}>
              <span
                className="size-2.5 rounded-full"
                style={{ background: palette[i] }}
              />
              {label}
              <b className="ml-auto">{[n.complete, n.partial, n.absent][i]}</b>
            </div>
          ))}
        </div>
      </div>
      <p className={muted + " mt-5"}>
        La presencia incluye jornadas completas y parciales.
      </p>
    </section>
  );
}
function Breakdown({ item, close }: { item: Group; close: () => void }) {
  const n = item.n;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-7">{item.name}</DialogTitle>
          <DialogDescription>Detalle de asistencia</DialogDescription>
        </DialogHeader>
        <div className="rounded-xl p-4 bg-indigo-50 text-indigo-950 flex items-center justify-between">
          <span>Presencia</span>
          <b className="text-xl">{percent(presence(n))}</b>
        </div>
        <dl className="divide-y divide-slate-200 dark:divide-slate-700">
          {Object.entries({
            "Jornadas cerradas": n.closed,
            Completas: n.complete,
            Parciales: n.partial,
            Ausencias: n.absent,
            "De ellas, justificadas": n.justifiedAbsences,
            Tardanzas: n.late,
            "De ellas, justificadas por marca": n.justifiedLate,
            "Salidas anticipadas": n.early,
            "Pendientes de cierre": n.pending,
            "Por revisar": n.review,
          }).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2">
              <dt className={muted}>{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
const measures = {
  presence: "Presencia",
  absent: "Ausencias",
  late: "Tardanzas",
};
function Trend({ days, open }: { days: Group[]; open: (id: string) => void }) {
  const [measure, set] = useState<keyof typeof measures>("presence");
  const values = days.map((d) =>
    measure === "presence" ? presence(d.n) : d.n.closed ? d.n[measure] : null,
  );
  const max =
    measure === "presence" ? 100 : Math.max(1, ...values.map((v) => v ?? 0));
  const color = {
    presence: "bg-indigo-500",
    absent: "bg-rose-500",
    late: "bg-amber-500",
  }[measure];
  const label = (v: number | null) =>
    measure === "presence" ? percent(v) : v === null ? "Sin cierre" : String(v);
  return (
    <section className={section}>
      <div className="flex items-center flex-wrap justify-between gap-2">
        <h2 className="font-semibold">Evolución diaria</h2>
        <select
          className={field}
          aria-label="Indicador diario"
          value={measure}
          onChange={(e) => set(e.target.value as keyof typeof measures)}
        >
          {Object.entries(measures).map(([v, title]) => (
            <option value={v} key={v}>
              {title}
            </option>
          ))}
        </select>
      </div>
      {!days.length ? (
        <p className={muted + " py-10"}>
          No hay jornadas lectivas para este período.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto mt-4 pb-1">
            <div className="flex gap-2" style={{ minWidth: days.length * 48 }}>
              {days.map((day, i) => {
                const v = values[i];
                return (
                  <button
                    type="button"
                    key={day.id}
                    aria-label={
                      day.name + " · " + measures[measure] + " · " + label(v)
                    }
                    onClick={() => open(day.id)}
                    className="group min-w-0 flex-1 text-center rounded-md hover:bg-muted focus-visible:outline-indigo-500 focus-visible:outline-offset-[-2px]"
                  >
                    <span className="text-[11px] font-medium block tabular-nums">
                      {v === null
                        ? "—"
                        : measure === "presence"
                          ? Math.round(v) + "%"
                          : v}
                    </span>
                    <span className="h-28 rounded-t-md bg-muted/55 flex items-end justify-center mx-auto w-2/3 max-w-12 mt-1">
                      {v === null ? (
                        <span className="text-xs text-muted-foreground pb-2">
                          ⋯
                        </span>
                      ) : (
                        <span
                          className={
                            "block rounded-t-md w-full group-hover:brightness-90 " +
                            color
                          }
                          style={{ height: (100 * v) / max + "%" }}
                        />
                      )}
                    </span>
                    <span className="block text-[11px] pt-1 border-t border-slate-200 dark:border-slate-700">
                      {day.name.slice(0, 5)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className={muted + " mt-2"}>
            Selecciona una fecha para ver el detalle. El guion indica que no hay
            cierres.{" "}
            {days.length > 6 && (
              <span className={days.length > 11 ? "" : "@3xl:hidden"}>
                Desliza el gráfico para ver más fechas.
              </span>
            )}
          </p>
        </>
      )}
    </section>
  );
}
function Dashboard({ data }: { data: Report }) {
  const [by, setBy] = useState<Dimension>("room");
  const [focus, open] = useState<string>();
  const result = data.result;
  if (!result)
    return (
      <p role="status" className={section}>
        No hay aulas en el período seleccionado.
      </p>
    );
  const n = counts(result.metrics);
  const days = result.timeline
    .map((d) => ({
      id: d.date,
      name: formatDate(d.date),
      n: counts(d.metrics),
    }))
    .filter((d) => d.n.closed || d.n.pending || d.n.review);
  const items = groups(data, by);
  const selected = focus?.startsWith("group-")
    ? items.find((i) => "group-" + i.id === focus)
    : days.find((i) => i.id === focus);
  const year = data.rooms.find((r) => r.year_id === data.year_id)?.year;
  return (
    <>
      <div className={muted + " flex justify-between flex-wrap gap-2"}>
        <span>
          {year} · {formatDate(data.from)} – {formatDate(data.to)}
        </span>
        <span className="flex items-center gap-2">
          <Info className="size-4" />
          Pendientes de cierre {n.pending} · Por revisar {n.review}
        </span>
      </div>
      <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
        {[
          {
            title: "Presencia",
            value: percent(presence(n)),
            note: n.complete + n.partial + " de " + n.closed + " jornadas",
            Icon: UserRoundCheck,
            color: "text-indigo-600 bg-indigo-50",
          },
          {
            title: "Completas",
            value: n.complete,
            note: "Parciales " + n.partial,
            Icon: CalendarCheck,
            color: "text-teal-700 bg-teal-50",
          },
          {
            title: "Ausencias",
            value: n.absent,
            note: "Justificadas " + n.justifiedAbsences,
            Icon: UserRoundMinus,
            color: "text-rose-600 bg-rose-50",
          },
          {
            title: "Tardanzas",
            value: n.late,
            note: "Justificadas " + n.justifiedLate,
            Icon: Clock3,
            color: "text-amber-700 bg-amber-50",
          },
        ].map(({ title, value, note, Icon, color }) => (
          <div key={title} className={panel + " p-3 @xl:p-4"}>
            <div className="flex items-center justify-between gap-1 text-sm font-medium">
              {title}
              <Icon className={"rounded-lg p-1.5 size-7 " + color} />
            </div>
            <strong className="block text-2xl mt-1">{value}</strong>
            <span className={muted}>{note}</span>
          </div>
        ))}
      </div>
      {!n.closed && (
        <p className={panel + " p-4 text-sm"} role="status">
          No hay jornadas cerradas. El porcentaje estará disponible cuando se
          complete un cierre válido.
        </p>
      )}
      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Trend days={days} open={open} />
        <Distribution n={n} />
      </div>
      <section className={section}>
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h2 className="font-semibold">Comparación de presencia</h2>
          <label className="text-sm flex items-center gap-2">
            Agrupar por
            <select
              aria-label="Agrupar por"
              className={field}
              value={by}
              onChange={(e) => {
                open(undefined);
                setBy(e.target.value as Dimension);
              }}
            >
              {Object.entries(dimensions).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className={muted + " mt-2"}>
          Cada jornada corresponde a un estudiante y una fecha. Selecciona un
          grupo para ver sus cifras.
        </p>
        {!items.length ? (
          <p className="py-6 text-center text-sm">
            No hay jornadas para comparar.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">
            {items.map((item) => {
              const pct = presence(item.n);
              return (
                <button
                  key={item.id}
                  className="w-full text-sm grid grid-cols-[1fr_auto_16px] @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_96px_16px] items-center gap-3 py-3 hover:bg-muted/50 text-left"
                  onClick={() => open("group-" + item.id)}
                >
                  <span className="font-medium">
                    {item.name}
                    <span className="text-xs font-normal block text-muted-foreground">
                      {item.n.closed} jornadas cerradas
                    </span>
                  </span>
                  <span className="row-start-2 col-span-3 @2xl:row-auto @2xl:col-span-1 h-2 bg-muted rounded-full overflow-hidden">
                    <span
                      className="block rounded-full h-full bg-indigo-500"
                      style={{ width: (pct ?? 0) + "%" }}
                    />
                  </span>
                  <b className="text-right">{percent(pct)}</b>
                  <ChevronRight className="size-4" />
                </button>
              );
            })}
          </div>
        )}
      </section>
      {selected && <Breakdown item={selected} close={() => open(undefined)} />}
    </>
  );
}
export function StatisticsPage() {
  const { id, can, session } = useAccess(true);
  if (
    !id ||
    !can("reportes.ver") ||
    !can("reportes.estadisticas") ||
    !can("reportes.institucional")
  )
    return null;
  return (
    <PeriodReport<ReturnType<typeof initial>, Report>
      key={id}
      user={id}
      permissions={session.data?.permissions}
      endpoint="statistics"
      title="Estadísticas institucionales"
      description="Asistencia y puntualidad de las jornadas cerradas en el período seleccionado."
      initial={initial}
      controls={() => null}
      render={(data) => <Dashboard data={data} />}
    />
  );
}

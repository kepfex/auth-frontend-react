import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Clock3,
  Users,
  UserRoundMinus,
  ClipboardList,
  ChevronRight,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { schoolDate } from "@/features/assistant/roster";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { field, muted, panel, primary, Pager, Retry } from "../closures/common";
import { formatDate } from "../closures/model";
import { choices, empty, roomName, updateFilter, type Room } from "./daily";
import {
  initial,
  query,
  validPeriod,
  summary,
  type Data,
  type Criteria,
  type Pupil,
  type Code,
} from "./incidents";

const titles: Record<Code, string> = {
  T: "Tardanza sin justificar",
  TJ: "Tardanza justificada",
  F: "Falta sin justificar",
  FJ: "Falta justificada",
};
const fields = {
  academic_year_id: "Año escolar",
  educational_level_id: "Nivel",
  grade_id: "Grado",
  shift: "Turno",
  grade_section_id: "Aula",
};
const style = "grid min-w-0 gap-1.5 text-sm font-medium";
function Details({
  pupil: p,
  data,
  history,
  close,
}: {
  pupil: Pupil;
  data: Data;
  history: boolean;
  close: () => void;
}) {
  const dates = new Set(p.events.map((e) => e.date)).size;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="pr-6">{p.name}</DialogTitle>
          <DialogDescription>
            {p.student_code} · {formatDate(data.from)} – {formatDate(data.to)}
          </DialogDescription>
        </DialogHeader>
        <p>
          Incidencias filtradas <b>{p.total}</b> · Fechas afectadas{" "}
          <b>{dates}</b>
        </p>
        <div className="overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700 min-h-0">
          {[...p.events].reverse().map((e, i) => {
            const r = data.rooms.find((r) => r.id === e.room_id);
            return (
              <div key={i} className="py-3 flex gap-3 items-start">
                <span
                  className={
                    "shrink-0 rounded-lg text-center font-semibold w-9 py-2 " +
                    (e.code.startsWith("F")
                      ? "bg-rose-50 text-rose-800"
                      : "bg-amber-50 text-amber-900")
                  }
                >
                  {e.code}
                </span>
                <div>
                  <b>{formatDate(e.date)}</b>
                  <p>{titles[e.code]}</p>
                  {r && (
                    <p className={muted}>
                      {r.level} · {roomName(r)} · {r.shift}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {history && (
          <Button asChild className={primary}>
            <Link
              to={
                "/admin/reports/individual?student_id=" +
                p.student_id +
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
function Count({ n, j, label }: { n: number; j: number; label: string }) {
  return (
    <div className="text-sm">
      <span className="@3xl:hidden block text-xs text-muted-foreground">
        {label}
      </span>
      <b>{n + j}</b>
      <span className="text-muted-foreground text-xs block">
        {j} con justificación
      </span>
    </div>
  );
}
function Results({
  data,
  history,
  change,
}: {
  data: Data;
  history: boolean;
  change: (page: number) => void;
}) {
  const [selected, select] = useState<number>();
  const res = data.result;
  if (!res)
    return (
      <p role="status" className={panel + " p-6"}>
        No hay aulas disponibles para este período.
      </p>
    );
  const pupil = res.items.find((p) => p.student_id === selected);
  const counts = summary(res.totals);
  const rooms = new Map(data.rooms.map((r) => [r.id, r]));
  const row =
    "grid grid-cols-2 @3xl:grid-cols-[minmax(0,2fr)_1fr_1fr_0.6fr_24px] gap-3 items-center px-5";
  return (
    <>
      <p className={muted}>
        {formatDate(data.from)} – {formatDate(data.to)} ·{" "}
        {data.scope === "assigned"
          ? "Solo fechas y aulas asignadas"
          : "Alcance institucional"}{" "}
        · Jornadas pendientes {res.pending} · Por revisar {res.review}
      </p>
      <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
        {[
          {
            title: "Estudiantes",
            value: res.total,
            Icon: Users,
            color: "text-indigo-600",
          },
          {
            title: "Tardanzas",
            value: counts.late,
            Icon: Clock3,
            color: "text-amber-600",
          },
          {
            title: "Faltas",
            value: counts.absent,
            Icon: UserRoundMinus,
            color: "text-rose-600",
          },
          {
            title: "Sin justificar",
            value: counts.unjustified,
            Icon: ClipboardList,
            color: "text-violet-600",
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
          <h2 className="font-semibold">Seguimiento por estudiante</h2>
          <p className={muted}>
            Ordenado de mayor a menor total. Selecciona una fila para revisar
            las fechas.
          </p>
        </div>
        {!res.total ? (
          <p role="status" className="p-6 text-center">
            Sin incidencias para estos filtros.
          </p>
        ) : (
          <>
            <div
              className={
                row + " hidden @3xl:grid py-3 bg-muted/60 text-sm font-medium"
              }
            >
              <span>Estudiante y aula</span>
              <span>Tardanzas</span>
              <span>Faltas</span>
              <span>Total</span>
            </div>
            {res.items.map((p) => {
              const seen = [...new Set(p.events.map((e) => e.room_id))]
                .map((id) => rooms.get(id))
                .filter((r): r is Room => !!r);
              return (
                <button
                  key={p.student_id}
                  className={
                    row +
                    " border-t border-slate-200 dark:border-slate-700 py-4 text-left w-full hover:bg-muted/50"
                  }
                  onClick={() => select(p.student_id)}
                >
                  <div className="col-span-2 @3xl:col-span-1 min-w-0">
                    <strong className="text-sm break-words">{p.name}</strong>
                    <p className={muted}>
                      {p.student_code} ·{" "}
                      {seen
                        .map((r) => r.level + " · " + roomName(r))
                        .join(" / ")}
                    </p>
                  </div>
                  <Count n={p.T} j={p.TJ} label="Tardanzas" />
                  <Count n={p.F} j={p.FJ} label="Faltas" />
                  <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    <span className="@3xl:hidden">Total </span>
                    {p.total}
                  </span>
                  <ChevronRight className="size-4 justify-self-end" />
                </button>
              );
            })}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              <Pager
                page={res.page}
                last={res.last_page}
                total={res.total}
                change={change}
              />
            </div>
          </>
        )}
      </section>
      {pupil && (
        <Details
          data={data}
          pupil={pupil}
          close={() => select(undefined)}
          history={history}
        />
      )}
    </>
  );
}
export function IncidentsPage() {
  const { id, can, session } = useAccess(true);
  if (!id || !can("reportes.ver") || !can("reportes.incidencias")) return null;
  return (
    <Report
      key={id}
      user={id}
      permissions={session.data?.permissions}
      history={can("reportes.individual")}
    />
  );
}
function Report({
  user,
  history,
  permissions,
}: {
  user: number;
  history: boolean;
  permissions?: string[];
}) {
  const today = schoolDate(new Date()).iso;
  const [draft, set] = useState(() => initial(today));
  const [filters, apply] = useState(draft);
  const [page, change] = useState(1);
  const [more, toggle] = useState(false);
  const params = query(filters, page);
  const report = useQuery({
    queryKey: ["incidents", user, permissions, params],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Data }>("/attendance-reports/incidents", {
          params,
          signal,
        })
      ).data.data,
    retry: false,
    gcTime: 0,
    refetchInterval: 60000,
  });
  const data = report.data;
  const options = choices(data?.rooms ?? [], data?.year_id ?? null, {
    ...empty,
    ...draft,
  });
  const valid = validPeriod(draft.from, draft.to, today);
  const dirty = JSON.stringify(draft) !== JSON.stringify(filters);
  const datesChanged = draft.from !== filters.from || draft.to !== filters.to;
  function update(k: keyof Criteria, value: string) {
    set({ ...draft, [k]: value });
  }
  function submit(next: Criteria) {
    set(next);
    apply(next);
    change(1);
    if (JSON.stringify(next) === JSON.stringify(filters) && page === 1)
      void report.refetch();
  }
  return (
    <div className="@container mx-auto max-w-7xl min-w-0 space-y-4">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          Tardanzas y faltas
        </h1>
        <p className={muted}>
          Cada entrada tardía cuenta una vez y cada falta corresponde a una
          jornada cerrada.
        </p>
      </header>
      <form
        className={panel + " p-4 space-y-4"}
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) submit(draft);
        }}
      >
        <div className="grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-5 gap-3">
          {(["from", "to"] as const).map((k) => (
            <label key={k} className={style}>
              {k === "from" ? "Desde" : "Hasta"}
              <input
                className={field + " w-full"}
                type="date"
                required
                max={today}
                value={draft[k]}
                onChange={(e) =>
                  set({
                    ...draft,
                    academic_year_id: "",
                    educational_level_id: "",
                    grade_id: "",
                    shift: "",
                    grade_section_id: "",
                    [k]: e.target.value,
                  })
                }
              />
            </label>
          ))}
          <label className={style}>
            Incidencia
            <select
              aria-label="Incidencia"
              className={field}
              value={draft.kind}
              onChange={(e) => update("kind", e.target.value)}
            >
              <option value="">Todas</option>
              <option value="T">Tardanzas</option>
              <option value="F">Faltas</option>
            </select>
          </label>
          <label className={style}>
            Justificación
            <select
              aria-label="Justificación"
              className={field}
              value={draft.justified}
              onChange={(e) => update("justified", e.target.value)}
            >
              <option value="">Todas</option>
              <option value="0">Sin justificar</option>
              <option value="1">Justificadas</option>
            </select>
          </label>
          <label className={style}>
            Mínimo por estudiante
            <input
              type="number"
              className={field}
              min={1}
              max={999}
              required
              value={draft.minimum}
              onChange={(e) => update("minimum", e.target.value)}
            />
          </label>
        </div>
        {more &&
          (datesChanged ? (
            <p className={muted}>
              Aplica el nuevo período para actualizar las aulas disponibles.
            </p>
          ) : (
            <div className="grid gap-3 @md:grid-cols-2 @4xl:grid-cols-5">
              {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
                <label key={k} className={style}>
                  {fields[k]}
                  <select
                    aria-label={fields[k]}
                    className={field}
                    value={
                      draft[k] ||
                      (k === "academic_year_id"
                        ? String(data?.year_id ?? "")
                        : "")
                    }
                    onChange={(e) => {
                      const {
                        academic_year_id,
                        educational_level_id,
                        grade_id,
                        shift,
                        grade_section_id,
                      } = updateFilter(
                        { ...empty, ...draft },
                        k,
                        e.target.value,
                      );
                      set({
                        ...draft,
                        academic_year_id,
                        educational_level_id,
                        grade_id,
                        shift,
                        grade_section_id,
                      });
                    }}
                  >
                    {k !== "academic_year_id" && (
                      <option value="">Todos</option>
                    )}
                    {Array.from(options[k], ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ))}
        <div className="flex gap-2 flex-wrap items-center">
          <input
            type="search"
            aria-label="Buscar estudiante"
            placeholder="Nombre o código del estudiante"
            className={field + " flex-1 basis-60"}
            maxLength={80}
            value={draft.q}
            onChange={(e) => update("q", e.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            aria-expanded={more}
            onClick={() => toggle(!more)}
          >
            <SlidersHorizontal />
            Aulas
            {Object.keys(fields).some((k) => draft[k as keyof Criteria])
              ? " •"
              : ""}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => submit(initial(today))}
          >
            <RotateCcw />
            Limpiar
          </Button>
          <Button
            type="submit"
            className={primary}
            disabled={!valid || report.isFetching}
          >
            Aplicar
          </Button>
        </div>
        {!valid && (
          <p role="alert">
            Elige un período de hasta 93 días, en orden y sin fechas futuras.
          </p>
        )}
      </form>
      {dirty ? (
        <p role="status" className={muted}>
          Aplica los cambios para consultar los resultados.
        </p>
      ) : report.isError ? (
        <Retry retry={() => report.refetch()} />
      ) : !data ? (
        <p role="status">Consultando jornadas…</p>
      ) : (
        <Results data={data} history={history} change={change} />
      )}
    </div>
  );
}

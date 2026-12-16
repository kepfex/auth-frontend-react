import { isAxiosError } from "axios";
import { reportFields, inScope } from "./academic-scope";
import { AcademicContext } from "@/components/shared/AcademicContext";
import { useReportScope } from "./ReportScope";
import { ExportButtons } from "./ExportButtons";
import { useEffect, useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  CircleCheck,
  CircleMinus,
  CircleDashed,
  Clock3,
  ChevronRight,
  Search,
  RefreshCw,
  RotateCcw,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/api/client";
import { schoolDate } from "@/features/assistant/roster";
import { useAccess } from "@/features/users/accounts";
import { getApiErrorMessage } from "@/utils/api-error";
import { field, panel, muted, Pager } from "../closures/common";
import { formatDate } from "../closures/model";
import {
  labels,
  roomName,
  hours,
  empty,
  choices,
  updateFilter,
  type Row,
  type Report,
  type Metrics,
  type Filters,
} from "./daily";
import { DayBadge, DayDetail } from "./DayDetail";

const fields = {
  academic_year_id: "Año académico",
  educational_level_id: "Nivel",
  grade_id: "Grado",
  shift: "Turno",
  grade_section_id: "Sección",
};
function Indicators({ m }: { m: Metrics }) {
  const cards = [
    {
      title: "Presentes",
      value: m.complete,
      Icon: CircleCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      title: "Parciales",
      value: m.partial,
      Icon: CircleMinus,
      color: "text-amber-700 bg-amber-50",
    },
    {
      title: "Ausentes",
      value: m.absent,
      Icon: Users,
      color: "text-rose-600 bg-rose-50",
    },
    {
      title: "Pendientes",
      value: m.pending,
      Icon: CircleDashed,
      color: "text-indigo-600 bg-indigo-50",
    },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3">
        {cards.map(({ title, value, Icon, color }) => (
          <div key={title} className={panel + " p-3 @xl:p-4"}>
            <div className="flex justify-between items-center text-sm font-medium gap-1">
              {title}
              <span className={"rounded-full p-1.5 " + color}>
                <Icon className="size-4" />
              </span>
            </div>
            <p className="font-bold text-2xl tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-x-5 gap-y-2 text-sm flex-wrap items-center">
        <strong>
          Presencia{" "}
          {m.percentages.presence === null
            ? "—"
            : m.percentages.presence.toLocaleString("es-PE") + " %"}
        </strong>
        <span className={muted}>
          {m.closed} {m.closed === 1 ? "jornada cerrada" : "jornadas cerradas"}{" "}
          · Incluye parciales
        </span>
        <span className="flex gap-1 items-center">
          <Clock3 className="size-4" /> Tardanzas{" "}
          {m.incidents.T + m.incidents.TJ}
        </span>
        <span>Salidas anticipadas {m.incidents.SA}</span>
        <span>Faltas justificadas {m.days.FJ}</span>
        {m.review_count > 0 && (
          <strong className="text-amber-700 dark:text-amber-400">
            {m.review_count} por revisar
          </strong>
        )}
        {m.days.NL > 0 && <span>{m.days.NL} en día no lectivo</span>}
        {m.days.NM > 0 && <span>{m.days.NM} sin matrícula vigente</span>}
      </div>
    </div>
  );
}

export function DailyReportPage() {
  const { id, can } = useAccess(true);
  if (!id || !can("reportes.ver") || !can("reportes.diario")) return null;
  return <ReportView key={id} user={id} />;
}

function ReportView({ user }: { user: number }) {
  const scope = useReportScope();
  const today = (scope?.last ?? schoolDate(new Date()).iso);
  const [date, setDate] = useState(today);
  const defaults = { ...empty, ...scope?.ids };
  const [filters, set] = useState(defaults);
  const [search, type] = useState("");
  const [page, change] = useState(1);
  const [detail, show] = useState<Row | null>(null);
  useEffect(() => {
    if (search.trim() === filters.q) return;
    const timer = setTimeout(() => {
      set((f) => ({ ...f, q: search.trim() }));
      change(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, filters.q]);
  function reset() {
    set(defaults);
    type("");
    change(1);
    show(null);
  }
  function update(key: keyof Filters, value: string) {
    set((f) => updateFilter(f, key, value));
    change(1);
  }
  const valid = Boolean(date) && date <= today && (!scope || date >= scope.start);
  const params = {
    date,
    page,
    per_page: 10,
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "")),
  };
  const query = useQuery({
    queryKey: ["daily-report", user, params],
    enabled: valid,
    retry: false,
    gcTime: 0,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Report }>("/attendance-reports/daily", {
          params,
          signal,
        })
      ).data.data,
  });
  const data =
    valid && query.data?.date === date && !query.isError
      ? query.data
      : undefined;
  const rooms = inScope(data?.rooms ?? [], scope);
  const options = choices(rooms, data?.year_id ?? null, filters);
  const result = data?.result;
  const selected = result?.items.find(
    (r) => r.student_code === detail?.student_code,
  );
  const room = rooms.find((r) => r.id === selected?.room_id);
  const loading =
    query.isPlaceholderData || query.isPending || search.trim() !== filters.q;
  return (
    <section className="@container mx-auto max-w-7xl min-w-0 space-y-5">
      <header className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Asistencia diaria
          </h1>
          <p className={muted}>
            Consulta las marcaciones y el estado de cada jornada.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {!loading && result && (
            <ExportButtons report="daily" params={params} />
          )}
          <Button variant="outline" onClick={reset}>
            <RotateCcw />
            Limpiar filtros
          </Button>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={() => query.refetch()}
            disabled={!valid || query.isFetching}
          >
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
            Actualizar
          </Button>
        </div>
      </header>
      {scope && <AcademicContext />}
      <div
        className={
          panel +
          " p-4 grid gap-3 grid-cols-1 @xs:grid-cols-2 @2xl:grid-cols-3 " + (scope ? "@4xl:grid-cols-4" : "@5xl:grid-cols-6")
        }
      >
        <label className="grid gap-1.5 min-w-0 text-sm font-medium">
          Fecha escolar
          <input
            className={field + " w-full"}
            type="date"
            min={scope?.start} max={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              reset();
            }}
          />
        </label>
        {reportFields(fields, scope).map((key) => (
          <label className="grid gap-1.5 min-w-0 text-sm font-medium" key={key}>
            {fields[key]}
            <select
              aria-label={fields[key]}
              className={field + " w-full"}
              value={
                filters[key] ||
                (key === "academic_year_id" ? String(data?.year_id ?? "") : "")
              }
              disabled={!options[key].size}
              onChange={(e) => update(key, e.target.value)}
            >
              {(key !== "academic_year_id" || !data?.year_id) && (
                <option value="">
                  {key === "academic_year_id"
                    ? "Sin año"
                    : key === "grade_section_id"
                      ? filters.grade_id ? "Todas" : "Primero elige grado"
                      : "Todos"}
                </option>
              )}
              {Array.from(options[key], ([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2 items-center">
          <div className="relative">
            <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
            <input
              type="search"
              maxLength={100}
              aria-label="Buscar estudiante"
              placeholder="Apellidos, nombres o código"
              className={field + " pl-9 w-full @md:w-72"}
              value={search}
              onChange={(e) => type(e.target.value)}
            />
          </div>
        </div>
        <select
          aria-label="Estado o incidencia"
          value={filters.status}
          className={field}
          onChange={(e) => update("status", e.target.value)}
        >
          <option value="">Todos los estados e incidencias</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {!valid ? (
        <p role="alert">Elige una fecha válida dentro del año seleccionado.</p>
      ) : scope && isAxiosError(query.error) && query.error.response?.status === 404 ? (
        <p role="status">No hay aulas disponibles para esta fecha y nivel. Prueba otra fecha o cambia el nivel.</p>
      ) : query.isError ? (
        <div role="alert" className={panel + " p-6"}>
          {getApiErrorMessage(
            query.error,
            "No se pudo consultar la asistencia.",
          )}{" "}
          <Button variant="outline" onClick={() => query.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : loading ? (
        <p role="status" className="text-center py-12">
          Consultando asistencia…
        </p>
      ) : !result ? (
        <div className={panel + " p-8 text-center"}>
          {data?.scope === "assigned"
            ? "No tienes aulas asignadas en esta fecha."
            : "No hay aulas para la fecha seleccionada."}
        </div>
      ) : (
        <>
          <Indicators m={result.metrics} />
          <div className={panel + " overflow-hidden"}>
            <div className="flex justify-between gap-2 flex-wrap items-center border-b border-slate-200 dark:border-slate-700 p-4">
              <h2 className="font-semibold">
                Estudiantes · {formatDate(date)}
              </h2>
              <span className={muted}>
                {data?.scope === "assigned"
                  ? "Mis aulas asignadas"
                  : "Alcance institucional"}{" "}
                · {result.total}{" "}
                {result.total === 1 ? "resultado" : "resultados"}
              </span>
            </div>
            {!result.total ? (
              <p className="p-8 text-center text-muted-foreground">
                No hay estudiantes que coincidan con los filtros.
              </p>
            ) : (
              <>
                <div className="hidden @4xl:grid grid-cols-[2fr_1.25fr_1.15fr_1.15fr_1.5fr_20px] px-4 py-3 gap-3 text-xs text-muted-foreground font-semibold bg-muted/50">
                  <span>Estudiante</span>
                  <span>Aula</span>
                  <span>Entradas</span>
                  <span>Salidas</span>
                  <span>Estado e incidencias</span>
                </div>
                {result.items.map((row) => {
                  const classroom = rooms.find((r) => r.id === row.room_id);
                  return (
                    <button
                      key={row.student_code}
                      type="button"
                      aria-label={"Ver detalle de " + row.name}
                      className="grid w-full text-left grid-cols-2 @4xl:grid-cols-[2fr_1.25fr_1.15fr_1.15fr_1.5fr_20px] items-center gap-3 text-sm p-4 border-t border-slate-200 dark:border-slate-700 hover:bg-muted/50 focus-visible:outline-indigo-500 focus-visible:-outline-offset-2"
                      onClick={() => show(row)}
                    >
                      <span className="col-span-2 @4xl:col-span-1 min-w-0 break-words">
                        <strong className="font-semibold">{row.name}</strong>
                        <span className="block text-xs mt-1 text-muted-foreground">
                          {row.student_code}
                          {row.corrections > 0 ? " · Corregida" : ""}
                        </span>
                      </span>
                      <span className="col-span-2 @4xl:col-span-1">
                        {classroom && roomName(classroom)}
                        <span className="block text-xs text-muted-foreground">
                          {classroom?.level} · {classroom?.shift}
                        </span>
                      </span>
                      {(["entry", "exit"] as const).map((k) => (
                        <span key={k} className="tabular-nums">
                          <span className="@4xl:hidden text-xs text-muted-foreground block">
                            {k === "entry" ? "Entradas" : "Salidas"}
                          </span>
                          {hours(row, k)}
                        </span>
                      ))}
                      <span>
                        <DayBadge code={row.code} />
                        {row.incidents.length > 0 && (
                          <span className="block text-xs mt-1 text-amber-700 dark:text-amber-300">
                            {row.incidents.map((i) => labels[i]).join(" · ")}
                          </span>
                        )}
                      </span>
                      <ChevronRight className="size-4 justify-self-end text-muted-foreground" />
                    </button>
                  );
                })}
                <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                  <Pager
                    total={result.total}
                    page={result.page}
                    last={result.last_page}
                    change={change}
                  />
                </div>
              </>
            )}
          </div>
          {selected && room && (
            <DayDetail
              row={selected}
              room={room}
              date={date}
              close={() => show(null)}
            />
          )}
        </>
      )}
    </section>
  );
}

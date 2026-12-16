import { isAxiosError } from "axios";
import { reportFields, forPeriod } from "./academic-scope";
import { AcademicContext } from "@/components/shared/AcademicContext";
import { useReportScope } from "./ReportScope";
import { ExportButtons } from "./ExportButtons";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { apiClient } from "@/api/client";
import { schoolDate } from "@/features/assistant/roster";
import { Button } from "@/components/ui/button";
import { field, muted, panel, primary, Retry } from "../closures/common";
import { choices, empty, updateFilter, type Room } from "./daily";
import { query, validPeriod } from "./incidents";
const fields = {
  academic_year_id: "Año escolar",
  educational_level_id: "Nivel",
  grade_id: "Grado",
  shift: "Turno",
  grade_section_id: "Sección",
};
export const style = "grid min-w-0 gap-1.5 text-sm font-medium";

type Base = { from: string; to: string; q: string } & Record<
  keyof typeof fields,
  string
>;
export function PeriodReport<
  C extends Base,
  Data extends { rooms: Room[]; year_id: number | null; result: unknown },
>({
  user,
  permissions,
  endpoint,
  initial,
  title,
  description,
  controls,
  render,
}: {
  user: number;
  permissions?: string[];
  endpoint: "incidents" | "justifications" | "statistics" | "risk";
  initial: (today: string) => C;
  title: string;
  description: string;
  controls: (
    draft: C,
    update: (k: keyof C, value: string) => void,
  ) => ReactNode;
  render: (data: Data, change: (page: number) => void) => ReactNode;
}) {
  const scope = useReportScope();
  const today = (scope?.last ?? schoolDate(new Date()).iso);
  const [draft, set] = useState(() => forPeriod(initial(today), scope));
  const [filters, apply] = useState(draft);
  const [page, change] = useState(1);
  const [more, toggle] = useState(false);
  const stats = endpoint === "statistics";
  const params = stats
    ? Object.fromEntries(
        Object.entries(filters).filter(([k, v]) => k !== "q" && v !== ""),
      )
    : query(filters, page);
  const report = useQuery({
    queryKey: [endpoint, user, permissions, params],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Data }>("/attendance-reports/" + endpoint, {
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
  const selection =
    draft.grade_section_id ? [options.grade_id.get(draft.grade_id), options.grade_section_id.get(draft.grade_section_id)].filter(Boolean).join(" · ") :
    [
      options.grade_id.get(draft.grade_id),
      !scope && options.educational_level_id.get(draft.educational_level_id),
      draft.shift,
    ]
      .filter(Boolean)
      .join(" · ");
  const valid = validPeriod(draft.from, draft.to, today) && (!scope || draft.from >= scope.start);
  const dirty = JSON.stringify(draft) !== JSON.stringify(filters);
  const datesChanged = draft.from !== filters.from || draft.to !== filters.to;
  function update(k: keyof C, value: string) {
    set({ ...draft, [k]: value });
  }
  function submit(next: C) {
    set(next);
    apply(next);
    change(1);
    if (JSON.stringify(next) === JSON.stringify(filters) && page === 1)
      void report.refetch();
  }
  return (
    <div className="@container mx-auto max-w-7xl min-w-0 space-y-4">
      <header className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className={muted}>{description}</p>
        </div>
        {!dirty && !report.isError && data?.result != null && (
          <ExportButtons
            report={endpoint}
            params={params as Record<string, string | number>}
          />
        )}
      </header>
      {scope && <AcademicContext />}
      <form
        className={
          panel +
          (stats
            ? " p-4 grid @3xl:grid-cols-[1fr_auto] gap-3 items-end"
            : " p-4 space-y-4")
        }
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) submit(draft);
        }}
      >
        <div
          className={
            "grid grid-cols-1 @md:grid-cols-2 gap-3 " +
            (stats
              ? ""
              : endpoint === "incidents"
                ? "@4xl:grid-cols-5"
                : "@4xl:grid-cols-4")
          }
        >
          {(["from", "to"] as const).map((k) => (
            <label key={k} className={style}>
              {k === "from" ? "Desde" : "Hasta"}
              <input
                className={field + " w-full"}
                type="date"
                required
                min={scope?.start} max={today}
                value={draft[k]}
                onChange={(e) =>
                  set({
                    ...draft,
                    academic_year_id: scope?.ids.academic_year_id ?? "",
                    educational_level_id: scope?.ids.educational_level_id ?? "",
                    grade_id: "",
                    shift: "",
                    grade_section_id: "",
                    [k]: e.target.value,
                  })
                }
              />
            </label>
          ))}
          {controls(draft, update)}
        </div>
        {more &&
          (datesChanged ? (
            <p className={muted + (stats ? " @3xl:col-span-2 order-last" : "")}>
              Aplica el nuevo período para actualizar las aulas disponibles.
            </p>
          ) : (
            <div
              className={
                "grid gap-3 @md:grid-cols-2 " + (scope ? "@4xl:grid-cols-3" : "@4xl:grid-cols-5") +
                (stats ? " @3xl:col-span-2 order-last" : "")
              }
            >
              {reportFields(fields, scope).map((k) => (
                <label key={k} className={style}>
                  {fields[k]}
                  <select
                    aria-label={fields[k]}
                    className={field}
                    disabled={k === "grade_section_id" && !options[k].size}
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
                      <option value="">{k === "grade_section_id" ? draft.grade_id ? "Todas" : "Primero elige grado" : "Todos"}</option>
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
          {!stats && (
            <input
              type="search"
              aria-label="Buscar estudiante"
              placeholder="Nombre o código del estudiante"
              className={field + " flex-1 basis-60"}
              maxLength={80}
              value={draft.q}
              onChange={(e) => update("q", e.target.value)}
            />
          )}
          <Button
            type="button"
            variant="outline"
            aria-expanded={more}
            onClick={() => toggle(!more)}
          >
            <SlidersHorizontal />
            Aulas
            {reportFields(fields, scope).some((k) => draft[k as keyof C]) ? " •" : ""}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => submit(forPeriod(initial(today), scope))}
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
        {(stats || endpoint === "risk") && !dirty && !more && selection && (
          <p className={muted + " @3xl:col-span-2"}>
            Filtro aplicado al panel · {selection}
          </p>
        )}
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
      ) : scope && isAxiosError(report.error) && report.error.response?.status === 404 ? (
        <p role="status">No hay aulas disponibles para el período y nivel seleccionados. Revisa las fechas o limpia los filtros.</p>
      ) : report.isError ? (
        <Retry retry={() => report.refetch()} />
      ) : !data ? (
        <p role="status">Consultando jornadas…</p>
      ) : (
        render(data, change)
      )}
    </div>
  );
}

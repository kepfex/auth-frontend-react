import { AcademicContext } from "@/components/shared/AcademicContext";
import { useReportScope } from "./ReportScope";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Search, RefreshCw, ChevronRight } from "lucide-react";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { useDebounce } from "@/hooks/useDebounce";
import { Button } from "@/components/ui/button";
import { panel, field, muted, Retry } from "../closures/common";
import { type Data, initials } from "./individual";
import { StudentHistory } from "./StudentHistory";

const opts = { retry: false, gcTime: 0, refetchInterval: 60000 } as const;
async function fetchData(
  signal: AbortSignal,
  params: Record<string, string> = {},
) {
  return (
    await apiClient.get<{ data: Data }>("/attendance-reports/individual", {
      params,
      signal,
    })
  ).data.data;
}
export function IndividualPage() {
  const { id, can, session } = useAccess(true);
  if (!id || !can("reportes.ver") || !can("reportes.individual")) return null;
  return <Report key={id} user={id} permissions={session.data?.permissions} />;
}
function Report({
  user,
  permissions,
}: {
  user: number;
  permissions?: string[];
}) {
  const scope = useReportScope();
  const [params, change] = useSearchParams();
  const [term, setTerm] = useState("");
  const q = useDebounce(term.trim(), 350);
  const years = useQuery({
    ...opts,
    enabled: !scope,
    queryKey: ["individual-years", user, permissions],
    queryFn: ({ signal }) => fetchData(signal),
  });
  const year = scope ? Number(scope.ids.academic_year_id) :
    years.data?.years.find(
      (y) => String(y.id) === params.get("academic_year_id"),
    )?.id ?? years.data?.year_id;
  const student = scope && (
    (params.has("academic_year_id") && params.get("academic_year_id") !== scope.ids.academic_year_id) ||
    (params.has("educational_level_id") && params.get("educational_level_id") !== scope.ids.educational_level_id)
  ) ? "" : params.get("student_id") || "";
  function select(id: string, y = String(year)) {
    setTerm("");
    change({ academic_year_id: y, ...scope?.ids, ...(id ? { student_id: id } : {}) });
  }
  const searching = !student && term.trim().length >= 2;
  const result = useQuery({
    ...opts,
    queryKey: [
      "individual",
      user,
      permissions,
      year,
      scope?.ids.educational_level_id,
      student,
      student ? "" : q,
    ],
    enabled: !!year && (!!student || (searching && q === term.trim())),
    queryFn: ({ signal }) =>
      fetchData(signal, {
        academic_year_id: String(year),
        ...scope?.ids,
        ...(student ? { student_id: student } : { q }),
      }),
  });
  const data = result.data;
  return (
    <div className="@container mx-auto max-w-7xl min-w-0 space-y-5">
      <header className="flex justify-between items-center gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Historial del estudiante
          </h1>
          <p className={muted}>
            Asistencia por año escolar y detalle de cada jornada.
          </p>
        </div>
        {student && year && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Actualizar historial"
            disabled={result.isFetching}
            onClick={() => result.refetch()}
          >
            <RefreshCw className={result.isFetching ? "animate-spin" : ""} />
          </Button>
        )}
      </header>
      {scope && <AcademicContext />}
      {!scope && years.isError ? (
        <Retry retry={() => years.refetch()} />
      ) : !scope && years.isPending ? (
        <p role="status">Cargando años…</p>
      ) : !year ? (
        <p>No hay años escolares iniciados.</p>
      ) : (
        <>
          <div className={panel + " p-4 flex flex-wrap items-end gap-4"}>
            {!scope && <label className="grid gap-1 text-sm font-medium grow @sm:grow-0">
              Año escolar
              <select
                className={field}
                value={year}
                onChange={(e) => select(student, e.target.value)}
              >
                {years.data?.years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </select>
            </label>}
            {student ? (
              <Button
                variant="outline"
                className="h-10"
                onClick={() => select("")}
              >
                <Search />
                Cambiar estudiante
              </Button>
            ) : (
              <label className="grid min-w-0 flex-1 basis-60 gap-1 text-sm font-medium">
                Buscar estudiante
                <input
                  type="search"
                  className={field + " w-full"}
                  autoComplete="off"
                  placeholder="Apellidos, nombres o código"
                  maxLength={80}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              </label>
            )}
          </div>
          {!student && !searching ? (
            <p className={muted}>
              Escribe al menos dos caracteres para buscar en las matrículas a tu
              alcance.
            </p>
          ) : result.isPending || (!student && q !== term.trim()) ? (
            <p role="status">Consultando…</p>
          ) : result.isError ? (
            isAxiosError(result.error) &&
            result.error.response?.status === 404 ? (
              <p role="alert">
                No se encontró una matrícula con jornadas autorizadas para este
                año.
              </p>
            ) : (
              <Retry retry={() => result.refetch()} />
            )
          ) : student ? (
            data?.profile && (
              <StudentHistory
                key={year + "-" + student}
                year={year}
                levelId={scope?.ids.educational_level_id}
                profile={data.profile}
                assigned={data.scope === "assigned"}
              />
            )
          ) : (
            <>
              <p className={muted} role="status">
                {!data?.matches.length
                  ? "No hay coincidencias para este año."
                  : data.more
                    ? "Se muestran 20 coincidencias. Escribe más caracteres para afinar la búsqueda."
                    : "Selecciona un estudiante para consultar su historial."}
              </p>
              <div className="grid gap-3 @2xl:grid-cols-2">
                {data?.matches.map((s) => (
                  <button
                    key={s.id}
                    className={
                      panel +
                      " flex items-center gap-3 p-4 text-left hover:border-indigo-500"
                    }
                    onClick={() => select(String(s.id))}
                  >
                    <span className="rounded-full bg-indigo-50 text-indigo-700 p-3 font-semibold">
                      {initials(s.name)}
                    </span>
                    <span className="grow break-words font-medium">
                      {s.name}
                      <span className={"block " + muted}>{s.student_code}</span>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

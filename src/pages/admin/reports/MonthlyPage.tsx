import { reportFields, inScope } from "./academic-scope";
import { AcademicContext } from "@/components/shared/AcademicContext";
import { useReportScope } from "./ReportScope";
import { ExportButtons } from "./ExportButtons";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  RefreshCw,
  CalendarDays,
  Users,
  CalendarCheck,
  CircleMinus,
  ChartNoAxesCombined,
} from "lucide-react";
import { useAccess } from "@/features/users/accounts";
import { schoolDate } from "@/features/assistant/roster";
import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { field, muted, panel, Retry } from "../closures/common";
import {
  choices,
  empty,
  updateFilter,
  roomName,
  type Row,
  type Room,
  type Filters,
} from "./daily";
import { DayDetail } from "./DayDetail";
import { MonthlyGrid } from "./MonthlyGrid";
import { percent, type Pupil, type Monthly } from "./monthly";

const endpoint = "/attendance-reports/monthly";
const opts = { gcTime: 0, retry: false, refetchOnWindowFocus: false } as const;
type Selection = { pupil: Pupil; date: string };
function Detail({
  selected,
  room,
  close,
  user,
}: {
  selected: Selection;
  room: Room;
  close: () => void;
  user: number;
}) {
  const { pupil, date } = selected;
  const params = {
    date,
    month: date.slice(0, 7),
    enrollment_id: pupil.enrollment_id,
    grade_section_id: room.id,
  };
  const q = useQuery({
    ...opts,
    queryKey: ["monthly-cell", user, params],
    queryFn: async ({ signal }) =>
      (await apiClient.get<{ data: Row }>(endpoint, { params, signal })).data
        .data,
  });
  if (q.data && !q.isError)
    return <DayDetail row={q.data} date={date} room={room} close={close} />;
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent>
        <DialogTitle>Detalle de asistencia</DialogTitle>
        <DialogDescription>{pupil.name}</DialogDescription>
        {q.isError ? (
          <Retry retry={() => q.refetch()} />
        ) : (
          <p role="status">Consultando jornada…</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function MonthlyPage() {
  const { id, can } = useAccess(true);
  if (!id || !can("reportes.ver") || !can("reportes.mensual")) return null;
  return <Report key={id} user={id} />;
}
const fields = {
  academic_year_id: "Año académico",
  educational_level_id: "Nivel",
  grade_id: "Grado",
  shift: "Turno",
  grade_section_id: "Sección",
};
function Report({ user }: { user: number }) {
  const scope = useReportScope();
  const today = (scope?.last ?? schoolDate(new Date()).iso).slice(0, 7);
  const [month, setMonth] = useState(today);
  const defaults = { ...empty, ...scope?.ids };
  const [f, set] = useState(defaults);
  const [selected, select] = useState<Selection | null>(null);
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month <= today && (!scope || month >= scope.start.slice(0, 7));
  const list = useQuery({
    ...opts,
    enabled: valid,
    queryKey: ["monthly-rooms", user, month],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Monthly }>(endpoint, {
          params: { month },
          signal,
        })
      ).data.data,
  });
  const rooms = inScope(list.data?.rooms ?? [], scope);
  const year = Number(f.academic_year_id || rooms[0]?.year_id) || null;
  const options = choices(rooms, year, f);
  const room = rooms.find((r) => String(r.id) === f.grade_section_id);
  const params = { month, grade_section_id: room?.id };
  const report = useQuery({
    ...opts,
    enabled: valid && !!room && !list.isError,
    queryKey: ["monthly-matrix", user, params],
    queryFn: async ({ signal }) =>
      (await apiClient.get<{ data: Monthly }>(endpoint, { params, signal }))
        .data.data,
  });
  function update(key: keyof Filters, value: string) {
    set(updateFilter(f, key, value));
    select(null);
  }
  const matrix = report.data?.matrix;
  const m = matrix?.metrics;
  const refresh = async () => {
    select(null);
    const next = await list.refetch();
    if (room && next.data?.rooms.some((r) => r.id === room.id) && !next.isError)
      await report.refetch();
    else set(defaults);
  };
  return (
    <section className="@container mx-auto max-w-7xl min-w-0 space-y-5">
      <header className="flex justify-between gap-3 flex-wrap items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Asistencia mensual
          </h1>
          <p className={muted}>
            Revisa las jornadas y los totales de un aula por mes.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {room && matrix && !report.isError && !list.isError && (
            <ExportButtons report="monthly" params={params} />
          )}
          <Button
            disabled={!valid || list.isFetching || report.isFetching}
            onClick={() => void refresh()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <RefreshCw
              className={
                list.isFetching || report.isFetching ? "animate-spin" : ""
              }
            />
            Actualizar
          </Button>
        </div>
      </header>
      {scope && <AcademicContext />}
      <div
        className={
          panel +
          " p-4 grid gap-3 grid-cols-1 @xs:grid-cols-2 @2xl:grid-cols-3 " + (scope ? "@4xl:grid-cols-4" : "@5xl:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_1.9fr]")
        }
      >
        <label className="grid gap-1.5 min-w-0 font-medium text-sm">
          Mes escolar
          <input
            className={field + " w-full"}
            type="month"
            min={scope?.start.slice(0, 7)} max={today}
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              set(defaults);
              select(null);
            }}
          />
        </label>
        {reportFields(fields, scope).map((key) => (
          <label key={key} className="grid gap-1.5 min-w-0 text-sm font-medium">
            {fields[key]}
            <select
              aria-label={fields[key]}
              className={field + " w-full"}
              disabled={!options[key].size}
              value={key === "academic_year_id" ? String(year ?? "") : f[key]}
              onChange={(e) => update(key, e.target.value)}
            >
              {(key !== "academic_year_id" || !year) && (
                <option value="">
                  {key === "grade_section_id"
                    ? f.grade_id ? "Elegir sección" : "Primero elige grado"
                    : key === "academic_year_id"
                      ? "Sin año"
                      : "Todos"}
                </option>
              )}
              {Array.from(options[key], ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {!valid ? (
        <p role="alert">Elige un mes válido del año seleccionado.</p>
      ) : list.isError || report.isError ? (
        <Retry retry={() => void refresh()} />
      ) : list.isPending || (room && report.isPending) ? (
        <p role="status">Consultando el registro…</p>
      ) : !room || !matrix || !m ? (
        <div className={panel + " text-center p-10 space-y-2"}>
          <CalendarDays className="size-8 text-indigo-500 mx-auto" />
          <h2 className="font-semibold">
            {rooms.length
              ? "Selecciona un aula para ver el registro"
              : "No hay aulas disponibles para este mes"}
          </h2>
          <p className={muted}>
            {list.data?.scope === "assigned"
              ? "Solo verás las fechas de tus asignaciones."
              : "Selecciona el grado y después la sección."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <h2 className="font-semibold">
                {room.level} · {roomName(room)} · {room.shift}
              </h2>
              <span className={muted}>
                {matrix.columns.length} fechas disponibles
                {report.data?.scope === "assigned"
                  ? " · Según tu asignación"
                  : ""}
              </span>
            </div>
            <div className="grid grid-cols-2 @2xl:grid-cols-4 gap-3">
              {[
                {
                  label: "Estudiantes",
                  value: matrix.students.length,
                  Icon: Users,
                  tone: "text-indigo-600 bg-indigo-50",
                },
                {
                  label: "Jornadas cerradas",
                  value: m.closed,
                  Icon: CalendarCheck,
                  tone: "text-sky-700 bg-sky-50",
                },
                {
                  label: "Ausencias",
                  value: m.absent,
                  Icon: CircleMinus,
                  tone: "text-rose-700 bg-rose-50",
                },
                {
                  label: "Presencia",
                  value: percent(m.percentages.presence),
                  Icon: ChartNoAxesCombined,
                  tone: "text-emerald-700 bg-emerald-50",
                },
              ].map(({ label, value, Icon, tone }) => (
                <div className={panel + " p-3 @xl:p-4"} key={label}>
                  <div className="flex items-center gap-1 justify-between text-sm font-medium">
                    {label}
                    <span className={"rounded-full p-1.5 " + tone}>
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <strong className="text-2xl tabular-nums">{value}</strong>
                </div>
              ))}
            </div>
            <div className={muted + " flex gap-x-5 gap-y-1 flex-wrap"}>
              <span>
                Presencia = completas y parciales sobre jornadas cerradas
              </span>
              <span>Pendientes: {m.pending}</span>
              <span>Por revisar: {m.review_count}</span>
            </div>
          </div>
          {matrix.students.length ? (
            <MonthlyGrid
              key={month + room.id}
              matrix={matrix}
              open={(pupil, date) => select({ pupil, date })}
            />
          ) : (
            <p className={panel + " text-center p-8"}>
              No hay estudiantes disponibles en el período seleccionado.
            </p>
          )}
          {selected && (
            <Detail
              user={user}
              selected={selected}
              room={room}
              close={() => select(null)}
            />
          )}
        </>
      )}
    </section>
  );
}

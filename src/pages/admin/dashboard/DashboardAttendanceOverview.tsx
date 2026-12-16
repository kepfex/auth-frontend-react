import { AlertCircle, LoaderCircle } from "lucide-react";
import { useAccess } from "@/features/users/accounts";
import { useAppContextStore } from "@/store/app-context.store";
import { AcademicContext } from "@/components/shared/AcademicContext";
import { schoolDate } from "@/features/assistant/roster";
import { useDashboardAttendance } from "./useDashboardAttendance";
import { AttendanceKpiCards } from "./components/AttendanceKpiCards";
import { AttendanceTrendChart } from "./components/AttendanceTrendChart";
import { DailyAttendanceShortcut } from "./components/DailyAttendanceShortcut";

function dateOnly(value: string) {
  return value.slice(0, 10);
}

export function DashboardAttendanceOverview() {
  const { id, can, session } = useAccess(true);
  const year = useAppContextStore((state) => state.academicYear);
  const level = useAppContextStore((state) => state.educationalLevel);
  const today = schoolDate(new Date()).iso;
  const yearStart = year ? dateOnly(year.start_date) : "";
  const yearEnd = year ? dateOnly(year.end_date) : "";
  const to = yearEnd && yearEnd < today ? yearEnd : today;
  const monthStart = to.slice(0, 8) + "01";
  const from = yearStart && yearStart > monthStart ? yearStart : monthStart;
  const hasPermission = can("reportes.ver") && can("reportes.estadisticas");
  const hasContext = !!year?.id && !!level?.id;
  const validRange = !!from && !!to && from <= to;
  const report = useDashboardAttendance({
    userId: id ?? null,
    yearId: year?.id ?? null,
    levelId: level?.id ?? null,
    from,
    to,
    enabled: !session.isPending && hasPermission && hasContext && validRange,
  });
  const timeline = report.data?.result?.timeline ?? [];
  const selectedDayMetrics = timeline.find((item) => item.date === to)?.metrics ?? null;
  const monthlyMetrics = report.data?.result?.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Resumen de asistencia</h2>
          <p className="text-sm text-muted-foreground">Indicadores diarios y evolución del período académico seleccionado.</p>
        </div>
        <AcademicContext />
      </div>

      {session.isPending ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border p-5 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" /> Cargando permisos…
        </div>
      ) : !hasContext ? (
        <div role="status" className="rounded-xl border p-5 text-sm text-muted-foreground">
          Selecciona el año académico y el nivel educativo en la barra superior para consultar los indicadores.
        </div>
      ) : !hasPermission ? (
        <div role="status" className="rounded-xl border p-5 text-sm text-muted-foreground">
          Tu cuenta no tiene permisos para consultar las estadísticas de asistencia.
        </div>
      ) : !validRange ? (
        <div role="status" className="rounded-xl border p-5 text-sm text-muted-foreground">
          El año académico seleccionado todavía no tiene un período disponible para mostrar.
        </div>
      ) : report.isPending ? (
        <div role="status" className="flex items-center gap-2 rounded-xl border p-5 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" /> Cargando estadísticas de asistencia…
        </div>
      ) : report.isError ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 p-4 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">No se pudo cargar el resumen de asistencia.</p>
            <p className="mt-1 text-muted-foreground">Verifica tus permisos y la conexión con el servidor.</p>
            <button type="button" className="mt-2 font-medium text-primary underline underline-offset-4" onClick={() => void report.refetch()}>
              Reintentar
            </button>
          </div>
        </div>
      ) : (
        <>
          <AttendanceKpiCards metrics={selectedDayMetrics} date={to} />
          <AttendanceTrendChart timeline={timeline} />
          {monthlyMetrics && (
            <p className="text-xs text-muted-foreground">
              Acumulado del mes: {monthlyMetrics.closed.toLocaleString("es-PE")} jornadas cerradas ·
              {monthlyMetrics.pending.toLocaleString("es-PE")} pendientes ·
              {monthlyMetrics.review_count.toLocaleString("es-PE")} por revisar.
            </p>
          )}
        </>
      )}

      <DailyAttendanceShortcut />
    </div>
  );
}

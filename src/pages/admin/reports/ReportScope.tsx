import { Outlet, useOutletContext } from "react-router-dom";
import { useAccess } from "@/features/users/accounts";
import { schoolDate } from "@/features/assistant/roster";
import { useAppContextStore } from "@/store/app-context.store";
import { AcademicContext } from "@/components/shared/AcademicContext";
import { academicScope, type Scope } from "./academic-scope";

export function ReportScope() {
  const { can, session } = useAccess();
  const year = useAppContextStore((s) => s.academicYear);
  const level = useAppContextStore((s) => s.educationalLevel);
  if (session.isPending) return <p role="status">Cargando permisos…</p>;
  if (session.isError)
    return (
      <button onClick={() => session.refetch()}>
        Reintentar consulta de permisos
      </button>
    );
  // Los perfiles sin selectores globales conservan las opciones autorizadas por la API.
  if (!can("configuracion.ver")) return <Outlet key="local" context={null} />;
  if (!year || !level)
    return (
      <p role="status">
        Selecciona el año y el nivel en la barra superior para consultar
        reportes.
      </p>
    );
  const scope = academicScope(year, level.id, schoolDate(new Date()).iso);
  if (scope.start > scope.last)
    return (
      <div className="space-y-3">
        <AcademicContext />
        <p role="status">
          El año seleccionado aún no ha comenzado. Elige un año anterior en la
          barra superior.
        </p>
      </div>
    );
  // Reinicia filtros, selección, paginación y diálogos antes de mostrar el nuevo contexto.
  return <Outlet key={scope.key} context={scope} />;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReportScope() {
  return useOutletContext<Scope>();
}

import { PermissionContext } from "../access-context";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAccess } from "@/features/users/accounts";
import { canVisit } from "../access";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

export function AccessBoundary() {
  const { pathname } = useLocation();
  const { can, session } = useAccess(true);
  if (session.isError)
    return (
      <section role="alert" className="space-y-3 p-6">
        <p>No se pudieron verificar tus permisos.</p>
        <Button onClick={() => session.refetch()}>Reintentar</Button>
      </section>
    );
  if (session.isPending)
    return (
      <p className="p-6" role="status">
        Verificando permisos…
      </p>
    );
  if (!canVisit(pathname, can))
    return (
      <section
        role="alert"
        className="mx-auto my-12 max-w-md space-y-4 rounded-2xl border border-slate-200 bg-card p-8 text-center shadow-sm"
      >
        <ShieldAlert className="mx-auto size-10 text-amber-600" />
        <h1 className="text-xl font-semibold">Acceso restringido</h1>
        <p className="text-sm text-slate-500">
          Tu cuenta no tiene todos los permisos necesarios para abrir esta
          página. Consulta con el administrador del colegio.
        </p>
        <Button asChild>
          <Link to="/admin">Volver al panel</Link>
        </Button>
      </section>
    );
  // Cierra formularios abiertos si cambian los permisos durante la sesión.
  return (
    <PermissionContext.Provider value={can}>
      <Outlet
        key={JSON.stringify([session.data.id, ...session.data.permissions])}
      />
    </PermissionContext.Provider>
  );
}

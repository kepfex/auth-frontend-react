import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eye,
  KeyRound,
  Search,
  ShieldCheck,
  UserPlus,
  UserRoundCheck,
  UserRoundX,
  X,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import {
  base,
  fullName,
  profiles,
  roleNames,
  useAccess,
  useRoles,
  usersKey,
  type Directory,
  type Panel,
} from "@/features/users/accounts";
import { AccountDialog } from "@/features/users/AccountDialog";
import { getApiErrorMessage } from "@/utils/api-error";

const emptyFilters = { search: "", profile_type: "", role: "", is_active: "" };
const states = { "1": "Activas", "0": "Inactivas" };

export function UsersPage() {
  const { session, can, id } = useAccess();
  if (session.isPending) return <p role="status">Comprobando acceso…</p>;
  if (session.isError)
    return (
      <Button variant="outline" onClick={() => session.refetch()}>
        Reintentar verificación de acceso
      </Button>
    );
  if (!can("usuarios.ver"))
    return (
      <p role="alert">Tu cuenta no tiene permiso para consultar usuarios.</p>
    );
  return <DirectoryView key={id} />;
}

function DirectoryView() {
  const { can, id } = useAccess();
  const roles = useRoles(can("roles.ver"));
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel | null>(null);
  const search = useDebounce(filters.search.trim(), 350);
  const filtered = Object.values(filters).some(Boolean);
  const params = {
    page,
    per_page: 15,
    search: search || undefined,
    role: filters.role || undefined,
    profile_type: filters.profile_type || undefined,
    is_active: filters.is_active || undefined,
  };
  const list = useQuery({
    queryKey: [...usersKey, id, params],
    queryFn: async ({ signal }) =>
      (await apiClient.get<Directory>(base, { params, signal })).data,
    retry: false,
    gcTime: 0,
  });
  const meta = list.data?.meta;
  function change(field: keyof typeof filters, value: string) {
    setFilters({ ...filters, [field]: value });
    setPage(1);
  }
  function clear() {
    setFilters(emptyFilters);
    setPage(1);
  }
  function filter(
    field: keyof typeof filters,
    label: string,
    choices: Record<string, string>,
  ) {
    return (
      <Select
        value={filters[field] || "all"}
        onValueChange={(v) => change(field, v === "all" ? "" : v)}
      >
        <SelectTrigger
          aria-label={label}
          className="h-10 w-full border-slate-200 dark:border-slate-700"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{label}</SelectItem>
          {Object.entries(choices).map(([key, name]) => (
            <SelectItem key={key} value={key}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }
  return (
    <section className="@container mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Usuarios</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Administra las cuentas institucionales y sus accesos.
          </p>
        </div>
        {can("usuarios.crear") && can("personas.buscar") && (
          <Button size="lg" onClick={() => setPanel({ action: "create" })}>
            <UserPlus /> Nuevo usuario
          </Button>
        )}
      </header>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-card shadow-sm dark:border-slate-800">
        <div className="grid gap-3 p-4 @2xl:grid-cols-3 @4xl:grid-cols-[minmax(250px,1fr)_auto_auto_auto]">
          <div className="relative @2xl:col-span-3 @4xl:col-span-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              aria-label="Buscar usuarios"
              className="h-10 border-slate-200 pl-9 pr-9 dark:border-slate-700"
              maxLength={120}
              placeholder="Nombre, DNI, correo o código"
              value={filters.search}
              onChange={(e) => change("search", e.target.value)}
            />
            {filters.search && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Borrar búsqueda"
                className="absolute right-1 top-1.5"
                onClick={() => change("search", "")}
              >
                <X />
              </Button>
            )}
          </div>
          {filter("profile_type", "Todos los perfiles", profiles)}
          {can("roles.ver") &&
            filter(
              "role",
              "Todos los roles",
              Object.fromEntries(
                (roles.data ?? []).map((r) => [
                  r.name,
                  roleNames[r.name] ?? r.name,
                ]),
              ),
            )}
          {filter("is_active", "Todos los estados", states)}
        </div>
        {roles.isError && (
          <button
            className="px-4 pb-3 text-sm underline"
            onClick={() => roles.refetch()}
          >
            Reintentar carga de roles
          </button>
        )}
        {filtered && (
          <div className="flex items-center justify-between gap-2 px-4 pb-3 text-sm">
            <span aria-live="polite">
              {meta ? meta.total + " resultados" : "Buscando…"}
            </span>
            <Button size="sm" variant="ghost" onClick={clear}>
              <X />
              Limpiar filtros
            </Button>
          </div>
        )}
        <div className="hidden grid-cols-[minmax(0,2fr)_1fr_1fr_100px_36px] items-center gap-4 border-y border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-600 @3xl:grid dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <span>Cuenta institucional</span>
          <span>Perfil</span>
          <span>Rol de acceso</span>
          <span>Estado</span>
          <span className="sr-only">Acciones</span>
        </div>
        {list.isPending ? (
          <p role="status" className="p-10 text-center text-sm">
            Cargando usuarios…
          </p>
        ) : list.isError ? (
          <div role="alert" className="space-y-3 p-8 text-center">
            <p>
              {getApiErrorMessage(
                list.error,
                "No se pudo cargar el directorio.",
              )}
            </p>
            <Button variant="outline" onClick={() => list.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : !list.data.data.length ? (
          <div className="p-10 text-center">
            <h2 className="font-semibold">
              {filtered
                ? "No hay coincidencias"
                : "No hay usuarios en esta página"}
            </h2>
            {(filtered || page > 1) && (
              <Button className="mt-3" variant="outline" onClick={clear}>
                Ver todos los usuarios
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.data.data.map((user) => {
              const name = fullName(user);
              const own = user.id === id;
              const StatusIcon = user.is_active ? UserRoundX : UserRoundCheck;
              return (
                <li
                  key={user.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto_36px] items-center gap-2 px-4 py-4 text-sm hover:bg-slate-50/70 @3xl:grid-cols-[minmax(0,2fr)_1fr_1fr_100px_36px] @3xl:gap-4 @3xl:px-5 dark:hover:bg-slate-800/50"
                >
                  <button
                    className="flex min-w-0 cursor-pointer items-center gap-3 rounded-lg text-left hover:text-indigo-600"
                    onClick={() => setPanel({ action: "detail", user })}
                  >
                    <span
                      aria-hidden
                      className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 @md:flex dark:bg-indigo-950 dark:text-indigo-200"
                    >
                      {name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block break-words font-semibold">
                        {name}
                        {own && " (tú)"}
                      </span>
                      <span className="block break-all text-xs text-slate-500 dark:text-slate-400">
                        {user.email}
                      </span>
                    </span>
                  </button>
                  <div className="col-span-3 row-start-2 text-xs @3xl:col-span-1 @3xl:row-auto @3xl:text-sm">
                    <span className="text-slate-500 @3xl:hidden">
                      Perfil ·{" "}
                    </span>
                    {user.available_profiles
                      .map((p) => profiles[p.type])
                      .join(", ") || "Sin perfil"}
                  </div>
                  <div className="col-span-3 row-start-3 flex flex-wrap items-center gap-1 text-xs @3xl:col-span-1 @3xl:row-auto">
                    <span className="text-slate-500 @3xl:hidden">Rol · </span>
                    {user.roles.length ? (
                      user.roles.map((r) => (
                        <span
                          key={r}
                          className="rounded-md bg-slate-100 px-2 py-1 font-medium dark:bg-slate-800"
                        >
                          {roleNames[r] ?? r}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">Sin rol</span>
                    )}
                  </div>
                  <span
                    className={
                      "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium " +
                      (user.is_active
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")
                    }
                  >
                    <span className="size-1.5 rounded-full bg-current" />
                    {user.is_active ? "Activa" : "Inactiva"}
                  </span>
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button
                        aria-label={"Acciones de " + name}
                        variant="ghost"
                        size="icon"
                      >
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                      <DropdownMenuItem
                        onSelect={() => setPanel({ action: "detail", user })}
                      >
                        <Eye />
                        Ver detalle
                      </DropdownMenuItem>
                      {can("usuarios.asignar_roles") && can("roles.ver") && (
                        <DropdownMenuItem
                          onSelect={() => setPanel({ action: "roles", user })}
                        >
                          <ShieldCheck />
                          Gestionar roles
                        </DropdownMenuItem>
                      )}
                      {can("usuarios.restablecer_clave") && (
                        <DropdownMenuItem
                          onSelect={() =>
                            setPanel({ action: "password", user })
                          }
                        >
                          <KeyRound />
                          Restablecer contraseña
                        </DropdownMenuItem>
                      )}
                      {can("usuarios.estado") && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className={user.is_active ? "text-red-600" : ""}
                            onSelect={() =>
                              setPanel({ action: "status", user })
                            }
                          >
                            <StatusIcon />
                            {user.is_active
                              ? "Desactivar cuenta"
                              : "Activar cuenta"}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}
        {meta && meta.total > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-300">
            <span>
              {meta.from}–{meta.to} de {meta.total} cuentas
            </span>
            <div className="flex items-center gap-3">
              <Button
                aria-label="Página anterior"
                size="icon-sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft />
              </Button>
              Página {page} de {meta.last_page}
              <Button
                aria-label="Página siguiente"
                size="icon-sm"
                variant="outline"
                disabled={page >= meta.last_page}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </footer>
        )}
      </div>
      {panel && (
        <AccountDialog
          panel={panel}
          close={() => setPanel(null)}
          onSaved={() => {
            if (panel.action === "create") clear();
            else if (meta?.from === meta?.to && page > 1 && filtered)
              setPage(page - 1);
          }}
        />
      )}
    </section>
  );
}

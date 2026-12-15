import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Check, LockKeyhole, Minus, Search } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { roleNames, useAccess } from "@/features/users/accounts";
import { getApiErrorMessage } from "@/utils/api-error";
import {
  differences,
  groups,
  label,
  missingRequirements,
  type Role,
} from "./matrix";

const endpoint = "/role-matrix";
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function RolesPage() {
  const { session, can, id } = useAccess();
  const matrix = useQuery({
    queryKey: ["role-matrix", id],
    enabled: can("roles.ver"),
    queryFn: async ({ signal }) =>
      (await apiClient.get<{ data: Role[] }>(endpoint, { signal })).data.data,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  if (session.isError)
    return (
      <Button onClick={() => session.refetch()}>Reintentar verificación</Button>
    );
  if (session.isPending) return <p role="status">Verificando acceso…</p>;
  if (!can("roles.ver"))
    return (
      <p role="alert">Tu cuenta no tiene permiso para consultar la matriz.</p>
    );
  if (matrix.isError)
    return (
      <Button onClick={() => matrix.refetch()}>
        Reintentar carga de permisos
      </Button>
    );
  if (matrix.isPending) return <p role="status">Cargando permisos…</p>;
  if (!matrix.data.length)
    return <p>No hay roles institucionales configurados.</p>;
  return (
    <Matrix
      key={id}
      roles={matrix.data}
      editable={can("roles.gestionar")}
      reload={() => matrix.refetch()}
    />
  );
}

function Matrix({
  roles,
  editable,
  reload,
}: {
  roles: Role[];
  editable: boolean;
  reload: () => Promise<unknown>;
}) {
  const cache = useQueryClient();
  const [name, setName] = useState(
    roles.find((r) => r.name === "secretaria")?.name ?? roles[0].name,
  );
  const [draft, setDraft] = useState<{ role: Role; values: string[] } | null>(
    null,
  );
  const role = draft?.role ?? roles.find((r) => r.name === name) ?? roles[0];
  const values = draft?.values ?? role.permissions;
  const { added, removed } = differences(role, values);
  const missing = missingRequirements(role, values);
  const count = added.length + removed.length;
  const [filter, setFilter] = useState("");
  const [module, setModule] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const keys = [
    ...new Set(roles.flatMap((r) => [...r.allowed, ...r.permissions])),
  ];
  const modules = [...new Set(keys.map((p) => p.split(".")[0]))];
  const shown = modules
    .filter((m) => !module || m === module)
    .map((m) => ({
      title: groups[m] ?? m,
      items: keys.filter(
        (p) =>
          p.startsWith(m + ".") &&
          normalize([p, label(p).group, label(p).action].join(" ")).includes(
            normalize(filter.trim()),
          ),
      ),
    }))
    .filter((section) => section.items.length);
  useEffect(() => {
    if (!count) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);
  function toggle(p: string) {
    const next = values.includes(p)
      ? values.filter((k) => k !== p)
      : [...values, p];
    const diff = differences(role, next);
    setDraft(
      diff.added.length + diff.removed.length ? { role, values: next } : null,
    );
  }
  async function save() {
    if (!count || busy || missing.length) return;
    setBusy(true);
    try {
      await apiClient.put(endpoint + "/" + role.name, {
        previous: role.permissions,
        permissions: values.filter((p) => role.allowed.includes(p)),
      });
      setDraft(null);
      await Promise.all([
        reload(),
        cache.invalidateQueries({ queryKey: ["session-access"] }),
      ]);
      toast.success("Permisos actualizados para " + roleNames[role.name]);
      setReview(false);
    } catch (e) {
      setConflict(isAxiosError(e) && e.response?.status === 409);
      setError(getApiErrorMessage(e, "No se pudieron guardar los permisos."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="@container mx-auto max-w-7xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Roles y permisos</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {editable
            ? "Selecciona un rol para revisar y ajustar sus permisos."
            : "Consulta los permisos de cada rol."}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-2 @2xl:grid-cols-4">
        {roles.map((r) => (
          <button
            key={r.name}
            type="button"
            disabled={(!!count && r.name !== name) || busy}
            aria-pressed={name === r.name}
            onClick={() => setName(r.name)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-card px-4 py-3 text-left transition hover:border-indigo-400 disabled:opacity-60 aria-pressed:border-indigo-500 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700 dark:aria-pressed:bg-indigo-950 dark:aria-pressed:text-indigo-200"
          >
            <span className="flex flex-wrap items-center gap-1 text-sm font-semibold">
              {roleNames[r.name]}
              {!r.allowed.length && <LockKeyhole size={13} />}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {r.users} {r.users === 1 ? "cuenta" : "cuentas"} ·{" "}
              {r.permissions.length} permisos
            </span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-0 flex-auto">
            <Search className="absolute left-3 top-2.5 size-4 text-slate-500 dark:text-slate-400" />
            <Input
              aria-label="Buscar permiso"
              placeholder="Buscar permiso o módulo"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="border-slate-200 pl-9 dark:border-slate-700"
            />
          </div>
          <select
            aria-label="Módulo"
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-card px-3 text-sm @xl:w-auto"
            value={module}
            onChange={(e) => setModule(e.target.value)}
          >
            <option value="">Todos los módulos</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {groups[m] ?? m}
              </option>
            ))}
          </select>
        </div>
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-700 px-4 py-3 text-sm"
          aria-live="polite"
        >
          <span>
            {count
              ? count +
                (count === 1 ? " cambio pendiente" : " cambios pendientes") +
                " en " +
                roleNames[name]
              : !editable
                ? "Solo lectura"
                : !role.allowed.length
                  ? "Administrador protegido · Solo lectura"
                  : "Editando " +
                    roleNames[name] +
                    " · Las rayas indican permisos no disponibles."}
          </span>
          {!!count && (
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy}
                variant="outline"
                onClick={() => setDraft(null)}
              >
                Descartar
              </Button>
              <Button
                disabled={busy || !!missing.length}
                onClick={() => {
                  setError("");
                  setConflict(false);
                  setReview(true);
                }}
              >
                Revisar cambios
              </Button>
            </div>
          )}
        </div>
        {module === "reportes" && (
          <p className="mx-4 mb-3 rounded-lg bg-muted px-3 py-2 text-sm">
            {name === "auxiliar"
              ? "El auxiliar solo podrá consultar las aulas que tenía asignadas en la fecha de cada jornada."
              : "El alcance institucional permite consultar todas las aulas para los reportes habilitados."}{" "}
            Para exportar, el mismo rol debe permitir tanto el reporte como el formato.
          </p>
        )}
        {missing.length > 0 && (
          <div
            role="alert"
            className="mx-4 mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
          >
            <p className="font-semibold">Permisos que dependen de otros</p>
            <ul className="my-1 list-disc pl-5">
              {missing.map(([permission, required]) => (
                <li key={permission}>
                  {label(permission).group} · {label(permission).action}{" "}
                  requiere «{label(required).group} · {label(required).action}».
                </li>
              ))}
            </ul>
            {editable && (
              <p>
                Activa el permiso requerido o desmarca las acciones que dependen
                de él.
              </p>
            )}
          </div>
        )}
        <div className="max-h-[56dvh] overflow-auto border-t border-slate-200 dark:border-slate-700">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr>
                <th className="p-3 pl-4 text-left">Permiso</th>
                {roles.map((r) => (
                  <th
                    key={r.name}
                    className={
                      "px-2 py-3 text-xs @3xl:w-[16%] " +
                      (r.name === name
                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-100"
                        : "hidden @3xl:table-cell")
                    }
                  >
                    {roleNames[r.name]}
                  </th>
                ))}
              </tr>
            </thead>
            {shown.map(({ title, items }) => (
              <tbody key={title}>
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={roles.length + 1}
                    className="border-y border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-left text-xs font-semibold text-slate-500 dark:text-slate-400"
                  >
                    {title}
                  </th>
                </tr>
                {items.map((p) => (
                  <tr
                    key={p}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-muted/30"
                  >
                    <th scope="row" className="px-4 py-2 text-left font-normal">
                      {label(p).action}
                      {(added.includes(p) || removed.includes(p)) && (
                        <span className="ml-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                          {added.includes(p) ? "Se agrega" : "Se retira"}
                        </span>
                      )}
                    </th>
                    {roles.map((r) => {
                      const active = r.name === name;
                      const checked = (
                        active ? values : r.permissions
                      ).includes(p);
                      const available = r.allowed.includes(p);
                      return (
                        <td
                          key={r.name}
                          className={
                            "text-center " +
                            (active
                              ? "bg-indigo-50/60 dark:bg-indigo-950/40"
                              : "hidden @3xl:table-cell")
                          }
                        >
                          {active && editable && available ? (
                            <label className="flex min-h-10 cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                disabled={busy}
                                className="size-4 accent-indigo-600"
                                aria-label={
                                  title +
                                  " · " +
                                  label(p).action +
                                  " · " +
                                  roleNames[name]
                                }
                                checked={checked}
                                onChange={() => toggle(p)}
                              />
                            </label>
                          ) : checked ? (
                            <Check
                              aria-label="Concedido"
                              className="mx-auto size-4 text-emerald-600"
                            />
                          ) : available ? (
                            <span aria-label="Sin conceder">○</span>
                          ) : (
                            <Minus
                              aria-label="No disponible"
                              className="mx-auto size-4 text-slate-400"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
          {!shown.length && (
            <p className="p-6 text-center text-sm">
              No hay coincidencias. Prueba con otro módulo o búsqueda.
            </p>
          )}
        </div>
      </div>
      <Dialog
        open={review}
        onOpenChange={(v) => {
          if (!busy) setReview(v);
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto"
          showCloseButton={!busy}
        >
          <DialogHeader>
            <DialogTitle>Actualizar permisos de {roleNames[name]}</DialogTitle>
            <DialogDescription>
              El cambio se aplicará a todas las cuentas con este rol. Los
              permisos de otros roles se conservarán.
            </DialogDescription>
          </DialogHeader>
          {[added, removed].map(
            (list, i) =>
              list.length > 0 && (
                <div key={i}>
                  <h3
                    className={
                      "mb-2 font-semibold " +
                      (i ? "text-rose-600" : "text-emerald-600")
                    }
                  >
                    {i ? "Permisos por retirar" : "Permisos por agregar"} (
                    {list.length})
                  </h3>
                  {list.map((p) => (
                    <p className="py-1 text-sm" key={p}>
                      {label(p).group} · {label(p).action}
                    </p>
                  ))}
                </div>
              ),
          )}
          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setReview(false)}
            >
              Volver
            </Button>
            {conflict ? (
              <Button
                onClick={() => {
                  setDraft(null);
                  setReview(false);
                  void reload();
                }}
              >
                Descartar y recargar
              </Button>
            ) : (
              <Button disabled={busy} onClick={save}>
                {busy ? "Guardando…" : "Guardar permisos"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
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
import { PersonDocumentSearch } from "@/features/students/components/person/PersonDocumentSearch";
import { useFindPersonByDocument } from "@/features/students/hooks/usePersonSearch";
import type { DocumentType } from "@/features/students/types/person.types";
import { useLogout } from "@/features/auth/hooks/useAuth";
import { getApiErrorMessage } from "@/utils/api-error";
import {
  base,
  fullName,
  profiles,
  roleNames,
  useAccess,
  useRoles,
  usersKey,
  type Account,
  type Panel,
  type Profile,
} from "./accounts";

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(10, "La contraseña debe tener al menos 10 caracteres.")
      .regex(/\p{L}/u, "Incluye una letra.")
      .regex(/\p{N}/u, "Incluye un número."),
    password_confirmation: z.string(),
  })
  .refine(
    (v) => v.password === v.password_confirmation,
    "Las contraseñas no coinciden.",
  );

function PasswordFields() {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-3">
      <div>
        <label className="font-medium" htmlFor="new-password">
          Nueva contraseña
        </label>
        <div className="relative mt-1">
          <Input
            id="new-password"
            type={visible ? "text" : "password"}
            name="password"
            autoComplete="new-password"
            required
            className="h-10 pr-11"
          />
          <Button
            type="button"
            className="absolute right-1 top-1"
            variant="ghost"
            size="icon"
            aria-label={visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Usa al menos 10 caracteres con letras y números.
        </p>
      </div>
      <label className="block font-medium">
        Confirmar contraseña
        <Input
          type={visible ? "text" : "password"}
          name="password_confirmation"
          autoComplete="new-password"
          required
          className="mt-1 h-10"
        />
      </label>
    </div>
  );
}

const descriptions: Record<string, string> = {
  administrador: "Configuración, usuarios y gestión escolar.",
  direccion: "Consulta institucional y seguimiento de asistencia.",
  secretaria: "Estudiantes, apoderados, matrículas y credenciales.",
  auxiliar: "Asistencia y justificaciones de sus aulas asignadas.",
};

interface Props {
  panel: Panel;
  close: () => void;
  onSaved: () => void;
}

export function AccountDialog({ panel, close, onSaved }: Props) {
  const access = useAccess();
  const { logout } = useLogout();
  const cache = useQueryClient();
  const roles = useRoles(panel.action === "roles");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Account | null>(null);
  const [doc, setDoc] = useState<DocumentType>("DNI");
  const [number, setNumber] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const lookup = useFindPersonByDocument();
  const person = lookup.data;
  const choices = (Object.keys(profiles) as Profile[]).filter(
    (key) =>
      person?.[(key + "_id") as "employee_id" | "guardian_id" | "student_id"],
  );
  const selected = choices.length === 1 ? choices[0] : profile;
  const canCreate = person?.is_active && selected;
  const user = panel.action === "create" ? null : panel.user;
  const own = user?.id === access.id;
  const detail = useQuery({
    queryKey: [...usersKey, access.id, "detail", user?.id],
    queryFn: async () =>
      (await apiClient.get<{ data: Account }>(base + "/" + user?.id)).data.data,
    enabled: panel.action === "detail",
    gcTime: 0,
    retry: false,
  });
  const [assigned, setAssigned] = useState(user?.roles ?? []);
  const titles = {
    create: "Nuevo usuario",
    detail: "Detalle del usuario",
    roles: "Gestionar roles",
    password: "Restablecer contraseña",
    status: user?.is_active ? "Desactivar cuenta" : "Activar cuenta",
  };
  const submitText = {
    create: "Crear cuenta",
    roles: "Guardar roles",
    status: titles.status,
    password: "Restablecer contraseña",
    detail: "Cerrar",
  };
  const destructive = panel.action === "status" && user?.is_active;
  function resetLookup() {
    lookup.reset();
    setProfile(null);
    setError("");
  }
  function search() {
    setError("");
    setProfile(null);
    if (doc === "DNI" && number.length !== 8) {
      setError("Ingresa los 8 dígitos del DNI.");
      return;
    }
    lookup.mutate({
      document_type: doc,
      document_number: number.trim().toUpperCase(),
    });
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || lookup.isPending || created || panel.action === "detail")
      return;
    setError("");
    const path = base + "/" + user?.id;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    try {
      if (panel.action === "password" || panel.action === "create") {
        if (panel.action === "create" && !canCreate) return;
        const result = passwordSchema.safeParse(Object.fromEntries(form));
        if (!result.success) {
          setError(result.error.issues[0].message);
          return;
        }
        if (panel.action === "create") {
          const response = await apiClient.post<{ data: Account }>(base, {
            person_id: person?.id,
            profile_type: selected,
            ...result.data,
          });
          setCreated(response.data.data);
        } else await apiClient.patch(path + "/password", result.data);
      } else if (panel.action === "roles") {
        await apiClient.put(path + "/roles", { roles: assigned });
      } else if (panel.action === "status") {
        await apiClient.patch(path + "/status", {
          is_active: !panel.user.is_active,
        });
      }
      if (own && (panel.action === "password" || destructive)) {
        cache.clear();
        logout();
        return;
      }
      onSaved();
      void cache.invalidateQueries({ queryKey: usersKey });
      if (own && panel.action === "roles")
        void cache.invalidateQueries({ queryKey: ["session-access"] });
      if (panel.action !== "create") {
        toast.success(
          panel.action === "roles"
            ? "Roles actualizados"
            : panel.action === "password"
              ? "Contraseña actualizada"
              : destructive
                ? "Cuenta desactivada"
                : "Cuenta activada",
        );
        close();
      }
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          "No se guardaron los cambios. Revisa tu conexión e inténtalo de nuevo.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent
        showCloseButton={!busy}
        className="max-h-[92dvh] overflow-y-auto sm:max-w-lg"
        onInteractOutside={(e) => {
          if (panel.action !== "detail") e.preventDefault();
        }}
      >
        <DialogHeader className="pr-10">
          <DialogTitle className="text-lg font-semibold">
            {created ? "Cuenta creada" : titles[panel.action]}
          </DialogTitle>
          <DialogDescription className="break-words text-slate-500">
            {created
              ? fullName(created)
              : user
                ? fullName(user) + " · " + user.email
                : "Busca a la persona registrada en el colegio."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="min-w-0 space-y-5">
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {created ? (
              <div className="space-y-3">
                <CheckCircle2 className="size-8 text-emerald-600" />
                <p>Correo institucional para iniciar sesión</p>
                <p className="select-all break-all rounded-lg bg-muted p-3 font-semibold">
                  {created.email}
                </p>
                <p className="text-sm">
                  Para dar acceso administrativo, selecciona «Gestionar roles»
                  en el menú de la cuenta.
                </p>
              </div>
            ) : panel.action === "create" ? (
              <>
                <PersonDocumentSearch
                  documentType={doc}
                  documentNumber={number}
                  isSearching={lookup.isPending}
                  disabled={lookup.isPending}
                  onDocumentTypeChange={(v) => {
                    resetLookup();
                    setDoc(v);
                    setNumber("");
                  }}
                  onDocumentNumberChange={(v) => {
                    resetLookup();
                    setNumber(v);
                  }}
                  onSearch={search}
                />
                {lookup.isError && (
                  <p role="alert">
                    {getApiErrorMessage(
                      lookup.error,
                      "No se pudo buscar el documento.",
                    )}
                  </p>
                )}
                {lookup.isSuccess && !person && (
                  <p role="status">
                    No se encontró el documento. Registra primero a la persona
                    como empleado, estudiante o apoderado.
                  </p>
                )}
                {person && (
                  <>
                    <div className="rounded-lg bg-muted p-3">
                      <p className="font-semibold">
                        {person.first_names} {person.paternal_surname}{" "}
                        {person.maternal_surname}
                      </p>
                      <p className="text-xs">
                        {person.document_type} · {person.document_number}
                      </p>
                    </div>
                    {!person.is_active ? (
                      <p>La persona está inactiva.</p>
                    ) : !choices.length ? (
                      <p>Esta persona aún no tiene un perfil institucional.</p>
                    ) : (
                      <>
                        <fieldset>
                          <legend className="mb-2 font-medium">
                            Perfil para generar el correo
                          </legend>
                          <div className="flex flex-wrap gap-2">
                            {choices.map((key) => (
                              <label
                                key={key}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 has-checked:border-indigo-500 has-checked:bg-indigo-50 dark:has-checked:bg-indigo-950"
                              >
                                <input
                                  type="radio"
                                  checked={selected === key}
                                  name="profile"
                                  onChange={() => setProfile(key)}
                                />
                                {profiles[key]}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        {selected && <PasswordFields />}
                      </>
                    )}
                  </>
                )}
              </>
            ) : panel.action === "detail" ? (
              <>
                {detail.isPending ? (
                  <p>Cargando datos…</p>
                ) : detail.isError ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => detail.refetch()}
                  >
                    Reintentar consulta
                  </Button>
                ) : (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-4 [&_dt]:text-slate-500 [&_dd]:break-words">
                    <dt>Documento</dt>
                    <dd>
                      {detail.data.person
                        ? detail.data.person.document_type +
                          " " +
                          detail.data.person.document_number
                        : "Sin persona vinculada"}
                    </dd>
                    <dt>Estado</dt>
                    <dd>{detail.data.is_active ? "Activa" : "Inactiva"}</dd>
                    <dt>Perfiles</dt>
                    <dd>
                      {detail.data.available_profiles.map((p) => (
                        <div key={p.type}>
                          {profiles[p.type]} · {p.code}
                        </div>
                      ))}
                      {!detail.data.available_profiles.length && "Sin perfil"}
                    </dd>
                    <dt>Roles</dt>
                    <dd>
                      {detail.data.roles
                        .map((r) => roleNames[r] ?? r)
                        .join(", ") || "Sin rol"}
                    </dd>
                    <dt>Creación</dt>
                    <dd>
                      {detail.data.created_at
                        ? new Date(detail.data.created_at).toLocaleDateString(
                            "es-PE",
                          )
                        : "Sin fecha"}
                    </dd>
                  </dl>
                )}
              </>
            ) : panel.action === "roles" ? (
              <>
                <p>
                  Selecciona los accesos administrativos. Los perfiles
                  familiares se conservan al retirar los roles.
                </p>
                {roles.isPending ? (
                  <p>Cargando roles…</p>
                ) : roles.isError ? (
                  <Button type="button" onClick={() => roles.refetch()}>
                    Reintentar
                  </Button>
                ) : (
                  <div className="grid gap-2">
                    {roles.data.map(({ name }) => (
                      <label
                        key={name}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 has-checked:border-indigo-400 has-checked:bg-indigo-50 dark:border-slate-700 dark:has-checked:bg-indigo-950"
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-indigo-600"
                          checked={assigned.includes(name)}
                          disabled={
                            !panel.user.is_active &&
                            !panel.user.roles.includes(name)
                          }
                          onChange={(e) =>
                            setAssigned(
                              e.target.checked
                                ? [...assigned, name]
                                : assigned.filter((r) => r !== name),
                            )
                          }
                        />
                        <span>
                          <span className="block font-medium">
                            {roleNames[name] ?? name}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {descriptions[name]}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                {!panel.user.is_active && (
                  <p>Activa la cuenta para añadir roles.</p>
                )}
                {own && !assigned.includes("administrador") && (
                  <p role="alert">Podrías perder el acceso a este módulo.</p>
                )}
              </>
            ) : (
              <>
                {panel.action === "password" && <PasswordFields />}
                <p className="rounded-lg bg-muted p-3 leading-6">
                  {panel.action === "password" || destructive
                    ? "Se cerrarán las sesiones web y móviles de " +
                      (own ? "tu cuenta" : "esta cuenta") +
                      " y se desvincularán los dispositivos de notificaciones."
                    : "La persona podrá volver a iniciar sesión con sus permisos actuales."}
                </p>
              </>
            )}
          </fieldset>
          {error && (
            <p
              role="alert"
              className="break-words text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={close}
            >
              {created || panel.action === "detail" ? "Cerrar" : "Cancelar"}
            </Button>
            {!created && panel.action !== "detail" && (
              <Button
                type="submit"
                className={
                  destructive ? "bg-red-600 text-white hover:bg-red-700" : ""
                }
                disabled={
                  busy ||
                  (panel.action === "create" && !canCreate) ||
                  (panel.action === "roles" && !roles.isSuccess)
                }
              >
                {busy ? (
                  <Loader2 className="animate-spin" />
                ) : panel.action === "roles" ? (
                  <ShieldCheck />
                ) : null}
                {submitText[panel.action]}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

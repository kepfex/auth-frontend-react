import { Correction } from "./Correction";
import { opts } from "./model";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/utils/api-error";
import { useAccess } from "@/features/users/accounts";
import {
  type Totals,
  type Target,
  type Preview,
  type Run,
  type Item,
  canCorrect,
  origins,
  outcomes,
  reason,
  time,
  place,
  formatDate,
  itemParams,
  executable,
} from "./model";
import { api, primary, field, muted, Status, Pager, Retry } from "./common";

const box = "sm:max-w-xl max-h-[90dvh] overflow-y-auto min-w-0";
const warning =
  "rounded-xl p-3 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-50 text-sm";
function Numbers({ data }: { data: Totals }) {
  return (
    <div>
      <div className="grid grid-cols-3 divide-x border rounded-xl bg-muted/30 text-center py-3">
        {[
          [data.present_count, "Presentes"],
          [data.partial_count, "Parciales"],
          [data.absent_count, "Ausentes"],
        ].map(([n, l]) => (
          <div key={l}>
            <div className="text-xl font-bold">{n}</div>
            <span className="text-xs text-muted-foreground">{l}</span>
          </div>
        ))}
      </div>
      <p className="text-sm mt-3">
        {data.skipped_count} omitidas ({data.review_count} para revisión) ·{" "}
        {data.failed_count} fallidas
      </p>
    </div>
  );
}
export function Simulation({
  target,
  name,
  close,
  saved,
}: {
  target: Target;
  name: string;
  close: () => void;
  saved: (id: number) => void;
}) {
  const { id, can } = useAccess();
  const client = useQueryClient();
  const details = can("cierres.ver_errores");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const query = useQuery({
    ...opts,
    queryKey: ["closures", id, "preview", target, details],
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) =>
      (
        await apiClient.post<{ data: Preview }>(api + "/preview", target, {
          signal,
          timeout: 120000,
        })
      ).data.data,
  });
  const data = query.data;
  const allowed =
    !!data &&
    !query.isError &&
    !query.isFetching &&
    !error &&
    executable(data, can("cierres.ejecutar"));
  async function save() {
    if (lock.current || !allowed) return;
    lock.current = true;
    setBusy(true);
    try {
      const run = (
        await apiClient.post<{ data: Run }>(
          api,
          { ...target, confirm: true },
          { timeout: 120000 },
        )
      ).data.data;
      if (run.failed_count || run.status === "failed")
        toast.warning("Cierre con errores. Revisa el detalle.");
      else
        toast.success(
          "Ejecución registrada · " + run.closed_count + " jornadas cerradas",
        );
      saved(run.id);
    } catch (e) {
      setError(
        getApiErrorMessage(e, "No se pudo confirmar el resultado.") +
          " Consulta el historial antes de volver a intentarlo.",
      );
      setConfirm(false);
    } finally {
      void client.invalidateQueries({ queryKey: ["closures", id, "overview"] });
      void client.invalidateQueries({ queryKey: ["closures", id, "history"] });
      void client.invalidateQueries({ queryKey: ["assistant-rooms"] });
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <>
      <Dialog
        open
        onOpenChange={(v) => {
          if (!v && !busy && !confirm) close();
        }}
      >
        <DialogContent className={box} showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Simulación del cierre</DialogTitle>
            <DialogDescription>
              {formatDate(target.date)} · {name}
            </DialogDescription>
          </DialogHeader>
          {query.isError ? (
            <Retry retry={() => query.refetch()} />
          ) : !data ? (
            <p role="status">Evaluando las matrículas…</p>
          ) : (
            <>
              <div className="rounded-xl bg-indigo-50 text-indigo-950 dark:bg-indigo-950 dark:text-indigo-50 p-4">
                <p className="text-base font-semibold">
                  {data.would_close_count} de {data.total_enrollments} jornadas
                  se cerrarían
                </p>
                <p className="text-sm mt-1">
                  Esta simulación no modifica la asistencia.
                </p>
              </div>
              <Numbers data={data} />
              {details &&
                data.skipped_by_reason &&
                Object.entries(data.skipped_by_reason).map(([code, n]) => (
                  <div
                    key={code}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span>{reason(code)}</span>
                    <strong>{n}</strong>
                  </div>
                ))}
              {data.failed_count > 0 ? (
                <p role="alert" className={warning}>
                  Hay errores en la simulación. Revísalos antes de cerrar.
                </p>
              ) : !data.would_close_count ? (
                <p className={muted}>No hay jornadas listas para cerrar.</p>
              ) : !can("cierres.ejecutar") ? (
                <p className={muted}>
                  Tu cuenta puede simular y consultar los resultados.
                </p>
              ) : null}
            </>
          )}
          {error && (
            <p className={warning} role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={close} disabled={busy}>
              Volver
            </Button>
            {allowed && (
              <Button
                className={primary}
                disabled={busy}
                onClick={() => setConfirm(true)}
              >
                Revisar cierre
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog
        open={confirm && !!data && (allowed || busy)}
        onOpenChange={(v) => {
          if (!busy) setConfirm(v);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertTriangle className="text-amber-600" />
            <AlertDialogTitle>¿Confirmas el cierre?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-foreground font-medium">
                  {name} · {formatDate(target.date)}
                </p>
                <p>
                  La simulación prevé {data?.would_close_count} cierres y{" "}
                  {data?.absent_count} ausencias. El servidor volverá a
                  comprobar las marcaciones al guardar.
                </p>
                <p>
                  Las jornadas cerradas quedarán bloqueadas para nuevas
                  marcaciones ordinarias.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirm(false)}
            >
              Cancelar
            </Button>
            <Button className={primary} disabled={busy} onClick={save}>
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Guardando…
                </>
              ) : (
                "Confirmar cierre"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Detail({ id, close }: { id: number; close: () => void }) {
  const { id: viewer, can } = useAccess();
  const details = can("cierres.ver_errores");
  const [filter, select] = useState<string | null>(null);
  const [page, change] = useState(1);
  const [editing, edit] = useState<Item | null>(null);
  const show = details && filter !== null;
  const run = useQuery({
    ...opts,
    queryKey: ["closures", viewer, "run", id, details],
    queryFn: async ({ signal }) =>
      (await apiClient.get<{ data: Run }>(api + "/" + id, { signal })).data
        .data,
  });
  const items = useQuery({
    ...opts,
    enabled: show,
    queryKey: ["closures", viewer, "items", id, filter, page],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Item[]; last_page: number; total: number }>(
          api + "/" + id + "/items",
          {
            params: { page, per_page: 6, ...itemParams(filter ?? "") },
            signal,
          },
        )
      ).data,
  });
  const data = run.data;
  if (editing && canCorrect(editing.outcome, can))
    return (
      <Correction
        run={id}
        item={editing}
        viewer={viewer}
        back={() => edit(null)}
      />
    );
  function view(value: string | null) {
    change(1);
    select(value);
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent className={box}>
        <DialogHeader>
          <DialogTitle>
            {show ? "Resultados por matrícula" : "Ejecución #" + id}
          </DialogTitle>
          <DialogDescription>
            {data
              ? formatDate(data.attendance_date) + " · " + place(data)
              : "Detalle del cierre"}
          </DialogDescription>
        </DialogHeader>
        {run.isError ? (
          <Retry retry={() => run.refetch()} />
        ) : !data ? (
          <p role="status">Consultando ejecución…</p>
        ) : show ? (
          <>
            <select
              aria-label="Resultado de matrícula"
              className={field}
              value={filter ?? ""}
              onChange={(e) => view(e.target.value)}
            >
              <option value="">Todos los resultados originales</option>
              <option value="review">Para revisión</option>
              {Object.entries(outcomes).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
            {items.isError ? (
              <Retry retry={() => items.refetch()} />
            ) : !items.data ? (
              <p role="status">Consultando resultados…</p>
            ) : (
              <>
                <div className="divide-y">
                  {items.data.data.map((i) => (
                    <div key={i.id} className="py-2">
                      <div className="flex flex-wrap justify-between gap-1">
                        <strong>Matrícula #{i.enrollment_id}</strong>
                        <span
                          className={
                            i.requires_review || i.outcome === "failed"
                              ? "text-amber-700 dark:text-amber-400"
                              : ""
                          }
                        >
                          {outcomes[i.outcome] ?? i.outcome}
                        </span>
                      </div>
                      <div className={muted}>
                        Aula #{i.grade_section_id}
                        {i.reason && " · " + reason(i.reason)}
                      </div>
                      {canCorrect(i.outcome, can) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() => edit(i)}
                        >
                          Revisar jornada
                        </Button>
                      )}
                    </div>
                  ))}
                  {!items.data.data.length && (
                    <p className={muted}>No hay matrículas para este filtro.</p>
                  )}
                </div>
                <Pager
                  page={page}
                  total={items.data.total}
                  last={items.data.last_page}
                  change={change}
                />
              </>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 justify-between">
              <strong>
                {data.closed_count} de {data.total_enrollments} cerradas
              </strong>
              <Status value={data.status} />
            </div>
            <Numbers data={data} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
              <dt>Origen</dt>
              <dd>{origins[data.source] ?? data.source}</dd>
              <dt>Responsable</dt>
              <dd>
                {data.executed_by?.name ??
                  (data.source === "automatic" ? "Sistema" : "Sin usuario web")}
              </dd>
              <dt>Inicio</dt>
              <dd>
                {new Date(data.started_at).toLocaleDateString("es-PE", {
                  timeZone: "America/Lima",
                })}{" "}
                · {time(data.started_at)}
              </dd>
              <dt>Duración</dt>
              <dd>
                {data.duration_ms === null
                  ? "Sin registrar"
                  : data.duration_ms + " ms"}
              </dd>
            </dl>
            {details && data.error_code && (
              <p className={warning}>{reason(data.error_code)}</p>
            )}
            {details && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => view("")}>
                  Ver matrículas
                </Button>
                {!!data.review_count && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => view("review")}
                  >
                    Para revisión ({data.review_count})
                  </Button>
                )}
                {!!data.failed_count && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => view("failed")}
                  >
                    Fallidas ({data.failed_count})
                  </Button>
                )}
              </div>
            )}
          </>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => (show ? view(null) : close())}
          >
            {show ? "Volver al resumen" : "Cerrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

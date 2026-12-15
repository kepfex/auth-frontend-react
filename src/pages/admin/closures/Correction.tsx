import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/utils/api-error";
import { api, field, primary, muted } from "./common";
import {
  opts,
  formatDate,
  outcomes,
  projectedStatus,
  type Item,
  type CorrectionDay,
} from "./model";

export function Correction({
  run,
  item,
  viewer,
  back,
}: {
  run: number;
  item: Item;
  viewer: unknown;
  back: () => void;
}) {
  const endpoint = api + "/" + run + "/items/" + item.id + "/corrections";
  const client = useQueryClient();
  const key = ["attendance-correction", viewer, run, item.id];
  const query = useQuery({
    ...opts,
    queryKey: key,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) =>
      (await apiClient.get<{ data: CorrectionDay }>(endpoint, { signal })).data
        .data,
  });
  const [id, choose] = useState(0);
  const [hour, enter] = useState("");
  const [reason, explain] = useState("");
  const [review, confirm] = useState(false);
  const [saved, done] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const lock = useRef(false);
  const day = query.data;
  const event = day?.events.find((e) => e.id === id);
  const valid =
    !!event &&
    !day?.blocked &&
    !!hour &&
    hour !== event.time?.slice(0, 5) &&
    hour >= event.start &&
    hour <= event.end &&
    reason.trim().length >= 10;
  async function save() {
    if (!valid || !day || !review || lock.current) return;
    lock.current = true;
    wait(true);
    try {
      const result = await apiClient.post<{ data: CorrectionDay }>(endpoint, {
        event_id: id,
        time: hour,
        reason: reason.trim(),
        version: day.version,
        confirm: true,
      });
      client.setQueryData(key, result.data.data);
      done(true);
      choose(0);
      enter("");
      explain("");
    } catch (e) {
      fail(
        getApiErrorMessage(
          e,
          "No se pudo confirmar el resultado. Vuelve a abrir la jornada y revisa su historial.",
        ),
      );
    } finally {
      confirm(false);
      lock.current = false;
      wait(false);
      void client.invalidateQueries({ queryKey: ["closures", viewer] });
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !lock.current) back();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto min-w-0">
        <DialogHeader>
          <DialogTitle>
            {review ? "Confirmar corrección" : "Revisar jornada"}
          </DialogTitle>
          <DialogDescription>
            Matrícula #{item.enrollment_id} · Ejecución #{run}
          </DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <p role="alert">
            {getApiErrorMessage(query.error, "No se pudo cargar la jornada.")}
          </p>
        ) : !day ? (
          <p role="status">Consultando jornada…</p>
        ) : (
          <>
            <div className="rounded-xl bg-muted p-3 space-y-1 text-sm">
              <strong>{day.student}</strong>
              <p>
                {formatDate(day.date)} · Cierre original:{" "}
                {outcomes[day.original]}
              </p>
              <p className="font-semibold">
                Estado actual: {outcomes[day.status]}
              </p>
            </div>
            {review && event ? (
              <div className="space-y-3 text-sm break-words">
                <p>
                  {event.label} ·{" "}
                  <strong>
                    {event.time ?? "Sin marca"} → {hour}
                  </strong>
                </p>
                <p>
                  Resultado previsto:{" "}
                  <strong>{outcomes[projectedStatus(day.events, id)]}</strong>
                </p>
                <p>{reason}</p>
                <p className={muted}>
                  Se guardará una marcación manual con tu usuario y el motivo.
                  El cierre original seguirá en el historial. No se enviará una
                  notificación QR.
                </p>
              </div>
            ) : (
              <>
                {saved && (
                  <p
                    role="status"
                    className="text-emerald-700 dark:text-emerald-400"
                  >
                    Corrección guardada. La jornada sigue cerrada.
                  </p>
                )}
                {day.blocked && (
                  <p role="alert">
                    Hay una justificación pendiente o aprobada. No se puede
                    modificar esta jornada.
                  </p>
                )}
                <div className="grid gap-2">
                  {day.events.map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      aria-pressed={e.id === id}
                      disabled={day.blocked}
                      className="flex flex-wrap justify-between gap-1 rounded-lg border px-3 py-2 text-sm aria-pressed:border-indigo-500 aria-pressed:bg-indigo-500/10 hover:bg-muted"
                      onClick={() => {
                        choose(e.id);
                        enter("");
                        done(false);
                        fail("");
                      }}
                    >
                      <strong>{e.label}</strong>
                      <span>
                        {e.time ? e.time + " · " + e.source : "Sin marca"}
                      </span>
                    </button>
                  ))}
                </div>
                {!day.blocked && !event && (
                  <p className={muted}>
                    Selecciona una entrada o salida para agregar o corregir la
                    hora.
                  </p>
                )}
                {event && !day.blocked && (
                  <>
                    <label className="grid gap-1 text-sm">
                      Hora verificada en Lima ({event.start} – {event.end})
                      <input
                        type="time"
                        className={field}
                        value={hour}
                        min={event.start}
                        max={event.end}
                        onChange={(e) => enter(e.target.value)}
                      />
                    </label>
                    {hour &&
                      (hour < event.start ||
                        hour > event.end ||
                        hour === event.time?.slice(0, 5)) && (
                        <p role="alert">
                          Ingresa una hora distinta dentro del intervalo
                          permitido.
                        </p>
                      )}
                    <label className="grid gap-1 text-sm">
                      Motivo de la corrección (10 a 500 caracteres)
                      <textarea
                        value={reason}
                        maxLength={500}
                        rows={3}
                        className="border rounded-lg p-2 bg-background"
                        placeholder="Indica cómo se verificó la hora."
                        onChange={(e) => explain(e.target.value)}
                      />
                    </label>
                  </>
                )}
                {error && (
                  <p role="alert" className="text-red-600">
                    {error}
                  </p>
                )}
                {day.history.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">
                      Historial de correcciones ({day.history.length})
                    </summary>
                    {day.history.map((h) => (
                      <div
                        key={h.id}
                        className="border-t mt-2 pt-2 break-words"
                      >
                        <strong>
                          {h.event} · {h.old_time ?? "Sin marca"} → {h.new_time}
                        </strong>
                        <p>
                          {outcomes[h.before]} → {outcomes[h.after]}
                        </p>
                        <p>{h.reason}</p>
                        <p className={muted}>
                          {h.actor} · {h.at}
                        </p>
                      </div>
                    ))}
                  </details>
                )}
              </>
            )}
          </>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => (review ? confirm(false) : back())}
          >
            {review ? "Editar" : "Volver a matrículas"}
          </Button>
          {event && (
            <Button
              disabled={!valid || busy}
              className={primary}
              onClick={() => {
                if (review) void save();
                else {
                  fail("");
                  confirm(true);
                }
              }}
            >
              {busy
                ? "Guardando…"
                : review
                  ? "Confirmar corrección"
                  : "Revisar cambios"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

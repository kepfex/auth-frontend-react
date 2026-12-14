import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Clock3, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { getApiErrorMessage } from "@/utils/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogFooter } from "@/components/ui/dialog";
import {
  limaTime,
  manualError,
  manualPayload,
} from "@/features/assistant/manual";
import type { Day } from "@/features/assistant/daily";
import type { AttendanceScheduleEvent as Event } from "@/features/attendance-schedules/types/attendance-schedule.types";

interface Props {
  enrollment: number;
  date: string;
  event: Event;
  events: Event[];
  day?: Day;
  busy: boolean;
  setBusy: (value: boolean) => void;
  back: () => void;
  close: () => void;
}
export function ManualForm({
  enrollment,
  date,
  event,
  events,
  day,
  busy,
  setBusy,
  back,
  close,
}: Props) {
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const lock = useRef(false);
  const cache = useQueryClient();
  const validate = () =>
    manualError(event, events, day, time, date, new Date());
  const changed =
    day?.marks.some((m) => m.event_id === event.id) ||
    !events.some(
      (e) =>
        e.id === event.id &&
        e.expected_time === event.expected_time &&
        e.event_type === event.event_type,
    );
  const refresh = () =>
    cache.invalidateQueries({ queryKey: ["assistant-rooms"] });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || changed) return;
    const message = validate();
    setError(message);
    if (message) {
      setReview(false);
      return;
    }
    if (!review) {
      setReview(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await apiClient.post(
        "/attendance-marks/manual",
        manualPayload(enrollment, event.id, date, time, note),
      );
      toast.success(event.event_type_label + " registrada a las " + time);
      close();
      await refresh();
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setReview(false);
      setError(
        status === 403
          ? "Tu cuenta ya no tiene permiso para registrar."
          : status === 404
            ? "La matrícula o la asignación ya no está disponible."
            : status === 422
              ? getApiErrorMessage(err, "Verifica los datos de la marcación.")
              : "No se pudo confirmar el registro. Comprueba el detalle antes de volver a intentarlo.",
      );
      if (status === 403)
        void cache.invalidateQueries({ queryKey: ["session-access"] });
      await refresh();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="min-w-0 space-y-4">
      <div className="flex items-center gap-3 rounded-xl bg-indigo-50 p-3 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-100">
        <Clock3 className="size-5 shrink-0" />
        <div>
          <p className="font-semibold">
            {event.event_type_label} · {event.expected_time}
          </p>
          <p className="text-xs">Horario programado · Hora de Lima</p>
        </div>
      </div>
      {changed ? (
        <p role="alert">
          La jornada cambió mientras registrabas. Vuelve al detalle para revisar
          las marcaciones.
        </p>
      ) : review ? (
        <div className="space-y-3" aria-live="polite">
          <h3 className="font-semibold">Confirma la marcación manual</h3>
          <p>
            Hora real de {event.event_type === "entry" ? "entrada" : "salida"}{" "}
            <strong className="ml-1 text-lg">{time}</strong>
          </p>
          {note.trim() && (
            <p className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-3">
              {note.trim()}
            </p>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400">
            El sistema guardará tu usuario como responsable de esta marcación.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            <label htmlFor="actual-time" className="font-medium">
              Hora real de {event.event_type === "entry" ? "entrada" : "salida"}
            </label>
            <div className="flex gap-2">
              <Input
                id="actual-time"
                type="time"
                required
                className="min-w-0 flex-1 border-slate-300"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value);
                  setError("");
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setTime(limaTime(new Date()));
                  setError("");
                }}
              >
                Usar hora actual
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="manual-note" className="font-medium">
              Observación <span className="text-slate-500">(opcional)</span>
            </label>
            <textarea
              id="manual-note"
              className="block w-full rounded-lg border border-slate-300 bg-transparent p-3 text-sm dark:border-slate-700"
              rows={3}
              placeholder="Ej. Olvidó su credencial escolar"
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}
        </>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => (review && !changed ? setReview(false) : back())}
        >
          {review && !changed ? "Editar datos" : "Volver al detalle"}
        </Button>
        {!changed && (
          <Button type="submit" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="animate-spin" />
                Guardando…
              </>
            ) : review ? (
              "Confirmar registro"
            ) : (
              "Revisar marcación"
            )}
          </Button>
        )}
      </DialogFooter>
    </form>
  );
}

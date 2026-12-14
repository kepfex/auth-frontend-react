import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Download,
  FileText,
  History,
  Plus,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogFooter } from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/utils/api-error";
import { useAccess } from "@/features/users/accounts";
import {
  incidentKey,
  validateEvidence,
  submission,
  localDate,
  limaStamp,
  type Incident,
  type Justification,
} from "@/features/assistant/justifications";

const base = "/attendance-justifications";
const options = { retry: false, gcTime: 0 } as const;
const muted = "text-xs text-slate-500 dark:text-slate-400";
const panel = "rounded-xl border border-slate-200 p-3 dark:border-slate-700";
interface Props {
  enrollment: number;
  today: string;
  busy: boolean;
  setBusy: (b: boolean) => void;
  back: () => void;
}
export function Justifications(props: Props) {
  const { can, id } = useAccess();
  const create = can("justificaciones.crear");
  const read = can("justificaciones.ver");
  const [history, setHistory] = useState(!create);
  const showHistory = read && (history || !create);
  const scope = [id, props.enrollment];
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap gap-2">
        {create && (
          <Button
            disabled={props.busy}
            size="sm"
            variant={!showHistory ? "default" : "outline"}
            aria-pressed={!showHistory}
            onClick={() => setHistory(false)}
          >
            <Plus />
            Nueva justificación
          </Button>
        )}
        {read && (
          <Button
            disabled={props.busy}
            size="sm"
            variant={showHistory ? "default" : "outline"}
            aria-pressed={showHistory}
            onClick={() => setHistory(true)}
          >
            <History />
            Historial
          </Button>
        )}
      </div>
      {showHistory ? (
        <Records {...props} scope={scope} />
      ) : (
        create && (
          <RequestForm
            {...props}
            scope={scope}
            saved={() => (read ? setHistory(true) : props.back())}
          />
        )
      )}
    </div>
  );
}
type Scoped = Props & { scope: unknown[] };
function RequestForm({
  enrollment,
  today,
  scope,
  back,
  saved,
  busy,
  setBusy,
}: Scoped & { saved: () => void }) {
  const cache = useQueryClient();
  const [date, setDate] = useState(today);
  const [choice, select] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [review, setReview] = useState(false);
  const lock = useRef(false);
  const cases = useQuery({
    ...options,
    queryKey: ["incidents", ...scope, date],
    enabled: !!date && date <= today,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Incident[] }>(
          "/assistant/enrollments/" + enrollment + "/incidents",
          { params: { date }, signal },
        )
      ).data.data,
  });
  const items = cases.data ?? [];
  const selected = items.find((i) => incidentKey(i) === choice && !i.blocked);
  const ready = !!selected && cases.isSuccess;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (lock.current || !selected || !ready) return;
    const problem = validateEvidence(reason, file);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    if (!review) {
      setReview(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await apiClient.post(base, submission(selected, reason, file), {
        headers: { "Content-Type": "multipart/form-data" },
      });
      void cache.invalidateQueries({ queryKey: ["justifications", ...scope] });
      toast.success("Justificación registrada. Pendiente de revisión.");
      saved();
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setError(
        status === 413
          ? "El servidor rechazó el tamaño del archivo."
          : status === 403 || status === 404
            ? "Ya no tienes acceso a esta jornada."
            : status === 422
              ? getApiErrorMessage(err, "Revisa los datos ingresados.")
              : "No se pudo confirmar el envío. Consulta el historial antes de reintentar.",
      );
      setReview(false);
      void cases.refetch();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="min-w-0 space-y-4">
      {review && ready ? (
        <div className="space-y-3">
          <div className="rounded-xl bg-indigo-50 p-4 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
            <p className="font-semibold">{selected.label}</p>
            <p>{localDate(date)}</p>
          </div>
          <h3 className="font-semibold">Revisa el motivo</h3>
          <p className="max-h-32 overflow-auto whitespace-pre-wrap break-words">
            {reason.trim()}
          </p>
          {file && <p className="break-all text-sm">Adjunto · {file.name}</p>}
          <p className={muted}>
            La solicitud quedará pendiente de revisión. Se conservarán las
            marcaciones originales.
          </p>
        </div>
      ) : (
        <>
          <label className="block space-y-1.5 font-medium">
            <span>Fecha de la incidencia</span>
            <Input
              type="date"
              required
              className="w-full border-slate-300"
              max={today}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setReason("");
                setFile(null);
                select("");
                setError("");
                setReview(false);
              }}
            />
          </label>
          {!date || date > today ? (
            <p role="alert">Selecciona hoy o una fecha anterior.</p>
          ) : cases.isPending ? (
            <p role="status">Consultando la jornada…</p>
          ) : cases.isError ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => cases.refetch()}
            >
              Reintentar consulta
            </Button>
          ) : !items.length ? (
            <p className={panel}>
              No hay incidencias justificables en esta fecha. Las jornadas sin
              marcaciones pendientes de cierre aún no cuentan como faltas.
            </p>
          ) : (
            <fieldset className="min-w-0 space-y-2">
              <legend className="font-medium">¿Qué deseas justificar?</legend>
              {items.map((i) => (
                <label
                  key={incidentKey(i)}
                  className={
                    panel +
                    " flex items-center gap-3 has-checked:border-indigo-400 has-checked:bg-indigo-50 dark:has-checked:bg-indigo-950"
                  }
                >
                  <input
                    type="radio"
                    name="incident"
                    className="size-4 accent-indigo-600"
                    disabled={i.blocked}
                    checked={selected === i}
                    onChange={() => {
                      select(incidentKey(i));
                      setReview(false);
                      setError("");
                    }}
                  />
                  <span>
                    {i.label}
                    {i.blocked && (
                      <span className={"block " + muted}>
                        Ya existe una solicitud pendiente o aprobada.
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          {ready && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="reason" className="font-medium">
                  Motivo
                </label>
                <textarea
                  id="reason"
                  className="block w-full rounded-lg border border-slate-300 bg-transparent p-3"
                  rows={3}
                  placeholder="Explica lo sucedido"
                  required
                  maxLength={3000}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setError("");
                  }}
                />
                <p className={muted}>
                  Mínimo 10 caracteres · {reason.trim().length}/3000
                </p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="evidence" className="font-medium">
                  Documento de sustento (opcional)
                </label>
                <input
                  id="evidence"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="sr-only"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null);
                    e.target.value = "";
                    setError("");
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById("evidence")?.click()}
                  >
                    <FileText />
                    {file ? "Cambiar archivo" : "Adjuntar archivo"}
                  </Button>
                  {file && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setFile(null);
                        setError("");
                      }}
                    >
                      Quitar
                    </Button>
                  )}
                </div>
                {file && <p className="break-all">{file.name}</p>}
                <p className={muted}>PDF, JPG o PNG de hasta 5 MB.</p>
              </div>
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-rose-600">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => (review && ready ? setReview(false) : back())}
        >
          {review && ready ? "Editar datos" : "Volver al detalle"}
        </Button>
        <Button disabled={!ready || busy || cases.isFetching} type="submit">
          {busy ? (
            <>
              <Loader2 className="animate-spin" />
              Enviando…
            </>
          ) : review && ready ? (
            "Confirmar envío"
          ) : (
            "Revisar solicitud"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Records({ scope, enrollment, back, busy, setBusy }: Scoped) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const query = useQuery({
    ...options,
    queryKey: ["justifications", ...scope, status, page],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{
          data: Justification[];
          meta: { last_page: number; total: number };
        }>(base, {
          params: {
            enrollment_id: enrollment,
            status: status || undefined,
            page,
            per_page: 5,
          },
          signal,
        })
      ).data,
  });
  async function download(row: Justification) {
    setBusy(true);
    try {
      const { data } = await apiClient.get<Blob>(
        base + "/" + row.id + "/attachment",
        { responseType: "blob" },
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(data);
      link.download = row.attachment.name || "documento";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      toast.error(
        "No se pudo descargar el documento. Verifica el acceso y vuelve a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <select
        className="w-full rounded-lg border border-slate-300 bg-card p-2"
        aria-label="Filtrar por estado"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="">Todos los estados</option>
        <option value="pending">Pendientes</option>
        <option value="approved">Aprobadas</option>
        <option value="rejected">Rechazadas</option>
      </select>
      {query.isPending ? (
        <p>Cargando historial…</p>
      ) : query.isError ? (
        <Button variant="outline" onClick={() => query.refetch()}>
          Reintentar consulta
        </Button>
      ) : !query.data.data.length ? (
        <p>No hay solicitudes para esta selección.</p>
      ) : (
        <>
          {query.data.data.map((r) => (
            <article key={r.id} className={panel + " space-y-2"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">
                  {r.attendance_mark
                    ? r.attendance_mark.status === "late"
                      ? "Tardanza"
                      : "Salida anticipada"
                    : "Jornada"}{" "}
                  · {localDate(r.attendance_day.date)}
                </h3>
                <span
                  className={
                    "rounded-full px-2 py-1 text-xs font-medium " +
                    (r.status === "pending"
                      ? "bg-amber-50 text-amber-800"
                      : r.status === "approved"
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-rose-50 text-rose-800")
                  }
                >
                  {r.status_label}
                </span>
              </div>
              <p className={muted}>
                {r.attendance_mark
                  ? "Marcación · " + limaStamp(r.attendance_mark.recorded_at)
                  : "Estado actual · " + r.attendance_day.status_label}
              </p>
              <p className="whitespace-pre-wrap break-words">{r.reason}</p>
              <p className={muted}>
                Registrada por{" "}
                {r.submitted_by?.username || "usuario institucional"} ·{" "}
                {limaStamp(r.created_at)}
              </p>
              {r.reviewed_at && (
                <p className={muted}>
                  Revisada por{" "}
                  {r.reviewed_by?.username || "usuario institucional"} ·{" "}
                  {limaStamp(r.reviewed_at)}
                </p>
              )}
              {r.review_comment && (
                <p className="break-words">Revisión · {r.review_comment}</p>
              )}
              {r.attachment.exists && (
                <Button
                  disabled={busy}
                  variant="outline"
                  className="max-w-full"
                  onClick={() => download(r)}
                >
                  <Download />
                  <span className="truncate">
                    {r.attachment.name || "Descargar sustento"}
                  </span>
                </Button>
              )}
            </article>
          ))}
          {query.data.meta.last_page > 1 && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Anterior
              </Button>
              <span>
                {page} / {query.data.meta.last_page}
              </span>
              <Button
                variant="outline"
                disabled={page >= query.data.meta.last_page}
                onClick={() => setPage(page + 1)}
              >
                Siguiente
              </Button>
            </div>
          )}
        </>
      )}
      <DialogFooter>
        <Button disabled={busy} variant="outline" onClick={back}>
          <ArrowLeft />
          Volver al detalle
        </Button>
      </DialogFooter>
    </>
  );
}

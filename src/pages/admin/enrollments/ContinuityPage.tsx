import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Students, control } from "./ContinuityStudents";
import {
  rosterChanged,
  choices,
  destinations,
  labels,
  restore,
  roomName,
  type Detail,
  type Draft,
  type Plan,
  type Room,
  type Year,
  type Row,
} from "./continuity";

const base = "/enrollment-continuity/";
const steps = ["Origen", "Destino", "Estudiantes", "Confirmación"];
const get = async <T,>(url: string): Promise<T> =>
  (await apiClient.get(base + url)).data.data;
const preview = async (
  source: number,
  year: number,
  items?: Row[],
): Promise<Plan> =>
  (
    await apiClient.post(base + "preview", {
      source_grade_section_id: source,
      academic_year_id: year,
      items: items && choices(items),
    })
  ).data.data;
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(
    new Date(),
  );
function message(e: unknown) {
  if (e instanceof Error && !isAxiosError(e)) return e.message;
  if (isAxiosError(e)) {
    const data = e.response?.data;
    if (e.response?.status === 403) return "No tienes permisos para continuar.";
    if (e.response?.status === 404)
      return "El borrador o el aula ya no están disponibles.";
    if (e.response?.status === 409)
      return data.message + " Vuelve a abrir el borrador.";
    if (e.response?.status === 422)
      return (
        Object.values(data.errors ?? {})
          .flat()
          .join(" ") || "Revisa las decisiones y las aulas."
      );
  }
  return "No se pudo verificar la operación. Revisa la conexión y vuelve a intentarlo.";
}

export function ContinuityPage() {
  const { id } = useAccess();
  const cache = useQueryClient();
  const [step, setStep] = useState(0);
  const [origin, setOrigin] = useState(0);
  const [source, setSource] = useState(0);
  const [target, setTarget] = useState(0);
  const [date, setDate] = useState(today);
  const [plan, setPlan] = useState<Plan>();
  const [draft, setDraft] = useState<Detail>();
  const [dirty, setDirty] = useState(false);
  const [customized, setCustomized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"confirm" | "discard" | "reset" | null>(
    null,
  );
  const [remove, setRemove] = useState<Detail>();
  const [result, setResult] = useState<Detail>();
  const years = useQuery({
    queryKey: ["continuity", id, "years"],
    queryFn: () => get<Year[]>("years"),
  });
  const drafts = useQuery({
    queryKey: ["continuity", id, "drafts"],
    queryFn: () => get<Draft[]>("drafts"),
    staleTime: 0,
  });
  const rooms = useQuery({
    queryKey: ["continuity", id, origin],
    enabled: !!origin,
    queryFn: () =>
      get<Room[]>("classrooms?mode=source&academic_year_id=" + origin),
  });
  const all = years.data ?? [];
  const yearName = (num: number) => all.find((y) => y.id === num)?.name ?? "";
  const later = all.filter((y) => Number(y.name) > Number(yearName(origin)));
  const active = later.find((y) => y.is_active) ?? later[0];
  const chosen = target || active?.id || 0;
  const count =
    plan?.items.filter(
      (r) => r.decision === "repeat" || r.decision === "promote",
    ).length ?? 0;
  const quantity = count === 1 ? "1 matrícula" : count + " matrículas";
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function go(n: number) {
    setError("");
    setStep(n);
    window.scrollTo(0, 0);
    document.querySelector("main")?.scrollTo(0, 0);
  }
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setModal(null);
      setError(message(e));
      toast.error(message(e));
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setCustomized(false);
    setOrigin(0);
    setTarget(0);
    setSource(0);
    setDate(today());
    setPlan(undefined);
    setResult(undefined);
    setDraft(undefined);
    setDirty(false);
    setModal(null);
    go(0);
  }
  async function load(year: number) {
    const p = await preview(source, year);
    if (!p.items.length)
      throw new Error("El aula de origen no tiene matrículas.");
    setTarget(year);
    setPlan(p);
    setCustomized(false);
    go(1);
  }
  async function reopen(item: Draft) {
    const d = await get<Detail>("drafts/" + item.id);
    if (d.status === "completed") {
      setResult(d);
      return;
    }
    const p = await preview(d.source_grade_section_id, d.academic_year_id);
    const restored = restore(p, d);
    setOrigin(all.find((y) => y.name === p.source.year)?.id ?? 0);
    setSource(d.source_grade_section_id);
    setTarget(d.academic_year_id);
    setDate(d.enrollment_date);
    setPlan({
      ...p,
      items: restored,
      default_grade_section_id: destinations(p, "promote").some(
        (r) => r.id === d.grade_section_id,
      )
        ? d.grade_section_id
        : p.default_grade_section_id,
    });
    setCustomized(true);
    setDraft(d);
    setDirty(true);
    go(2);
  }
  async function save() {
    if (!plan || !date) throw new Error("Selecciona una fecha de matrícula.");
    if (draft && !dirty) return draft;
    const data = {
      source_grade_section_id: source,
      academic_year_id: target,
      enrollment_date: date,
      grade_section_id: plan.default_grade_section_id,
      items: choices(plan.items),
      version: draft?.version,
    };
    const response = draft
      ? await apiClient.put(base + "drafts/" + draft.id, data)
      : await apiClient.post(base + "drafts", data);
    const saved: Detail = response.data.data;
    setDraft(saved);
    setDirty(false);
    void drafts.refetch();
    return saved;
  }
  async function confirm() {
    if (!plan) return;
    const latest = await preview(source, target, plan.items);
    if (rosterChanged(plan.items, latest.items))
      throw new Error(
        "Cambió el grupo. Vuelve al inicio y revisa las matrículas.",
      );
    const saved = await save();
    if (!saved) return;
    const response = await apiClient.post(
      base + "drafts/" + saved.id + "/confirm",
      { version: saved.version, confirm: true },
      { timeout: 90000 },
    );
    setResult(response.data.data);
    setModal(null);
    setDirty(false);
    void cache.invalidateQueries({
      predicate: (q) =>
        ["enrollments", "classrooms", "continuity", "students"].includes(
          String(q.queryKey[0]),
        ),
    });
    go(0);
  }
  async function discard() {
    if (!remove) return;
    await apiClient.delete(base + "drafts/" + remove.id, {
      data: { version: remove.version },
    });
    setModal(null);
    void drafts.refetch();
    toast.success("Borrador descartado.");
  }
  function change(items: Row[]) {
    if (plan) {
      setCustomized(true);
      setPlan({ ...plan, items });
      setDirty(true);
    }
  }
  if (result)
    return (
      <section className="mx-auto max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-card p-8 text-center space-y-4">
        <CheckCircle2 className="size-12 text-teal-600 mx-auto" />
        <h1 className="text-2xl font-semibold">Matrículas registradas</h1>
        <p>
          Total de matrículas para {yearName(result.academic_year_id)}:{" "}
          {result.summary.created}. Se conservó el historial de los{" "}
          {result.summary.total} estudiantes del grupo.
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button variant="outline" onClick={reset}>
            Otro grupo
          </Button>
          <Button asChild>
            <Link to="/admin/enrollments">Ver matrículas</Link>
          </Button>
        </div>
      </section>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {step === 0 ? (
            <Link
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              to="/admin/enrollments"
            >
              <ArrowLeft size={15} />
              Matrículas
            </Link>
          ) : (
            <button
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              disabled={busy}
              onClick={() => (dirty ? setModal("reset") : reset())}
            >
              <ArrowLeft size={15} />
              Volver al inicio
            </button>
          )}
          <h1 className="text-2xl font-semibold tracking-tight">
            Matrícula por continuidad
          </h1>
        </div>
        {step >= 2 && (
          <Button
            disabled={busy || (!!draft && !dirty)}
            variant="outline"
            onClick={() =>
              run(async () => {
                await save();
                toast.success("Borrador guardado.");
              })
            }
          >
            <Save />
            {draft && !dirty ? "Borrador guardado" : "Guardar borrador"}
          </Button>
        )}
      </div>
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((s, i) => (
          <li
            key={s}
            aria-current={step === i ? "step" : undefined}
            className={
              "flex gap-2 items-center p-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 font-medium " +
              (i === step
                ? "bg-slate-900 text-white dark:bg-slate-700"
                : "bg-card text-muted-foreground")
            }
          >
            <span
              className={
                "rounded-full size-6 inline-grid place-items-center text-xs " +
                (i === step
                  ? "bg-primary text-primary-foreground"
                  : i < step
                    ? "bg-teal-100 text-teal-900"
                    : "bg-muted")
              }
            >
              {i < step ? <Check size={14} /> : i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-300 p-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}
      {(years.isError || rooms.isError || drafts.isError) && (
        <Button
          variant="outline"
          onClick={() => cache.invalidateQueries({ queryKey: ["continuity"] })}
        >
          Error de consulta · Reintentar
        </Button>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <section className="space-y-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-card p-4 sm:p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-semibold">
              {
                [
                  "Selecciona el aula de origen",
                  "Configura el destino",
                  "Revisa las decisiones",
                  "Confirma la distribución",
                ][step]
              }
            </h2>
            <p className="text-sm text-muted-foreground">
              {step === 0
                ? "Elige el grupo del año anterior. Puedes recuperar aulas que ya están inactivas."
                : plan &&
                  roomName(plan.source) +
                    " · " +
                    plan.source.year +
                    " → " +
                    plan.target_year.name +
                    " · " +
                    plan.items.length +
                    " estudiantes"}
            </p>
          </div>
          {step === 0 && (
            <>
              <div className="grid gap-4 sm:grid-cols-[1fr_2fr] text-sm font-medium">
                <label>
                  Año de origen
                  <select
                    className={control}
                    value={origin}
                    onChange={(e) => {
                      setOrigin(+e.target.value);
                      setSource(0);
                      setTarget(0);
                    }}
                  >
                    <option value="0">
                      {years.isPending ? "Cargando…" : "Selecciona un año"}
                    </option>
                    {all.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} · {y.enrollments_count} matrículas
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Aula de origen
                  <select
                    className={control}
                    value={source}
                    disabled={!origin}
                    onChange={(e) => setSource(+e.target.value)}
                  >
                    <option value="0">
                      {rooms.isFetching
                        ? "Cargando…"
                        : "Selecciona nivel, grado, sección y turno"}
                    </option>
                    {rooms.data?.map((r) => (
                      <option key={r.id} value={r.id}>
                        {roomName(r)} · {r.enrollments_count} estudiantes
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {origin > 0 && rooms.data?.length === 0 && (
                <p className="text-sm">
                  No hay aulas con matrículas en {yearName(origin)}. Selecciona
                  otro año de origen.
                </p>
              )}
              {origin > 0 && !later.length && (
                <p className="text-sm">
                  Necesitas un año académico posterior para continuar.
                </p>
              )}
            </>
          )}
          {plan && step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 text-sm font-medium">
                <label>
                  Año de destino
                  <select
                    disabled={!!draft || customized}
                    className={control}
                    value={target}
                    onChange={(e) => {
                      const y = +e.target.value;
                      void run(() => load(y));
                    }}
                  >
                    {later.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Fecha de matrícula
                  <input
                    type="date"
                    className={control}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setDirty(true);
                    }}
                  />
                </label>
                <label className="sm:col-span-2">
                  Aula para promociones
                  <select
                    className={control}
                    value={plan.default_grade_section_id ?? 0}
                    onChange={(e) => {
                      const next = +e.target.value;
                      setCustomized(true);
                      setPlan({
                        ...plan,
                        default_grade_section_id: next,
                        items: plan.items.map((r) =>
                          !r.blocked &&
                          ((r.decision === "promote" &&
                            r.grade_section_id ===
                              plan.default_grade_section_id) ||
                            (!plan.default_grade_section_id &&
                              r.decision === "pending" &&
                              !r.flags.length &&
                              !customized))
                            ? {
                                ...r,
                                decision: "promote",
                                grade_section_id: next,
                              }
                            : r,
                        ),
                      });
                      setDirty(true);
                    }}
                  >
                    <option value="0" disabled>
                      Elige un aula o asigna destinos individuales
                    </option>
                    {destinations(plan, "promote").map((r) => (
                      <option key={r.id} value={r.id}>
                        {roomName(r)} · {r.occupied}/{r.capacity}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="rounded-lg bg-muted p-4 text-sm">
                {plan.next_grade
                  ? "Se sugiere el grado siguiente. Revisa quiénes aprobaron antes de confirmar."
                  : "Sin grado siguiente. Revisa posibles egresados y repitentes."}{" "}
                La capacidad es referencial y se puede superar.
              </p>
            </>
          )}
          {step === 2 && plan && (
            <>
              <p className="text-sm text-muted-foreground">
                Las casillas permiten editar en grupo. Solo se matriculará a
                quienes tengan “Promover” o “Repetir grado”.
              </p>
              {draft && dirty && (
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  Revisa los cambios antes de guardar. Los casos que requieren
                  revisión quedan pendientes.
                </p>
              )}
              <Students plan={plan} change={change} />
            </>
          )}
          {step === 3 && plan && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {Object.entries(labels).map(([key, label]) => (
                  <div key={key} className="rounded-lg bg-muted p-3">
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className="text-2xl font-semibold">
                      {plan.items.filter((r) => r.decision === key).length}
                    </div>
                  </div>
                ))}
              </div>
              <p className="font-medium">
                Distribución al {date.split("-").reverse().join("/")}
              </p>
              {plan.classrooms
                .filter((r) => r.added)
                .map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-3 text-sm"
                  >
                    <span>{roomName(r)}</span>
                    <span>
                      Actuales: {r.occupied} · Ingresos: {r.added}{" "}
                      <strong
                        className={
                          r.projected > r.capacity
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-teal-700 dark:text-teal-300"
                        }
                      >
                        {" "}
                        · {r.projected}/{r.capacity}
                      </strong>
                    </span>
                  </div>
                ))}
              <p className="text-sm text-muted-foreground">
                La capacidad es referencial. Los pendientes se podrán matricular
                en otra operación.
              </p>
            </>
          )}
          <div className="flex flex-wrap justify-between gap-3 items-center border-t border-slate-200 dark:border-slate-700 pt-4">
            {step > 0 ? (
              <Button
                variant="outline"
                onClick={() =>
                  step === 1
                    ? dirty
                      ? setModal("reset")
                      : reset()
                    : go(step - 1)
                }
              >
                <ArrowLeft />
                Atrás
              </Button>
            ) : (
              <span />
            )}
            {busy ? (
              <span role="status">Procesando…</span>
            ) : step === 0 ? (
              <Button
                disabled={!source || !chosen}
                onClick={() => run(() => load(chosen))}
              >
                Continuar
                <ArrowRight />
              </Button>
            ) : step === 1 ? (
              <Button disabled={!date} onClick={() => go(2)}>
                Revisar estudiantes
                <ArrowRight />
              </Button>
            ) : step === 2 ? (
              <Button
                disabled={!count}
                onClick={() =>
                  run(async () => {
                    if (!plan) return;
                    const p = await preview(source, target, plan.items);
                    if (
                      p.items.length !== plan.items.length ||
                      rosterChanged(plan.items, p.items)
                    )
                      throw new Error(
                        "Cambió la lista de origen. Vuelve al inicio y revisa el grupo.",
                      );
                    setPlan({
                      ...p,
                      default_grade_section_id: plan.default_grade_section_id,
                    });
                    go(3);
                  })
                }
              >
                Revisar {quantity}
                <ArrowRight />
              </Button>
            ) : (
              <Button disabled={!count} onClick={() => setModal("confirm")}>
                Confirmar {quantity}
              </Button>
            )}
          </div>
        </section>
        {step === 0 && !!drafts.data?.length && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-card p-5">
            <h2 className="font-semibold">Mis borradores</h2>
            {drafts.data.map((d) => (
              <div
                key={d.id}
                className="mt-3 flex flex-wrap gap-2 items-center border-t border-slate-200 dark:border-slate-700 pt-3 text-sm"
              >
                <span className="grow">
                  Borrador #{d.id} · Aula de origen #{d.source_grade_section_id}{" "}
                  → {yearName(d.academic_year_id)} ·{" "}
                  {d.enrollment_date.split("-").reverse().join("/")}
                </span>
                <Button variant="outline" onClick={() => run(() => reopen(d))}>
                  Retomar
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={"Descartar borrador " + d.id}
                  onClick={() =>
                    run(async () => {
                      setRemove(await get<Detail>("drafts/" + d.id));
                      setModal("discard");
                    })
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </section>
        )}
      </fieldset>
      <AlertDialog
        open={!!modal}
        onOpenChange={(open) => {
          if (!open && !busy) setModal(null);
        }}
      >
        {modal && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {modal === "confirm"
                  ? "¿Registrar " + quantity + "?"
                  : modal === "discard"
                    ? "¿Descartar el borrador?"
                    : "¿Volver al inicio?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {modal === "confirm"
                  ? "Se guardará el grupo y se crearán las matrículas para " +
                    yearName(target) +
                    ". Se conservarán las matrículas anteriores."
                  : modal === "discard"
                    ? "Se eliminarán las decisiones de este borrador. Las matrículas existentes se conservarán."
                    : "Se perderán los cambios sin guardar."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
              <Button
                disabled={busy}
                onClick={() =>
                  modal === "confirm"
                    ? run(confirm)
                    : modal === "discard"
                      ? run(discard)
                      : reset()
                }
              >
                {busy
                  ? "Procesando…"
                  : modal === "confirm"
                    ? "Registrar matrículas"
                    : modal === "discard"
                      ? "Descartar"
                      : "Volver al inicio"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

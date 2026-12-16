import { AcademicContext } from "@/components/shared/AcademicContext";
import { useAppContextStore } from "@/store/app-context.store";
import { GradeSectionPicker } from "@/features/classrooms/components/GradeSectionPicker";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  X,
  UsersRound,
  School,
} from "lucide-react";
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
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { roomName, type Room, type Year } from "./continuity";
import { selectGroup, conflicts, type Candidate } from "./bulk";

type Options = { years: Year[]; academic_year_id: number; classrooms: (Room & { educational_level_id: number })[] };
type Results = { data: Candidate[]; total: number; pages: number };
const base = "/bulk-enrollments";
const panel =
  "rounded-xl border border-slate-200 dark:border-slate-700 bg-card p-4 sm:p-5 shadow-sm space-y-4 min-w-0";
const field =
  "mt-1 h-10 w-full min-w-0 rounded-md border border-slate-300 dark:border-slate-600 bg-background px-3 text-sm font-normal";
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" }).format(
    new Date(),
  );
export function BulkEnrollmentPage() {
  const { id, can } = useAccess();
  const year = useAppContextStore(s => s.academicYear);
  const level = useAppContextStore(s => s.educationalLevel);
  const global = can("configuracion.ver");
  if (!id) return null;
  if (global && (!year || !level)) return <p>Selecciona año y nivel en la barra superior.</p>;
  return <BulkForm key={String(id) + "-" + global}
    context={global && year && level ? { year: year.id, level: level.id } : null} />;
}

type Destination = { year: number; level: number };
function BulkForm({ context }: { context: Destination | null }) {
  const { id } = useAccess();
  const [destination, setDestination] = useState(context);
  const changed = context?.year !== destination?.year || context?.level !== destination?.level;
  const cache = useQueryClient();
  const [year, setYear] = useState(context?.year ?? 0);
  const [roomId, setRoom] = useState(0);
  const [date, setDate] = useState(today);
  const [input, setInput] = useState("");
  const [q, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Candidate[]>([]);
  const [dialog, setDialog] = useState<"review" | "year" | "clear" | null>(
    null,
  );
  const [nextYear, setNextYear] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState<number[]>([]);
  const [result, setResult] = useState("");
  const options = useQuery({
    queryKey: ["bulk", id, "options", year],
    queryFn: async () =>
      (
        await apiClient.get<{ data: Options }>(base + "/options", {
          params: { academic_year_id: year || undefined },
        })
      ).data.data,
    staleTime: 30000,
  });
  const current = year || options.data?.academic_year_id || 0;
  const yearName = options.data?.years.find((y) => y.id === current)?.name;
  const candidates = useQuery({
    queryKey: ["bulk", id, "students", current, page, q],
    enabled: !!current && !result,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<Results>(base + "/students", {
          params: { academic_year_id: current, page, q: q || undefined },
          signal,
        })
      ).data,
    gcTime: 0,
  });
  const rows = candidates.data?.data ?? [];
  const ids = new Set(selected.map((s) => s.id));
  const all = !!rows.length && rows.every((s) => ids.has(s.id));
  const available = (options.data?.classrooms ?? []).filter(r =>
    !destination || r.educational_level_id === destination.level);
  const room = available.find((r) => r.id === roomId);
  const count = selected.length;
  const projected = (room?.occupied ?? 0) + count;
  function change(group: Candidate[], add: boolean) {
    const updated = selectGroup(selected, group, add);
    setSelected(updated);
    setInvalid(invalid.filter((n) => updated.some((s) => s.id === n)));
    setError("");
  }
  function search(text: string) {
    setQuery(text.trim());
    setPage(1);
  }
  function reset(value: number) {
    setYear(value);
    setRoom(0);
    setInput("");
    search("");
    setSelected([]);
    setError("");
    setInvalid([]);
    setDialog(null);
    setResult("");
  }
  async function register() {
    if (changed || !room || !count || busy || !date) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.post(
        base,
        {
          academic_year_id: current,
          grade_section_id: room.id,
          enrollment_date: date,
          student_ids: selected.map((s) => s.id),
          confirm: true,
        },
        { timeout: 60000 },
      );
      setResult(data.data.created + " · " + roomName(room) + " · " + yearName);
      setSelected([]);
      void cache.invalidateQueries({
        predicate: (x) =>
          [
            "bulk",
            "enrollments",
            "continuity",
            "classrooms",
            "students",
          ].includes(String(x.queryKey[0])),
      });
    } catch (e) {
      const payload = isAxiosError(e) ? e.response?.data : null;
      const bad = conflicts(payload?.errors ?? {}, selected);
      setInvalid(bad);
      setError(
        bad.length
          ? "Hay estudiantes que ya no están disponibles. Quita los señalados antes de volver a confirmar."
          : isAxiosError(e) && e.response?.status === 422
            ? String(
                Object.values(payload?.errors ?? {}).flat()[0] ??
                  "Revisa la fecha y el aula.",
              )
            : isAxiosError(e) && e.response?.status === 403
              ? "No tienes permiso para matricular."
              : "No se pudo verificar el resultado. Consulta Matrículas antes de volver a intentarlo.",
      );
      void candidates.refetch();
      void options.refetch();
    } finally {
      setDialog(null);
      setBusy(false);
    }
  }
  if (changed && context) {
    if (busy) return <p role="status">Terminando la matrícula anterior…</p>;
    if (count || result) return (
      <section className={panel}>
        <AcademicContext />
        <p role="status">{result || "Hay " + count + " estudiantes seleccionados en el contexto anterior."}</p>
        <p>Para conservar la vista anterior, vuelve al año y nivel anteriores en la barra superior.</p>
        <Button onClick={() => { setDestination(context); reset(context.year); }}>
          {count ? "Descartar selección y cambiar" : "Continuar con el nuevo contexto"}
        </Button>
      </section>
    );
    setDestination(context);
    reset(context.year);
    return null;
  }
  if (result)
    return (
      <section className={panel + " mx-auto max-w-lg text-center"}>
        <CheckCircle2 className="mx-auto size-12 text-teal-600" />
        <h1 className="text-xl font-semibold">Matrículas registradas</h1>
        <p>{result}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => reset(current)}>
            Otro grupo
          </Button>
          <Button asChild>
            <Link to="/admin/enrollments">Ver matrículas</Link>
          </Button>
        </div>
      </section>
    );
  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-6">
      <Link
        className="inline-flex items-center gap-2 text-sm text-muted-foreground"
        to="/admin/enrollments"
      >
        <ArrowLeft size={15} />
        Matrículas
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Matrícula masiva
        </h1>
        <p className="text-sm text-muted-foreground">
          Matricula en una misma aula a estudiantes registrados que aún no
          tienen matrícula en el año elegido.
        </p>
      </div>
      <section className={panel}>
        <h2 className="flex gap-2 items-center font-semibold">
          <School size={18} />
          Destino
        </h2>
        {options.isError ? (
          <Button onClick={() => options.refetch()}>
            Volver a cargar aulas
          </Button>
        ) : (
          <div className={"grid gap-3 text-sm font-medium " + (destination ? "sm:grid-cols-[2fr_1fr]" : "sm:grid-cols-[1fr_2.5fr_1.25fr]")}>
            {destination ? <div className="sm:col-span-2"><AcademicContext /></div> : <label>
              Año académico
              <select
                className={field}
                value={current}
                disabled={options.isPending}
                onChange={(e) => {
                  const n = +e.target.value;
                  if (count) {
                    setNextYear(n);
                    setDialog("year");
                  } else reset(n);
                }}
              >
                {!current && (
                  <option value="0">
                    {options.isPending ? "Cargando…" : "Sin años"}
                  </option>
                )}
                {options.data?.years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </select>
            </label>}
            <GradeSectionPicker
              key={[current, destination?.level].join("-")}
              rooms={available.map(r => ({
                ...r, detail: r.occupied + "/" + r.capacity,
              }))}
              value={room?.id ?? null}
              onChange={(id) => { setRoom(id ?? 0); setError(""); }}
            />
            <label>
              Fecha de matrícula
              <input
                className={field}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            {destination && !options.isPending && !available.length && (
              <p className="sm:col-span-2 text-muted-foreground">No hay aulas activas para este año y nivel.</p>
            )}
          </div>
        )}
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className={panel}>
          <div className="flex justify-between gap-2">
            <h2 className="font-semibold">Estudiantes disponibles</h2>
            <span className="text-sm text-muted-foreground">
              {candidates.data?.total ?? 0} resultados
            </span>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              search(input);
            }}
          >
            <input
              type="search"
              maxLength={100}
              className={field + " mt-0"}
              value={input}
              aria-label="Buscar estudiante"
              placeholder="Nombre, apellidos o código"
              onChange={(e) => {
                setInput(e.target.value);
                if (!e.target.value) search("");
              }}
            />
            <Button type="submit" variant="outline">
              <Search />
              Buscar
            </Button>
          </form>
          {q && (
            <button
              className="text-sm underline"
              onClick={() => {
                setInput("");
                search("");
              }}
            >
              Limpiar búsqueda «{q}»
            </button>
          )}
          {candidates.isError ? (
            <Button variant="outline" onClick={() => candidates.refetch()}>
              Reintentar consulta
            </Button>
          ) : !current || candidates.isPending ? (
            <p>
              {current
                ? "Buscando estudiantes…"
                : "Elige un año para comenzar."}
            </p>
          ) : !rows.length ? (
            <p className="text-sm text-muted-foreground">
              {q
                ? "No hay coincidencias."
                : "No hay estudiantes disponibles en esta página."}
            </p>
          ) : (
            <div className="max-h-[46dvh] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
              <label className="sticky top-0 flex items-center gap-3 bg-muted p-3 text-sm font-medium">
                <input
                  type="checkbox"
                  className="size-4"
                  checked={all}
                  onChange={() => change(rows, !all)}
                />
                Seleccionar esta página ({rows.length})
              </label>
              {rows.map((s) => (
                <label
                  key={s.id}
                  className={
                    "flex cursor-pointer items-center gap-3 border-t border-slate-200 dark:border-slate-700 p-3 text-sm " +
                    (ids.has(s.id)
                      ? "bg-teal-50 dark:bg-teal-950"
                      : "hover:bg-muted/50")
                  }
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0"
                    checked={ids.has(s.id)}
                    onChange={() => change([s], !ids.has(s.id))}
                  />
                  <span className="grow font-medium">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {s.code}
                  </span>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </Button>
            <span>
              {page} de {candidates.data?.pages ?? page}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= (candidates.data?.pages ?? page)}
              onClick={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </div>
        </section>
        <section className={panel}>
          <div className="flex justify-between items-center gap-2">
            <h2 className="font-semibold flex items-center gap-2">
              <UsersRound size={18} />
              Selección ({count})
            </h2>
            {!!count && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setDialog("clear")}
              >
                Vaciar
              </Button>
            )}
          </div>
          {room ? (
            <div className="rounded-lg bg-muted p-4 text-sm space-y-1">
              <p className="font-semibold">{roomName(room)}</p>
              <p>
                Ocupación prevista{" "}
                <strong
                  className={
                    projected > room.capacity
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-teal-700 dark:text-teal-300"
                  }
                >
                  {projected}/{room.capacity}
                </strong>
              </p>
              <p className="text-xs text-muted-foreground">
                {room.occupied} actuales + {count} seleccionados. La capacidad
                es referencial.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Selecciona un aula para ver la ocupación prevista.
            </p>
          )}
          {!!count && (
            <div className="max-h-[32dvh] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700">
              {selected.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2 py-2 text-sm"
                >
                  <div className="grow">
                    {s.name}
                    <div className="text-xs text-muted-foreground">
                      {s.code}
                      {invalid.includes(s.id) && (
                        <strong className="text-red-600">
                          {" "}
                          · No disponible
                        </strong>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={"Quitar " + s.code}
                    onClick={() => change([s], false)}
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Se conserva la selección al buscar y cambiar de página. Si sales de
            esta pantalla se perderá.
          </p>
          {(error || count > 500 || !!invalid.length) && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {count > 500
                ? "Selecciona hasta 500 estudiantes por operación."
                : error || "Quita los estudiantes no disponibles."}
            </p>
          )}
          <Button
            className="w-full"
            disabled={
              !room ||
              !date ||
              !count ||
              busy ||
              count > 500 ||
              !!invalid.length
            }
            onClick={() => setDialog("review")}
          >
            Revisar selección ({count})
          </Button>
        </section>
      </div>
      <AlertDialog
        open={!!dialog}
        onOpenChange={(open) => {
          if (!open && !busy) setDialog(null);
        }}
      >
        {dialog && (
          <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {dialog === "review"
                  ? "¿Confirmar matrícula masiva?"
                  : dialog === "year"
                    ? "¿Cambiar de año?"
                    : "¿Vaciar selección?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {dialog === "review" && room
                  ? roomName(room) +
                    " · " +
                    yearName +
                    " · " +
                    date.split("-").reverse().join("/")
                  : "Se quitarán los estudiantes seleccionados. Las matrículas existentes se conservan."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {dialog === "review" && (
              <>
                <p className="text-sm font-medium">
                  Estudiantes por matricular · {count}
                </p>
                <ol className="max-h-[35dvh] overflow-y-auto list-decimal list-inside text-sm space-y-2">
                  {selected.map((s) => (
                    <li key={s.id}>
                      {s.name} · {s.code}
                    </li>
                  ))}
                </ol>
              </>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
              <Button
                disabled={busy}
                onClick={() => {
                  if (dialog === "review") return void register();
                  if (dialog === "year") reset(nextYear);
                  else {
                    change(selected, false);
                    setDialog(null);
                  }
                }}
              >
                {busy
                  ? "Registrando…"
                  : dialog === "review"
                    ? "Registrar matrículas"
                    : dialog === "year"
                      ? "Cambiar año"
                      : "Vaciar selección"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

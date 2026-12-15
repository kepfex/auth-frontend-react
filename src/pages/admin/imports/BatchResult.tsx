import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CheckCircle2, CircleAlert, Loader2, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { canVisit } from "@/router/access";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { choices, nextStep, working, type Batch, type Kind } from "./school";

const labels = {
  uploaded: "En espera de validación", validating: "Validando archivo", ready: "Archivo validado",
  importing_family: "Guardando fichas y vínculos", families_imported: "Familias guardadas",
  enrolling: "Registrando matrículas", completed: "Importación completada",
  failed: "No se pudo procesar el archivo", needs_review: "Hay filas por corregir",
};
const actions = {
  students: "Confirmar estudiantes", guardians: "Confirmar apoderados",
  links: "Confirmar vinculaciones", integral: "Confirmar familias", enrollments: "Confirmar matrículas",
};
const sheetName = (s: string) => s === "Matriculas" ? "Matrículas" : s;
function problem(error: unknown) {
  const status = isAxiosError(error) ? error.response?.status : 0;
  if (status === 403) return "Tu cuenta ya no tiene permisos para esta carga.";
  if (status === 404 || status === 410) return "Esta carga venció o no está disponible para tu cuenta. Vuelve a validar el Excel.";
  if (status === 422 || status === 409) return "La carga no está lista. Actualiza su estado antes de continuar.";
  return "No se pudo verificar la operación. Consulta el estado antes de volver a confirmar.";
}

export function BatchResult({ batchKey, reset }: { batchKey: string; reset: (type: Kind) => void }) {
  const { id, can } = useAccess();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ReturnType<typeof nextStep>>(null);
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState("");
  const url = "/school-imports/" + encodeURIComponent(batchKey);
  const query = useQuery({
    queryKey: ["school-import", id, batchKey, page],
    queryFn: async ({ signal }) => (await apiClient.get<{data: Batch}>(url, { params: { page }, signal })).data.data,
    refetchInterval: q => working(q.state.data?.status) && !q.state.error ? 2000 : false,
    retry: false, gcTime: 0, staleTime: 0,
  });
  const batch = query.data;
  useEffect(() => {
    if (batch?.summary?.family || batch?.summary?.enrollments) {
      const affected = ["students", "persons", "guardians", "student-qr-cards", "enrollments", "classrooms"];
      void client.invalidateQueries({
        predicate: q => affected.includes(String(q.queryKey[0])),
        refetchType: "none",
      });
    }
  }, [client, batch?.summary?.family, batch?.summary?.enrollments]);
  if (query.isError) return (
    <section className="space-y-4 rounded-xl border p-6">
      <p role="alert">{problem(query.error)}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => query.refetch()}>Consultar estado</Button>
        <Button variant="outline" onClick={() => reset(batch?.type ?? "students")}>Nueva carga</Button>
      </div>
    </section>
  );
  if (!batch) return <p role="status">Consultando la carga…</p>;
  const { status, summary, issues, type } = batch;
  const step = nextStep(batch);
  const title = step === "enrollments" ? actions.enrollments : actions[type];
  const pending = working(status);
  const attention = status === "failed" || status === "needs_review";
  const sheets = Object.entries(summary?.sheets ?? {});
  const count = step === "enrollments" ? summary?.sheets?.Matriculas
    : sheets.reduce((n, [name, rows]) => name === "Matriculas" ? n : n + rows, 0);
  const family = summary?.family;
  const enrolled = summary?.enrollments;
  const totals = [
    ["Personas", family?.people_created, family?.people_reused],
    ["Estudiantes", family?.students_created, family?.students_reused],
    ["Apoderados", family?.guardians_created, family?.guardians_reused],
    ["Vínculos", family?.links_created, family?.links_reused],
    ["Matrículas", enrolled?.created, enrolled?.reused],
  ].filter(([, created, reused]) => created || reused);
  const note = step === "enrollments"
    ? "Se registrarán las matrículas en las aulas del archivo. Las matrículas idénticas se reutilizan. La capacidad del aula es informativa."
    : type === "students"
      ? "Se crearán las fichas necesarias y un código y QR por estudiante nuevo. No se registrarán matrículas."
      : "Se guardarán los datos indicados sin sobrescribir fichas existentes." +
        (summary?.sheets?.Matriculas ? " Las matrículas se confirmarán por separado." : "");
  async function confirm() {
    if (!step || saving || open !== step) return;
    setSaving(true);
    setWarning("");
    try {
      await apiClient.post(url + "/confirm-" + step, { confirm: true });
    } catch (e) { setWarning(problem(e)); }
    finally {
      setOpen(null);
      await query.refetch();
      setSaving(false);
    }
  }
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-center gap-3" role="status">
        {pending ? <Loader2 className="animate-spin text-muted-foreground" /> : attention
          ? <CircleAlert className="text-amber-600" /> : <CheckCircle2 className="text-emerald-600" />}
        <div>
          <p className="text-xs font-medium text-muted-foreground">{choices.find(c => c.type === type)?.title} · Lote {batch.key.slice(0, 8)}</p>
          <h2 className="text-lg font-semibold">{labels[status]}</h2>
        </div>
      </div>
      {pending && <div className="space-y-2 text-sm text-muted-foreground">
        <progress className="w-full accent-emerald-600" aria-label="Procesamiento en curso" />
        <p>{status === "validating" && batch.processed > 0 && `${batch.processed} filas leídas. `}El estado se actualiza automáticamente. Si tarda, comprueba la cola de importaciones.</p>
      </div>}
      {sheets.length > 0 && <div className="flex flex-wrap gap-2">
        {sheets.map(([name, n]) => <span key={name} className="rounded-lg bg-muted px-3 py-2 text-sm">
          {sheetName(name)} <strong className="ml-1 tabular-nums">{n}</strong>
        </span>)}
      </div>}
      {summary?.message && <p className="text-sm" role="alert">{summary.message}</p>}
      {totals.length > 0 && <div className="space-y-2">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="mb-2 text-left font-semibold">Registros guardados</caption>
          <thead className="text-xs text-muted-foreground"><tr><th>Tipo</th><th className="text-right">Nuevos</th><th className="text-right">Reutilizados</th></tr></thead>
          <tbody>{totals.map(([name, created, reused]) => <tr className="border-b" key={name}>
            <td className="py-2">{name}</td><td className="text-right">{created}</td><td className="text-right">{reused}</td>
          </tr>)}</tbody>
        </table>
        {!!family?.qr_created && <p className="text-sm">QR generados · {family.qr_created}</p>}
      </div>}
      {issues && <div className="space-y-3">
        <p className="text-sm">Filas con observaciones · {summary?.invalid}. Corrige el Excel y vuelve a validarlo.</p>
        <div className="overflow-x-auto"><table className="w-full min-w-96 text-left text-sm">
          <thead className="bg-muted"><tr>{["Hoja", "Fila", "Observación"].map(h => <th className="p-2" key={h}>{h}</th>)}</tr></thead>
          <tbody>{issues.data.map(row => <tr className="border-b align-top" key={row.sheet + row.row_number}>
            <td className="p-2">{sheetName(row.sheet)}</td><td className="p-2 font-semibold">{row.row_number}</td>
            <td className="p-2">{row.errors.join(" ")}</td></tr>)}</tbody>
        </table></div>
        {issues.last_page > 1 && <div className="flex flex-wrap items-center gap-3 text-sm">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</Button>
          {page} de {issues.last_page}
          <Button variant="outline" disabled={page >= issues.last_page} onClick={() => setPage(page + 1)}>Siguiente</Button>
        </div>}
      </div>}
      {step && <p className="rounded-xl bg-muted/60 p-4 text-sm leading-6">{note}</p>}
      {warning && step && <p role="alert" className="text-sm text-destructive">{warning}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {!pending && <Button variant="outline" disabled={saving} onClick={() => reset(type)}>{attention ? "Cargar archivo corregido" : "Nueva carga"}</Button>}
        {(pending || warning) && <Button variant="outline" disabled={query.isFetching} onClick={() => { setWarning(""); void query.refetch(); }}><RefreshCw /> Consultar estado</Button>}
        {status === "completed" && enrolled && canVisit("/admin/enrollments", can) && <Button asChild><Link to="/admin/enrollments">Ver matrículas</Link></Button>}
        {status === "completed" && !!summary?.sheets?.Estudiantes && can("estudiantes.ver") && <Button asChild><Link to="/admin/students">Ver estudiantes</Link></Button>}
        {step && <Button disabled={saving || query.isFetching} onClick={() => setOpen(step)}>{title}</Button>}
      </div>
      <AlertDialog open={!!open && step === open} onOpenChange={value => { if (!value && !saving) setOpen(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>Filas a procesar en este paso · {count}. {note} Esta acción guarda datos en el sistema.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
            <Button onClick={confirm} disabled={saving}>{saving ? "Enviando…" : "Confirmar y guardar"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

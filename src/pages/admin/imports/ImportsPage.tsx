import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { ArrowRight, BookUser, Check, Download, FileSpreadsheet, GraduationCap,
  Layers, Link2, UploadCloud, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { allowed, fileError, type Choice } from "./school";
import { BatchResult } from "./BatchResult";

const icons = { students: GraduationCap, guardians: Users, links: Link2, enrollments: BookUser, integral: Layers };
const notes = {
  students: "Crea la ficha de persona y el perfil de estudiante con código y QR. Puedes añadir apoderados y matrículas después.",
  guardians: "Registra cada apoderado una sola vez, aunque tenga varios hijos. La carga no crea cuentas de acceso.",
  links: "Usa los documentos de personas ya registradas. Añade una fila por cada relación y un solo apoderado principal por estudiante.",
  enrollments: "Copia los datos de la hoja Aulas. La capacidad es referencial. Para cambiar de año a un grupo usa Matrícula por continuidad.",
  integral: "Primero confirma estudiantes, apoderados y vínculos. Después podrás confirmar las matrículas del mismo archivo.",
};

export function ImportsPage() {
  const { can } = useAccess();
  const [params, setParams] = useSearchParams();
  const options = allowed(can);
  const current = options.find(c => c.type === params.get("type")) ?? options[0];
  const key = params.get("batch");
  const [busy, setBusy] = useState(false);
  if (!current) return <p role="alert">Tu cuenta necesita permisos para importar datos. Consulta con Administración.</p>;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Importar desde Excel</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {key ? "Revisa el resultado de la carga antes de continuar." : "Elige qué datos quieres registrar. Podrás revisarlos antes de guardar."}
        </p>
      </header>
      {key ? (
        <BatchResult key={key} batchKey={key} reset={type => setParams({ type }, { replace: true })} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(260px,2fr)_3fr]">
          <section className="space-y-2" aria-label="Tipo de importación">
            {options.map(option => {
              const Icon = icons[option.type];
              const selected = option === current;
              return (
                <button key={option.type} disabled={busy} aria-pressed={selected}
                  onClick={() => setParams({ type: option.type }, { replace: true })}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-wait ${selected
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950" : "bg-card hover:bg-muted"}`}>
                  <Icon className={`size-5 shrink-0 ${selected ? "text-emerald-600" : "text-muted-foreground"}`} />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{option.title}</span>
                    <span className="block text-xs leading-5 text-muted-foreground">{option.detail}</span>
                  </span>
                  {selected && <Check className="size-4 text-emerald-600" />}
                </button>
              );
            })}
          </section>
          <Upload key={current.type} choice={current} busy={busy} setBusy={setBusy}
            done={batch => setParams({ type: current.type, batch })} />
        </div>
      )}
    </div>
  );
}

function Upload({ choice, busy, setBusy, done }: {
  choice: Choice; busy: boolean; setBusy: (value: boolean) => void; done: (key: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number>();
  const [downloading, setDownloading] = useState(false);

  function select(files: FileList | null) {
    if (busy || !files?.length) return;
    const problem = files.length === 1 ? fileError(files[0]) : "Selecciona un solo archivo.";
    setError(problem);
    setFile(problem ? undefined : files[0]);
  }

  async function download() {
    setError("");
    setDownloading(true);
    try {
      const response = await apiClient.get("/school-imports/templates/" + choice.type, { responseType: "blob", timeout: 30000 });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data);
      link.download = "Plantilla-" + choice.title + ".xlsx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setError("No se pudo descargar la plantilla. Revisa tu conexión y tus permisos.");
    } finally { setDownloading(false); }
  }

  async function upload() {
    if (!file || busy) return;
    setBusy(true);
    setProgress(0);
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const result = await apiClient.post("/school-imports/" + choice.type, form, {
        headers: { "Content-Type": "multipart/form-data" }, timeout: 120000,
        onUploadProgress: e => setProgress(Math.round((e.progress ?? 0) * 100)),
      });
      done(result.data.data.key);
    } catch (e) {
      const response = isAxiosError(e) ? e.response : undefined;
      setError(response?.status === 413 ? "El servidor rechazó el tamaño del archivo."
        : response?.status === 429 ? "Espera un minuto antes de volver a validar."
        : response?.status === 403 ? "No tienes permiso para importar estos datos."
        : response?.status === 422 ? response.data?.errors?.file?.[0] || response.data?.message || "Revisa el archivo."
        : "No se pudo enviar el archivo. Revisa la conexión y vuelve a intentarlo.");
    } finally { setBusy(false); setProgress(undefined); }
  }

  return (
    <section className="min-w-0 space-y-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">{choice.title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{notes[choice.type]}</p>
      </div>
      <div className="space-y-2">
        <Button variant="outline" onClick={download} disabled={downloading || busy}>
          <Download /> {downloading ? "Descargando…" : "Descargar plantilla"}
        </Button>
        <p className="text-xs leading-5 text-muted-foreground">Completa desde la fila 5. Conserva los ceros del DNI y usa fechas AAAA-MM-DD.</p>
      </div>
      <input ref={input} type="file" hidden accept=".xlsx" aria-label="Libro de Excel"
        onChange={e => { select(e.target.files); e.target.value = ""; }} />
      <div onDragOver={e => { e.preventDefault(); if (!busy) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); select(e.dataTransfer.files); }}
        className={`rounded-xl border-2 border-dashed p-4 ${drag ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950" : "bg-muted/30"}`}>
        {file ? (
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="shrink-0 text-emerald-600" />
            <span className="min-w-0 flex-1 break-all text-sm font-medium">{file.name}
              <span className="block text-xs text-muted-foreground">{Math.ceil(file.size / 1024)} KB</span>
            </span>
            <Button size="icon" variant="ghost" disabled={busy} aria-label="Quitar archivo" onClick={() => { setFile(undefined); setError(""); }}><X /></Button>
          </div>
        ) : (
          <button className="flex w-full flex-col items-center gap-2 py-4 text-sm" onClick={() => input.current?.click()}>
            <UploadCloud className="size-7 text-emerald-600" />
            <span>Arrastra tu archivo o <strong className="underline underline-offset-4">selecciona un Excel</strong></span>
            <span className="text-xs text-muted-foreground">.xlsx · Hasta 10 MB y 5 000 filas por hoja</span>
          </button>
        )}
      </div>
      {progress !== undefined && <progress aria-label="Envío del archivo" className="w-full accent-emerald-600" value={progress} max={100} />}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Validar aún no guarda registros.</p>
        <Button onClick={upload} disabled={!file || busy}>{busy ? "Enviando…" : "Validar archivo"} <ArrowRight /></Button>
      </div>
    </section>
  );
}

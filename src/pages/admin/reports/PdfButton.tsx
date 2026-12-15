import { useState, useRef, useEffect } from "react";
import type {
  PDFDocumentProxy,
  PDFDocumentLoadingTask,
  RenderTask,
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  LoaderCircle,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogHeader,
} from "@/components/ui/dialog";
import {
  canExport,
  excelParams,
  excelPermissions,
  type ExcelParams,
  type ExcelReport,
} from "./excel";

function Preview({ file }: { file: Blob }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [rendered, setRendered] = useState(0);
  const [zoom, setZoom] = useState(100);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stopped = false,
      task: PDFDocumentLoadingTask | undefined;
    async function load() {
      const [lib, data] = await Promise.all([
        import("pdfjs-dist"),
        file.arrayBuffer(),
      ]);
      if (stopped) return;
      lib.GlobalWorkerOptions.workerSrc = workerUrl;
      task = lib.getDocument({
        data: new Uint8Array(data),
        useSystemFonts: true,
      });
      const doc = await task.promise;
      if (!stopped) setPdf(doc);
    }
    load().catch(() => {
      if (!stopped) setFailed(true);
    });
    return () => {
      stopped = true;
      void task?.destroy();
    };
  }, [file]);
  useEffect(() => {
    if (!pdf) return;
    let stopped = false,
      task: RenderTask | undefined;
    pdf
      .getPage(page)
      .then(async (p) => {
        const canvas = ref.current;
        if (stopped || !canvas) return;
        const viewport = p.getViewport({ scale: 2.4 });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        task = p.render({ canvas, viewport });
        await task.promise;
        if (!stopped) setRendered(page);
      })
      .catch(() => {
        if (!stopped) setFailed(true);
      });
    return () => {
      stopped = true;
      task?.cancel();
    };
  }, [pdf, page]);
  if (failed)
    return (
      <p role="alert">
        No se pudo mostrar la vista previa. Puedes descargar el PDF y abrirlo en
        tu dispositivo.
      </p>
    );
  const count = pdf?.numPages ?? 1;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            disabled={page === 1}
            aria-label="Página anterior del PDF"
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span aria-live="polite" className="text-center min-w-20">
            {pdf ? page + " de " + count : "Cargando…"}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={page === count}
            aria-label="Página siguiente del PDF"
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label="Reducir PDF"
            disabled={zoom <= 75}
            onClick={() => setZoom(zoom - 25)}
          >
            <ZoomOut />
          </Button>
          <span className="text-center min-w-12">{zoom}%</span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Ampliar PDF"
            disabled={zoom >= 300}
            onClick={() => setZoom(zoom + 25)}
          >
            <ZoomIn />
          </Button>
        </div>
      </div>
      <div
        key={page}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto rounded-md bg-slate-200 p-2 sm:p-4 dark:bg-slate-800"
      >
        {rendered !== page && (
          <p role="status" className="text-center">
            Preparando página…
          </p>
        )}
        <canvas
          ref={ref}
          data-rendered={rendered === page}
          aria-label={"Página " + page}
          style={{
            width: zoom + "%",
            visibility: rendered === page ? "visible" : "hidden",
          }}
          className="mx-auto shadow-md"
        />
      </div>
    </>
  );
}
export function PdfButton({
  report,
  params,
}: {
  report: ExcelReport;
  params: ExcelParams;
}) {
  const { can } = useAccess();
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Blob>();
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  if (!canExport(report, can, "pdf")) return null;
  async function open() {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const { data } = await apiClient.get<Blob>(
        "/attendance-reports/" + report + "/pdf",
        {
          params: excelParams(params),
          responseType: "blob",
          timeout: 120000,
          signal: controller.signal,
          headers: { Accept: "application/pdf, application/json" },
        },
      );
      if ((await data.slice(0, 5).text()) !== "%PDF-") throw new Error();
      setFile(data);
    } catch (error) {
      if (controller.signal.aborted) return;
      const status = isAxiosError(error) ? error.response?.status : undefined;
      toast.error(
        status === 403
          ? "No tienes permiso para exportar este PDF."
          : status === 404 || status === 422
            ? "Actualiza el reporte y revisa los filtros."
            : "No se pudo generar el PDF. Vuelve a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  function download() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "asistencia-" +
      excelPermissions[report] +
      "-" +
      new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") +
      ".pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="border-rose-300 text-rose-800 dark:text-rose-300 dark:border-rose-800"
        disabled={busy}
        onClick={open}
      >
        {busy ? <LoaderCircle className="animate-spin" /> : <FileText />}
        {busy ? "Generando PDF…" : "Vista previa PDF"}
      </Button>
      <Dialog
        open={!!file}
        onOpenChange={(value) => {
          if (!value) setFile(undefined);
        }}
      >
        <DialogContent className="flex h-[92dvh] w-[96vw] min-h-0 flex-col gap-3 p-3 sm:p-5 sm:max-w-5xl">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle>Vista previa PDF</DialogTitle>
            <DialogDescription>
              Incluye todas las filas de la consulta con los filtros aplicados.
            </DialogDescription>
          </DialogHeader>
          {file && <Preview file={file} />}
          <Button className="sm:self-end" onClick={download}>
            <Download />
            Descargar PDF
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

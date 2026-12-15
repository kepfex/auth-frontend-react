import { PdfButton } from "./PdfButton";
import { useState } from "react";
import { FileSpreadsheet, LoaderCircle } from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { Button } from "@/components/ui/button";
import {
  excelParams,
  canExport,
  excelPermissions,
  type ExcelParams,
  type ExcelReport,
} from "./excel";
function ExcelButton({
  report,
  params,
}: {
  report: ExcelReport;
  params: ExcelParams;
}) {
  const { can } = useAccess();
  const [busy, setBusy] = useState(false);
  if (!canExport(report, can)) return null;
  async function download() {
    setBusy(true);
    try {
      const response = await apiClient.get<Blob>(
        "/attendance-reports/" + report + "/excel",
        {
          params: excelParams(params),
          responseType: "blob",
          timeout: 120000,
          headers: {
            Accept:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json",
          },
        },
      );
      if ((await response.data.slice(0, 2).text()) !== "PK")
        throw new Error("Formato no válido");
      const url = URL.createObjectURL(response.data);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "asistencia-" +
        excelPermissions[report] +
        "-" +
        new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") +
        ".xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      const code = isAxiosError(e) ? e.response?.status : undefined;
      toast.error(
        code === 403
          ? "No tienes permiso para exportar este reporte con el alcance seleccionado."
          : code === 404 || code === 422
            ? "Actualiza el reporte y revisa los filtros antes de exportar."
            : "No se pudo descargar el Excel. Vuelve a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      type="button"
      variant="outline"
      className="text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950"
      disabled={busy}
      aria-busy={busy}
      onClick={download}
      title="Descargar todas las filas de la consulta en Excel"
    >
      {busy ? <LoaderCircle className="animate-spin" /> : <FileSpreadsheet />}
      {busy ? "Generando…" : "Exportar Excel"}
    </Button>
  );
}
export function ExportButtons(props: {
  report: ExcelReport;
  params: ExcelParams;
}) {
  return (
    <>
      <ExcelButton {...props} />
      <PdfButton key={JSON.stringify(excelParams(props.params))} {...props} />
    </>
  );
}

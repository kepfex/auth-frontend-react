export const excelPermissions = {
  daily: "diario",
  monthly: "mensual",
  individual: "individual",
  incidents: "incidencias",
  justifications: "justificaciones",
  statistics: "estadisticas",
  risk: "riesgo",
} as const;
export type ExcelReport = keyof typeof excelPermissions;
export type ExcelParams = Record<string, string | number | undefined>;
export function canExport(
  report: ExcelReport,
  can: (name: string) => boolean,
  format: "excel" | "pdf" = "excel",
) {
  return [
    "reportes.ver",
    "reportes." + excelPermissions[report],
    "reportes.exportar_" + format,
  ].every((p) => can(p));
}
export function excelParams(params: ExcelParams) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([key, value]) =>
        !["page", "per_page"].includes(key) &&
        value !== undefined &&
        value !== "",
    ),
  );
}

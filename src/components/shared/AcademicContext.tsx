import { CalendarDays, GraduationCap } from "lucide-react";
import { useAppContextStore } from "@/store/app-context.store";

export function AcademicContext() {
  const year = useAppContextStore(s => s.academicYear);
  const level = useAppContextStore(s => s.educationalLevel);
  return (
    <div role="status" aria-label="Contexto académico" aria-atomic="true"
      className="flex w-fit max-w-full flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border bg-muted/40 px-3 py-2 text-sm print:hidden">
      <span className="inline-flex items-center gap-2">
        <CalendarDays aria-hidden className="size-4 text-amber-600 dark:text-amber-400" />
        <span className="text-muted-foreground">Año</span>
        <strong className="font-semibold tabular-nums">{year?.name ?? "Sin seleccionar"}</strong>
      </span>
      <span className="inline-flex items-center gap-2">
        <GraduationCap aria-hidden className="size-4 text-indigo-600 dark:text-indigo-400" />
        <span className="text-muted-foreground">Nivel</span>
        <strong className="font-semibold">{level?.name ?? "Sin seleccionar"}</strong>
      </span>
    </div>
  );
}

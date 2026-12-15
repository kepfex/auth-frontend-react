import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { states } from "./model";
export const api = "/attendance-closures";
export const primary = "bg-indigo-600 hover:bg-indigo-700 text-white";
export const field =
  "h-10 rounded-lg border border-slate-300 bg-background px-3 text-sm min-w-0 max-w-full dark:border-slate-600 focus-visible:outline-indigo-500";
export const panel =
  "rounded-2xl border border-slate-200 bg-card shadow-sm dark:border-slate-700";
export const muted = "text-sm text-muted-foreground";
export function Status({ value }: { value: string }) {
  const colors: Record<string, string> = {
    completed: "bg-emerald-50 text-emerald-800",
    running: "bg-sky-50 text-sky-800",
    failed: "bg-rose-50 text-rose-800",
    completed_with_errors: "bg-amber-50 text-amber-800",
  };
  return (
    <span
      className={
        "inline-flex whitespace-nowrap items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full " +
        (colors[value] ?? "bg-muted")
      }
    >
      <span className="size-1.5 rounded-full bg-current" />
      {states[value] ?? value}
    </span>
  );
}
export function Pager({
  page,
  last,
  total,
  change,
}: {
  page: number;
  last: number;
  total: number;
  change: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>
        {total} {total === 1 ? "registro" : "registros"}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => change(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <span>
          {page} de {last}
        </span>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Página siguiente"
          disabled={page >= last}
          onClick={() => change(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
export function Retry({ retry }: { retry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-3 p-6 text-sm"
    >
      No se pudieron cargar los datos.
      <Button variant="outline" size="sm" onClick={retry}>
        Reintentar
      </Button>
    </div>
  );
}

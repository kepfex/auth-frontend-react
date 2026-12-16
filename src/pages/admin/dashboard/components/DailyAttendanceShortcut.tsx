import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import { Link } from "react-router-dom";

export function DailyAttendanceShortcut() {
  return (
    <Link
      to="/admin/reports/daily"
      className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <ClipboardCheck className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Asistencia diaria</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">Consultar y gestionar los registros de asistencia.</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

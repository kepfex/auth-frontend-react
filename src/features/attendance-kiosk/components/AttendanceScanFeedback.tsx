import { AlarmClock, BadgeCheck, Ban, CalendarOff, CircleCheck, CircleHelp, CircleX, Clock3,
  History, LoaderCircle, LogIn, LogOut, ScanLine, School, TimerReset, WifiOff } from "lucide-react";
import type { AttendanceScanResponse } from "../types/attendance-scan.types";
import { difference, kioskTime, scanKind, statusStyles } from "../lib/scan-feedback";
import { KioskPortrait } from "./KioskPortrait";

const icons = {
  accepted: CircleCheck, duplicate: History, invalid: ScanLine, inactive: Ban, window: AlarmClock,
  schedule: CalendarOff, enrollment: School, rejected: CircleX,
};
const statusIcons = { on_time: BadgeCheck, early: TimerReset, late: AlarmClock, unmatched: CircleHelp };

type Props = { result: AttendanceScanResponse | null; qr?: string; processing?: boolean; error?: string | null };

export function AttendanceScanFeedback({ result, processing, error, qr }: Props) {
  if (processing || error || !result) {
    const Icon = processing ? LoaderCircle : error ? WifiOff : ScanLine;
    return (
      <div role="status" className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-3xl border bg-card p-6 text-center lg:min-h-80">
        <Icon className={processing ? "size-14 animate-spin" : error ? "size-14 text-red-600" : "size-14 text-muted-foreground"} />
        <h2 className="text-2xl font-semibold">{processing ? "Verificando asistencia" : error ? "No se pudo verificar" : "Esperando código QR"}</h2>
        <p className="max-w-sm text-muted-foreground">{processing ? "Espera un momento…" : error || "Acerca tu credencial al lector o a la cámara."}</p>
      </div>
    );
  }

  const kind = scanKind(result);
  const accepted = kind === "accepted";
  const duplicate = kind === "duplicate";
  const mark = accepted ? result.attendance : null;
  const Icon = icons[kind];
  const Event = mark?.event_type === "exit" ? LogOut : LogIn;
  const Status = mark ? statusIcons[mark.status] ?? Clock3 : Clock3;
  const color = accepted ? "bg-emerald-800" : duplicate ? "bg-blue-800" : "bg-red-800";
  return (
    <article role="status" aria-atomic="true" className="overflow-hidden rounded-3xl bg-white text-slate-950 shadow-sm ring-1 ring-slate-200">
      <header className={"flex items-center gap-4 p-5 text-white sm:p-6 " + color}>
        <Icon aria-hidden className="size-12 shrink-0" />
        <div>
          <h2 className="text-balance text-xl font-bold leading-tight sm:text-2xl">
            {accepted ? result.message : duplicate ? "Marcación ya registrada" : kind === "invalid" ? "QR no válido" : "Marcación no registrada"}
          </h2>
          {!accepted && <p className="mt-1 text-sm font-medium">
            {duplicate ? "No se creó otro registro. Puedes retirar tu credencial." : result.message}
          </p>}
        </div>
      </header>
      <div className="space-y-5 p-5 sm:p-6">
        {result.student && (
          <div className="flex items-center gap-4">
            <KioskPortrait qr={accepted || duplicate ? qr : undefined} />
            <div className="min-w-0">
              <h3 className="break-words text-xl font-bold leading-tight sm:text-2xl">{result.student.display_name}</h3>
              {mark && <div className={"mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-bold " + statusStyles[mark.status]}>
                <Status className="size-5" />{mark.status_label}
              </div>}
            </div>
          </div>
        )}
        {mark ? (
          <div className="rounded-2xl bg-slate-50 p-4 tabular-nums ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-lg font-semibold"><Event />{mark.event_type_label}</span>
              <time dateTime={mark.recorded_at} className="text-3xl font-bold">{kioskTime(mark.recorded_at)}</time>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3">
              <div><dt className="text-sm text-slate-600">Hora esperada</dt><dd className="text-lg font-semibold">{mark.expected_time ?? "—"}</dd></div>
              <div><dt className="text-sm text-slate-600">Diferencia</dt><dd className="text-lg font-semibold">{difference(mark.difference_minutes)}</dd></div>
            </dl>
          </div>
        ) : (
          <p className="flex items-center gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
            <Clock3 className="size-4" />Hora de esta lectura
            <time className="ml-auto text-lg font-semibold tabular-nums text-slate-950">{kioskTime(result.scanned_at)}</time>
          </p>
        )}
      </div>
    </article>
  );
}

import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { panel } from "../closures/common";
import { formatDate } from "../closures/model";
import { labels } from "./daily";
import {
  day,
  symbol,
  totals,
  values,
  type Matrix,
  type Pupil,
  type Cell,
} from "./monthly";

const styles: Record<string, string> = {
  A: "bg-emerald-50 text-emerald-800",
  T: "bg-amber-100 text-amber-900",
  TJ: "bg-sky-100 text-sky-900",
  SA: "bg-orange-100 text-orange-900",
  F: "bg-rose-100 text-rose-800",
  FJ: "bg-blue-100 text-blue-800",
  P: "bg-yellow-100 text-yellow-900",
  PJ: "bg-cyan-100 text-cyan-900",
  NL: "bg-slate-100 text-slate-500",
  PE: "bg-indigo-50 text-indigo-700",
  NM: "bg-zinc-100 text-zinc-500",
  REV: "bg-purple-100 text-purple-800",
};
function token(cell: Cell) {
  const code = cell.code === "A" ? (cell.incidents[0] ?? "A") : cell.code;
  return (
    <span
      className={
        "inline-flex min-w-8 px-1.5 h-8 rounded-md justify-center items-center font-bold text-[11px] " +
        styles[code]
      }
    >
      {symbol(cell)}
    </span>
  );
}
const border = "border-b border-r border-slate-200 dark:border-slate-700 ";
const pinned =
  border +
  "sticky left-0 z-10 text-left bg-card px-3 w-40 min-w-40 @2xl:w-60 @2xl:min-w-60 ";
export function MonthlyGrid({
  matrix,
  open,
}: {
  matrix: Matrix;
  open: (p: Pupil, date: string) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  function move(dir: number) {
    const el = viewport.current;
    if (el)
      el.scrollBy({
        left: dir * Math.max(110, el.clientWidth - 250),
        behavior: "smooth",
      });
  }
  return (
    <div className={panel + " overflow-hidden"}>
      <div className="px-4 py-3 flex gap-2 flex-wrap items-center justify-between">
        <div>
          <h2 className="font-semibold">Registro del aula</h2>
          <p className="text-muted-foreground text-xs mt-1">
            Selecciona una celda para ver las marcaciones.
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Desplazar a la izquierda"
            onClick={() => move(-1)}
          >
            <ArrowLeft />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            aria-label="Desplazar a la derecha"
            onClick={() => move(1)}
          >
            <ArrowRight />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const el = viewport.current;
              if (el) el.scrollLeft = el.scrollWidth;
            }}
          >
            Ver totales
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (viewport.current) viewport.current.scrollLeft = 0;
            }}
          >
            Inicio
          </Button>
        </div>
      </div>
      <div
        tabIndex={0}
        ref={viewport}
        role="region"
        aria-label="Registro mensual desplazable"
        className="max-h-[65vh] overflow-auto border-y border-slate-200 dark:border-slate-700"
      >
        <table className="border-separate border-spacing-0 text-xs text-center tabular-nums w-full">
          <thead>
            <tr>
              <th scope="col" className={pinned + " top-0 z-30 h-14"}>
                Estudiante
              </th>
              {matrix.columns.map((c) => {
                const d = day(c.date);
                return (
                  <th
                    key={c.date}
                    scope="col"
                    title={c.holiday ?? formatDate(c.date)}
                    className={
                      border +
                      "sticky top-0 z-20 px-1 min-w-11 " +
                      (c.holiday
                        ? "bg-sky-100 text-sky-900"
                        : d.weekend
                          ? "bg-slate-200 text-slate-700"
                          : "bg-slate-50 dark:bg-slate-800")
                    }
                  >
                    <span className="block font-medium text-[11px]">
                      {d.weekday}
                    </span>
                    <span className="text-sm">
                      {d.number}
                      {c.holiday ? "*" : ""}
                    </span>
                  </th>
                );
              })}
              {totals.map((t) => (
                <th
                  key={t}
                  scope="col"
                  title={labels[t] ?? t}
                  className={
                    border +
                    "sticky top-0 z-20 bg-indigo-50 text-indigo-900 min-w-11 px-2"
                  }
                >
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.students.map((p, i) => (
              <tr key={p.enrollment_id} className="group hover:bg-muted/50">
                <th
                  scope="row"
                  className={pinned + " py-2 font-semibold break-words"}
                >
                  <span className="block">{p.name}</span>
                  <span className="text-muted-foreground font-normal text-[11px]">
                    {i + 1} · {p.student_code}
                  </span>
                </th>
                {matrix.columns.map((c) => {
                  const cell = p.cells[c.date];
                  const desc = cell
                    ? [cell.code, ...cell.incidents]
                        .map((k) => labels[k])
                        .join(", ")
                    : "Sin registro disponible";
                  return (
                    <td
                      key={c.date}
                      className={
                        border + "p-1 " + (c.non_working ? "bg-muted/30" : "")
                      }
                    >
                      {cell ? (
                        <button
                          className="rounded-md hover:ring-2 hover:ring-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-600"
                          title={desc}
                          aria-label={
                            p.name + " · " + formatDate(c.date) + " · " + desc
                          }
                          onClick={() => open(p, c.date)}
                        >
                          {token(cell)}
                        </button>
                      ) : (
                        <span title={desc}>—</span>
                      )}
                    </td>
                  );
                })}
                {values(p.metrics).map((v, j) => (
                  <td
                    className={
                      border +
                      "bg-indigo-500/5 font-semibold whitespace-nowrap px-2"
                    }
                    key={totals[j]}
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            {(["complete", "partial", "absent", "pending"] as const).map(
              (key, i) => (
                <tr key={key}>
                  <th scope="row" className={pinned + " py-2"}>
                    {["Presentes", "Parciales", "Ausentes", "Pendientes"][i]}
                  </th>
                  {matrix.columns.map((c) => (
                    <td
                      key={c.date}
                      className={border + "bg-muted/40 font-medium"}
                    >
                      {c.metrics[key]}
                    </td>
                  ))}
                  <td
                    className={border + "text-left px-3"}
                    colSpan={totals.length}
                  >
                    Total del mes · {matrix.metrics[key]}
                  </td>
                </tr>
              ),
            )}
            <tr className="font-semibold">
              <th scope="row" className={pinned + " py-2"}>
                Total del aula
              </th>
              <td
                colSpan={matrix.columns.length}
                className={border + " text-right px-3"}
              >
                Jornadas e incidencias del mes
              </td>
              {values(matrix.metrics).map((value, i) => (
                <td
                  key={totals[i]}
                  className={
                    border + " bg-indigo-500/10 whitespace-nowrap px-2"
                  }
                >
                  {value}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="space-y-3 p-4 text-xs">
        <div className="flex gap-x-4 gap-y-2 flex-wrap">
          {Object.entries(labels).map(([code, label]) => (
            <span key={code} className="flex gap-1.5 items-center">
              {token({ code, incidents: [] })}
              {label}
            </span>
          ))}
        </div>
        <p className="text-muted-foreground">
          A incluye jornadas completas con incidencias. T, TJ y SA cuentan
          marcas. El signo + reúne incidencias o estados del mismo día. El guion
          indica que no hay datos disponibles.
        </p>
        {matrix.columns
          .filter((c) => c.holiday)
          .map((c) => (
            <p key={c.date}>
              * {formatDate(c.date)} · {c.holiday}
            </p>
          ))}
      </div>
    </div>
  );
}

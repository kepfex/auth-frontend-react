import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { markingWindow, nextPair, type Events } from "../utils/schedule-editor";

const inputs = [
  ["expected_time", "Hora esperada", 0],
  ["tolerance_minutes", "Tolerancia (min)", 180],
  ["window_before_minutes", "Ventana antes (min)", 360],
  ["window_after_minutes", "Ventana después (min)", 360],
] as const;

type Props = {
  events: Events;
  onChange?: (events: Events) => void;
  error?: (index: number, key: typeof inputs[number][0]) => string | undefined;
};

export function AttendanceBlocks({ events, onChange, error }: Props) {
  const next = nextPair(events);
  return (
    <div className="@container space-y-3">
      {Array.from({ length: Math.ceil(events.length / 2) }, (_, block) => {
        const start = block * 2;
        const pair = events.slice(start, start + 2);
        return (
          <section key={block} className="overflow-hidden rounded-xl border">
            <div className="flex flex-wrap items-center gap-3 bg-muted/40 px-4 py-2">
              <h4 className="font-medium">Bloque {block + 1}</h4>
              <span className="text-xs tabular-nums text-muted-foreground">{pair.map(e => e.expected_time).join(" – ")}</span>
              {onChange && events.length > 2 && (
                <Button type="button" className="ml-auto" size="sm" variant="ghost"
                  aria-label={"Quitar bloque " + (block + 1)}
                  onClick={() => onChange(events.filter((_, i) => i < start || i > start + 1))}>
                  <Trash2 /> Quitar
                </Button>
              )}
            </div>
            {pair.map((event, offset) => {
              const index = start + offset;
              const entry = event.event_type === "entry";
              const windowLabel = markingWindow(event);
              return (
                <div key={index} className="grid min-w-0 grid-cols-1 items-start gap-x-3 gap-y-2 border-t p-3 @xs:grid-cols-2 @[800px]:grid-cols-[6rem_1.1fr_1fr_1fr_1fr]">
                  <div className={"col-span-full flex items-center gap-2 font-medium @[800px]:col-span-1 @[800px]:pt-8 " +
                    (entry ? "text-emerald-700 dark:text-emerald-400" : "text-blue-700 dark:text-blue-400")}>
                    <ArrowRight className={entry ? "size-4" : "size-4 rotate-180"} />{entry ? "Entrada" : "Salida"}
                  </div>
                  {inputs.map(([key, label, limit]) => {
                    const message = error?.(index, key);
                    const value = event[key];
                    return (
                      <label key={key} className="grid min-w-0 gap-1.5 text-xs font-medium">
                        {label}
                        <Input className="min-w-0 tabular-nums" readOnly={!onChange}
                          type={limit ? "number" : "time"} min={limit ? 0 : undefined} max={limit || undefined}
                          value={Number.isNaN(value) ? "" : value} aria-invalid={!!message}
                          onChange={e => {
                            const changed = limit ? e.currentTarget.valueAsNumber : e.currentTarget.value;
                            onChange?.(events.map((row, i) => i === index ? { ...row, [key]: changed } : row));
                          }} />
                        {message && <span role="alert" className="text-destructive">{limit ? "Indica de 0 a " + limit + " minutos enteros." : message}</span>}
                      </label>
                    );
                  })}
                  {windowLabel && <p className="col-span-full text-xs text-muted-foreground @[800px]:col-start-2">Marcación de {windowLabel}</p>}
                </div>
              );
            })}
          </section>
        );
      })}
      {onChange && (next ?
        <Button variant="outline" type="button" onClick={() => onChange([...events, ...next])}><Plus />Agregar bloque</Button>
        : <p className="text-sm text-muted-foreground">Revisa la última salida antes de añadir otro bloque.</p>)}
    </div>
  );
}

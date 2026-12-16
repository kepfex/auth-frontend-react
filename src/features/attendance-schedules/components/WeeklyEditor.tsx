import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { AttendanceScheduleFormValues } from "../schemas/attendance-schedule.schema";
import { copyDays } from "../utils/schedule-editor";
import { AttendanceBlocks } from "./AttendanceBlocks";

type Props = {
  form: UseFormReturn<AttendanceScheduleFormValues>;
  labels: string[];
  index: number;
  select: (index: number) => void;
};

export function WeeklyEditor({ form, labels, index, select }: Props) {
  const [targets, setTargets] = useState<number[] | null>(null);
  const days = useWatch({ control: form.control, name: "days" });
  const current = days[index];
  const errors = form.formState.errors.days;
  const eventsError = errors?.[index]?.events;
  const options = { shouldDirty: true, shouldValidate: true };
  const name = labels[index];

  function applyCopy() {
    if (!targets?.length) return;
    form.setValue("days", copyDays(days, index, targets), options);
    setTargets(null);
    toast.info("Copia aplicada. Guarda el horario para confirmar los cambios.");
  }

  return (
    <section className="space-y-4 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Programación semanal</h3>
        <span className="text-xs text-muted-foreground">Días activos: {days.filter(day => day.enabled).length} de 7</span>
      </div>
      <div role="group" aria-label="Día de la semana" className="grid grid-cols-7 gap-1 @lg:gap-2">
        {days.map((day, i) => (
          <button type="button" key={day.day_of_week} aria-pressed={index === i}
            aria-label={labels[i] + (day.enabled ? ", con asistencia" : ", sin asistencia") + (errors?.[i] ? ", revisar" : "")}
            className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg border py-2 text-xs font-medium aria-pressed:border-amber-500 aria-pressed:bg-amber-100 aria-pressed:text-amber-950 @2xl:flex-row"
            onClick={() => select(i)}>
            <span className={"size-1.5 rounded-full " + (day.enabled ? "bg-emerald-600" : "bg-slate-300")} />
            <span className="@3xl:hidden">{labels[i].slice(0, 3)}</span>
            <span className="hidden @3xl:inline">{labels[i]}</span>
            {errors?.[i] && <span className="text-destructive">!</span>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-medium">
          <Switch checked={current.enabled} onCheckedChange={enabled => {
            setTargets(null);
            form.setValue(`days.${index}.enabled`, enabled, options);
          }} />
          {name} · {current.enabled ? "Con asistencia" : "Sin asistencia"}
        </label>
        {current.enabled && <Button type="button" size="sm" variant="outline" aria-expanded={!!targets}
          onClick={() => setTargets(targets ? null : [])}><Copy />Copiar a otros días</Button>}
      </div>
      {targets && current.enabled && (
        <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
          <p className="text-sm">Se activará la asistencia y se reemplazarán los bloques de los días elegidos con los de {name.toLowerCase()}.</p>
          <div className="flex flex-wrap items-center gap-3">
            {labels.map((label, i) => i !== index && (
              <label key={i} className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={targets.includes(i)}
                  onChange={e => setTargets(e.target.checked ? [...targets, i] : targets.filter(t => t !== i))} />
                {label}
              </label>
            ))}
          </div>
          <Button type="button" size="sm" disabled={!targets.length} onClick={applyCopy}>Aplicar copia ({targets.length})</Button>
        </div>
      )}
      {current.enabled && <AttendanceBlocks events={current.events}
        error={(i, key) => eventsError?.[i]?.[key]?.message}
        onChange={events => form.setValue(`days.${index}.events`, events, options)} />}
      {(errors?.message || eventsError?.message) && (
        <p role="alert" className="text-sm text-destructive">{errors?.message || eventsError?.message}</p>
      )}
    </section>
  );
}

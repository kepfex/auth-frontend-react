import { useId, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gradeOptions, type RoomOption } from "./grade-options";

type Props = {
  rooms: readonly RoomOption[];
  value: number | null;
  onChange: (id: number | null, pending?: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
  filter?: boolean;
};

export function GradeSectionPicker({ rooms, value, onChange, disabled, invalid, filter }: Props) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const { groups, gradeByRoom } = useMemo(() => gradeOptions(rooms), [rooms]);
  const grade = value ? gradeByRoom.get(String(value)) ?? "" : groups.has(draft) ? draft : "";
  const items = groups.get(grade)?.items ?? [];
  return (
    <div className="@container/picker min-w-0"><div className="grid gap-3 @min-[22rem]/picker:grid-cols-2">
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={id}>Grado{!filter && " *"}</Label>
        <Select value={grade || (filter ? "all" : "")} disabled={disabled || !groups.size}
          onValueChange={(next) => {
            if (next === grade) return;
            setDraft(next === "all" ? "" : next);
            if (filter) onChange(null, next !== "all");
            else if (value) onChange(null);
          }}>
          <SelectTrigger id={id} className="w-full" aria-invalid={invalid && !grade}>
            <SelectValue placeholder="Elegir grado" />
          </SelectTrigger>
          <SelectContent>
            {filter && <SelectItem value="all">Todos los grados</SelectItem>}
            {Array.from(groups, ([key, group]) => (
              <SelectItem key={key} value={key}>{group.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid min-w-0 gap-2">
        <Label htmlFor={id + "-section"}>Sección{!filter && " *"}</Label>
        <Select value={grade && value ? String(value) : ""} disabled={disabled || !items.length}
          onValueChange={(next) => onChange(Number(next))}>
          <SelectTrigger id={id + "-section"} className="w-full" aria-invalid={invalid && !!grade}>
            <SelectValue placeholder={grade ? "Elegir sección" : "Primero elige grado"} />
          </SelectTrigger>
          <SelectContent>
            {items.map(item => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      </div>
    </div>
  );
}

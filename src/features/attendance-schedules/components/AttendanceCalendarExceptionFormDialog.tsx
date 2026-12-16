import type { AcademicYear } from "@/features/academic-years/types/academic-year.types";
import type { EducationalLevel } from "@/features/academic-structure/types/academic-structure.types";
import { AttendanceEditorDialog } from "./AttendanceEditorDialog";
import { AttendanceBlocks } from "./AttendanceBlocks";
import { newPair } from "../utils/schedule-editor";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarOff, Clock3 } from "lucide-react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useClassrooms } from "@/features/classrooms/hooks/useClassrooms";
import { useAppContextStore } from "@/store/app-context.store";
import { getApiErrorMessage } from "@/utils/api-error";
import { toast } from "sonner";
import {
  useCreateAttendanceCalendarException,
  useCreateScheduleOverrideException,
  useUpdateAttendanceCalendarException,
} from "../hooks/useAttendanceCalendarExceptions";

import type {
  AttendanceCalendarException,
  CreateAttendanceCalendarExceptionRequest,
  CreateScheduleOverrideExceptionRequest,
  UpdateAttendanceCalendarExceptionRequest,
} from "../types/attendance-schedule.types";
import {
  attendanceCalendarExceptionFormSchema,
  type AttendanceCalendarExceptionFormValues,
} from "../types/attendance-calendar-exception.schema";

const buildDefaultValues = (
  exception: AttendanceCalendarException | null,

  academicYear: {
    name: string;
    start_date: string;
  },
): AttendanceCalendarExceptionFormValues => {
  if (exception) {
    return {
      type: exception.type,

      scope: exception.scope,

      grade_section_id: exception.grade_section_id,

      date: exception.date,

      name: exception.name,

      reason: exception.reason,

      is_active: exception.is_active,

      schedule_name: exception.override_schedule?.name ?? "",

      events:
        exception.override_schedule?.events
          ?.slice().sort((a, b) => a.sequence - b.sequence)
          .map((event) => ({
            event_type: event.event_type,

            expected_time: event.expected_time,

            tolerance_minutes: event.tolerance_minutes,

            window_before_minutes: event.window_before_minutes,

            window_after_minutes: event.window_after_minutes,
          })) ?? [],
    };
  }

  return {
    type: "non_working",

    scope: "level",

    grade_section_id: null,

    date: academicYear.start_date,

    name: "",

    reason: null,

    is_active: true,

    schedule_name: `Horario excepcional ${academicYear.name}`,

    events: newPair("08:00", "13:00"),
  };
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exception: AttendanceCalendarException | null;
};

export function AttendanceCalendarExceptionFormDialog({ open, onOpenChange, exception }: Props) {
  const academicYear = useAppContextStore(s => s.academicYear);
  const educationalLevel = useAppContextStore(s => s.educationalLevel);
  if (!open || !academicYear || !educationalLevel) return null;
  return (
    <FormContent key={[academicYear.id, educationalLevel.id, exception?.id ?? "new"].join("-")}
      academicYear={academicYear} educationalLevel={educationalLevel}
      exception={exception} onClose={() => onOpenChange(false)} />
  );
}

function FormContent({ academicYear, educationalLevel, exception, onClose }: {
  academicYear: AcademicYear;
  educationalLevel: EducationalLevel;
  exception: AttendanceCalendarException | null;
  onClose: () => void;
}) {

  const { data: classrooms = [] } = useClassrooms();
  const form = useForm<AttendanceCalendarExceptionFormValues>({
    defaultValues: buildDefaultValues(exception, academicYear),
    resolver: (values, context, options) => {
      // En edición solo se envían nombre, motivo y estado. Los bloques son de consulta.
      const fields = exception || values.type === "non_working"
        ? { ...values, type: "non_working" as const, events: [], schedule_name: "" }
        : values;
      return zodResolver(attendanceCalendarExceptionFormSchema)(fields, context, options);
    },
  });
  const active = useWatch({ control: form.control, name: "is_active" });
  const events = useWatch({ control: form.control, name: "events" });
  const type = useWatch({
    control: form.control,

    name: "type",
  });

  const scope = useWatch({
    control: form.control,

    name: "scope",
  });
  const createException = useCreateAttendanceCalendarException();

  const createOverride = useCreateScheduleOverrideException();

  const updateException = useUpdateAttendanceCalendarException(
    exception?.id ?? 0,
  );

  const classroomOptions = classrooms.filter(
    (classroom) =>
      classroom.is_active &&
      classroom.grade.educational_level_id === educationalLevel.id,
  );

  const isPending =
    createException.isPending ||
    createOverride.isPending ||
    updateException.isPending;

  const handleTypeChange = (value: "non_working" | "schedule_override") => {
    form.setValue("type", value, {
      shouldDirty: true,

      shouldValidate: true,
    });

    /*
     * Override institucional no forma
     * parte del dominio actual.
     */
    if (
      value === "schedule_override" &&
      form.getValues("scope") === "institution"
    ) {
      form.setValue("scope", "level", {
        shouldDirty: true,
      });
    }
  };

  const handleScopeChange = (value: "institution" | "level" | "classroom") => {
    form.setValue("scope", value, {
      shouldDirty: true,

      shouldValidate: true,
    });

    if (value !== "classroom") {
      form.setValue("grade_section_id", null, {
        shouldValidate: true,
      });
    }
  };
  const onSubmit = async (values: AttendanceCalendarExceptionFormValues) => {
    try {
      /*
        |--------------------------------------------------------------------------
        | Edición
        |--------------------------------------------------------------------------
        |
        | Backend permite editar solamente:
        |
        | name
        | reason
        | is_active
        |
        */

      if (exception) {
        const payload: UpdateAttendanceCalendarExceptionRequest = {};

        if (values.name !== exception.name) {
          payload.name = values.name;
        }

        if (values.reason !== exception.reason) {
          payload.reason = values.reason;
        }

        if (values.is_active !== exception.is_active) {
          payload.is_active = values.is_active;
        }

        if (Object.keys(payload).length === 0) {
          toast.info("No hay cambios por guardar");

          return;
        }

        await updateException.mutateAsync(payload);

        toast.success("Excepción actualizada correctamente");

        onClose();

        return;
      }

      /*
        |--------------------------------------------------------------------------
        | Día no lectivo
        |--------------------------------------------------------------------------
        */

      if (values.type === "non_working") {
        const payload: CreateAttendanceCalendarExceptionRequest = {
          academic_year_id: academicYear.id,

          educational_level_id:
            values.scope === "institution" ? null : educationalLevel.id,

          grade_section_id:
            values.scope === "classroom" ? values.grade_section_id : null,

          attendance_schedule_id: null,

          date: values.date,

          type: "non_working",

          name: values.name,

          reason: values.reason,

          is_active: values.is_active,
        };

        await createException.mutateAsync(payload);

        toast.success("Día no lectivo registrado correctamente");

        onClose();

        return;
      }

      /*
        |--------------------------------------------------------------------------
        | Horario excepcional
        |--------------------------------------------------------------------------
        */

      const payload: CreateScheduleOverrideExceptionRequest = {
        academic_year_id: academicYear.id,

        educational_level_id: educationalLevel.id,

        grade_section_id:
          values.scope === "classroom" ? values.grade_section_id : null,

        date: values.date,

        name: values.name,

        reason: values.reason,

        is_active: values.is_active,

        schedule: {
          name: values.schedule_name,

          events: values.events,
        },
      };

      await createOverride.mutateAsync(payload);

      toast.success("Horario excepcional creado correctamente");

      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "No se pudo guardar la excepción"));
    }
  };

  const override = type === "schedule_override";
  return (
    <AttendanceEditorDialog title={exception ? "Editar excepción" : "Nueva excepción"}
      description={academicYear.name + " · " + educationalLevel.name + " · Gestiona días no lectivos y horarios excepcionales."}
      compact={!override} action={exception ? "Guardar cambios" : "Crear excepción"}
      dirty={form.formState.isDirty} busy={isPending || form.formState.isSubmitting}
      activeLabel="Excepción activa" active={active}
      onActive={value => form.setValue("is_active", value, { shouldDirty: true })}
      onClose={onClose} onSubmit={form.handleSubmit(onSubmit, () => {
        toast.error("Revisa los campos marcados antes de guardar.");
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="dialog"] input[aria-invalid="true"]')?.focus());
      })}>
      <div className="space-y-2">
        <h3 className="font-medium">Tipo de excepción</h3>
        <div className="grid grid-cols-1 gap-2 @md:grid-cols-2" role="group" aria-label="Tipo de excepción">
          {(["non_working", "schedule_override"] as const).map(value => (
            <button type="button" key={value} aria-pressed={value === type} disabled={!!exception}
              className="flex items-center justify-center gap-2 rounded-lg border px-2 py-3 font-medium aria-pressed:border-amber-500 aria-pressed:bg-amber-100 aria-pressed:text-amber-950 disabled:cursor-default"
              onClick={() => handleTypeChange(value)}>
              {value === "non_working" ? <><CalendarOff className="size-4" />Día no lectivo</> :
                <><Clock3 className="size-4" />Horario excepcional</>}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{override
          ? "El horario excepcional reemplaza el horario regular solamente en la fecha indicada."
          : "Un día no lectivo impide generar marcaciones en la fecha indicada."}</p>
        {exception && <p className="text-sm text-muted-foreground">Solo se pueden modificar el nombre, el motivo y el estado de la excepción.</p>}
      </div>
      <div className="grid items-start gap-4 @xl:grid-cols-2">
          {/* Fecha */}

          <Controller
            control={form.control}
            name="date"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Fecha</FieldLabel>

                <Input
                  {...field}
                  type="date"
                  disabled={Boolean(exception)}
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* Scope */}

          <Field>
            <FieldLabel>Aplicar a</FieldLabel>

            <Select
              value={scope}
              disabled={Boolean(exception)}
              onValueChange={(value: "institution" | "level" | "classroom") =>
                handleScopeChange(value)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {type === "non_working" && (
                  <SelectItem value="institution">
                    Toda la institución
                  </SelectItem>
                )}

                <SelectItem value="level">{educationalLevel.name}</SelectItem>

                <SelectItem value="classroom">Un aula específica</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          {/* Aula */}

          {scope === "classroom" && (
            <Controller
              control={form.control}
              name="grade_section_id"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Aula</FieldLabel>

                  <Select
                    value={field.value ? String(field.value) : ""}
                    disabled={Boolean(exception)}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona un aula" />
                    </SelectTrigger>

                    <SelectContent>
                      {classroomOptions.map((classroom) => (
                        <SelectItem
                          key={classroom.id}
                          value={String(classroom.id)}
                        >
                          {classroom.grade.name} · {classroom.section.name} ·{" "}
                          {classroom.shift}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          )}

          {/* Nombre */}

          <Controller
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Nombre</FieldLabel>

                <Input
                  {...field}
                  placeholder={
                    type === "non_working"
                      ? "Ej. Feriado nacional"
                      : "Ej. Salida anticipada 5° A"
                  }
                  aria-invalid={fieldState.invalid}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
      </div>
          {/* Motivo */}

          <Controller
            control={form.control}
            name="reason"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Motivo</FieldLabel>

                <Textarea
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder="Descripción opcional"
                  rows={3}
                />

                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

      {override && (
        <section className="space-y-4 border-t pt-4">
          <h3 className="font-medium">Horario excepcional</h3>
          {exception ? (
            <>
              <p className="text-sm text-muted-foreground">{exception.override_schedule?.name || "Horario asociado"} · Solo lectura</p>
              {events.length > 0 && <AttendanceBlocks events={events} />}
            </>
          ) : (
            <>
              <Controller
                control={form.control}
                name="schedule_name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>Nombre del horario</FieldLabel>

                    <Input {...field} placeholder="Ej. Horario especial 5° A" />

                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />

              <AttendanceBlocks events={events}
                error={(i, key) => form.formState.errors.events?.[i]?.[key]?.message}
                onChange={next => form.setValue("events", next, { shouldDirty: true, shouldValidate: true })} />
            </>
          )}
        </section>
      )}
    </AttendanceEditorDialog>
  );
}

import type { AcademicYear } from "@/features/academic-years/types/academic-year.types";
import type { EducationalLevel } from "@/features/academic-structure/types/academic-structure.types";
import { AttendanceEditorDialog } from "./AttendanceEditorDialog";
import { useState } from "react";
import { newPair } from "../utils/schedule-editor";
import { WeeklyEditor } from "./WeeklyEditor";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useClassrooms,
} from "@/features/classrooms/hooks/useClassrooms";

import {
  useAppContextStore,
} from "@/store/app-context.store";

import {
  getApiErrorMessage,
} from "@/utils/api-error";

import {
  toast,
} from "sonner";

import {
  useCreateAttendanceSchedule,
  useUpdateAttendanceSchedule,
} from "../hooks/useAttendanceSchedules";

import {
  useWeekdays,
} from "../hooks/useAttendanceCatalogs";

import {
  attendanceScheduleFormSchema,
  type AttendanceScheduleFormValues,
} from "../schemas/attendance-schedule.schema";

import type {
  AttendanceSchedule,
  AttendanceScheduleEventRequest,
  CreateAttendanceScheduleRequest,
  UpdateAttendanceScheduleRequest,
} from "../types/attendance-schedule.types";

const DAY_NUMBERS = [1, 2, 3, 4, 5, 6, 7] as const;
const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const buildDefaultValues = (
  schedule:
    | AttendanceSchedule
    | null,

  academicYear: {
    name: string;
    start_date: string;
    end_date: string;
  },

  educationalLevel: {
    name: string;
  },
): AttendanceScheduleFormValues => {
  const groupedEvents =
    new Map<
      number,
      AttendanceSchedule["events"]
    >();

  if (schedule) {
    schedule.events.forEach(
      (event) => {
        const current =
          groupedEvents.get(
            event.day_of_week,
          ) ?? [];

        current.push(
          event,
        );

        groupedEvents.set(
          event.day_of_week,
          current,
        );
      },
    );
  }

  const days =
    DAY_NUMBERS.map(
      (
        day,
      ) => {
        const existing =
          groupedEvents
            .get(day)
            ?.sort(
              (
                a,
                b,
              ) =>
                a.sequence -
                b.sequence,
            );

        if (
          existing &&
          existing.length >
            0
        ) {
          return {
            day_of_week:
              day,

            enabled:
              true,

            events:
              existing.map(
                (
                  event,
                ) => ({
                  event_type:
                    event.event_type,

                  expected_time:
                    event.expected_time,

                  tolerance_minutes:
                    event.tolerance_minutes,

                  window_before_minutes:
                    event.window_before_minutes,

                  window_after_minutes:
                    event.window_after_minutes,
                }),
              ),
          };
        }

        /*
         * Para un nuevo horario dejamos
         * lunes-viernes activos por comodidad.
         *
         * Sábado y domingo quedan disponibles
         * pero desactivados.
         */
        return {
          day_of_week:
            day,

          enabled:
            schedule
              ? false
              : day <= 5,

          events:
            newPair(),
        };
      },
    );

  return {
    name:
      schedule?.name ??
      `Horario regular ${educationalLevel.name} ${academicYear.name}`,

    scope:
      schedule
        ?.grade_section_id
        ? "classroom"
        : "level",

    grade_section_id:
      schedule
        ?.grade_section_id ??
      null,

    valid_from:
      schedule
        ?.valid_from ??
      academicYear.start_date,

    valid_until:
      schedule
        ?.valid_until ??
      academicYear.end_date,

    is_active:
      schedule
        ?.is_active ??
      true,

    days,
  };
};

const flattenEvents = (
  values: AttendanceScheduleFormValues,
): AttendanceScheduleEventRequest[] => {
  return values.days
    .filter(
      (day) =>
        day.enabled,
    )
    .flatMap(
      (day) =>
        day.events.map(
          (
            event,
            index,
          ) => ({
            day_of_week:
              day.day_of_week,

            sequence:
              index + 1,

            event_type:
              event.event_type,

            expected_time:
              event.expected_time,

            tolerance_minutes:
              event.tolerance_minutes,

            window_before_minutes:
              event.window_before_minutes,

            window_after_minutes:
              event.window_after_minutes,
          }),
        ),
    );
};

const normalizeScheduleEvents = (
  schedule: AttendanceSchedule,
): AttendanceScheduleEventRequest[] => {
  return [
    ...schedule.events,
  ]
    .sort(
      (
        a,
        b,
      ) =>
        a.day_of_week -
          b.day_of_week ||
        a.sequence -
          b.sequence,
    )
    .map(
      (
        event,
      ) => ({
        day_of_week:
          event.day_of_week,

        sequence:
          event.sequence,

        event_type:
          event.event_type,

        expected_time:
          event.expected_time,

        tolerance_minutes:
          event.tolerance_minutes,

        window_before_minutes:
          event.window_before_minutes,

        window_after_minutes:
          event.window_after_minutes,
      }),
    );
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: AttendanceSchedule | null;
};

export function AttendanceScheduleFormDialog({ open, onOpenChange, schedule }: Props) {
  const academicYear = useAppContextStore(s => s.academicYear);
  const educationalLevel = useAppContextStore(s => s.educationalLevel);
  if (!open || !academicYear || !educationalLevel) return null;
  return (
    <FormContent key={[academicYear.id, educationalLevel.id, schedule?.id ?? "new"].join("-")}
      academicYear={academicYear} educationalLevel={educationalLevel}
      schedule={schedule} onClose={() => onOpenChange(false)} />
  );
}

function FormContent({ academicYear, educationalLevel, schedule, onClose }: {
  academicYear: AcademicYear;
  educationalLevel: EducationalLevel;
  schedule: AttendanceSchedule | null;
  onClose: () => void;
}) {
  const { data: classrooms = [] } = useClassrooms();
  const { data: weekdays = [] } = useWeekdays();
  const createSchedule = useCreateAttendanceSchedule();
  const updateSchedule = useUpdateAttendanceSchedule(schedule?.id ?? 0);
  const [initial] = useState(() => buildDefaultValues(schedule, academicYear, educationalLevel));
  const [index, select] = useState(() => Math.max(0, initial.days.findIndex(day => day.enabled)));
  const form = useForm<AttendanceScheduleFormValues>({
    defaultValues: initial,
    resolver: (values, context, options) => zodResolver(attendanceScheduleFormSchema)({
      ...values,
      days: values.days.map(day => day.enabled ? day : { ...day, events: [] }),
    }, context, options),
  });
  const active = useWatch({ control: form.control, name: "is_active" });
  const scope = useWatch({ control: form.control, name: "scope" });
  const labels = DAY_NUMBERS.map((day, i) => weekdays.find(w => w.value === day)?.label ?? DAY_NAMES[i]);
  const classroomOptions =
    classrooms.filter(
      (classroom) =>
        classroom.is_active &&
        classroom.grade
          .educational_level_id ===
          educationalLevel.id,
    );

  /*
   * Si estamos editando un horario de un aula
   * que posteriormente quedó inactiva,
   * mantenemos esa aula visible.
   */
  if (
    schedule?.grade_section &&
    !classroomOptions.some(
      (classroom) =>
        classroom.id ===
        schedule.grade_section
          ?.id,
    )
  ) {
    classroomOptions.unshift(
      schedule.grade_section,
    );
  }
  const onSubmit =
    async (
      values: AttendanceScheduleFormValues,
    ) => {
      const events =
        flattenEvents(
          values,
        );

      try {
        if (schedule) {
          const payload: UpdateAttendanceScheduleRequest =
            {};

          if (
            values.name !==
            schedule.name
          ) {
            payload.name =
              values.name;
          }

          if (
            values.valid_from !==
            schedule.valid_from
          ) {
            payload.valid_from =
              values.valid_from;
          }

          if (
            values.valid_until !==
            schedule.valid_until
          ) {
            payload.valid_until =
              values.valid_until;
          }

          if (
            values.is_active !==
            schedule.is_active
          ) {
            payload.is_active =
              values.is_active;
          }

          const currentEvents =
            normalizeScheduleEvents(
              schedule,
            );

          if (
            JSON.stringify(
              events,
            ) !==
            JSON.stringify(
              currentEvents,
            )
          ) {
            payload.events =
              events;
          }

          if (
            Object.keys(
              payload,
            ).length === 0
          ) {
            toast.info(
              "No hay cambios por guardar",
            );

            return;
          }

          await updateSchedule.mutateAsync(
            payload,
          );

          toast.success(
            "Horario actualizado correctamente",
          );
        } else {
          const payload: CreateAttendanceScheduleRequest =
            {
              academic_year_id:
                academicYear.id,

              educational_level_id:
                educationalLevel.id,

              grade_section_id:
                values.scope ===
                "classroom"
                  ? values.grade_section_id
                  : null,

              name:
                values.name,

              schedule_type:
                "regular",

              valid_from:
                values.valid_from,

              valid_until:
                values.valid_until,

              is_active:
                values.is_active,

              events,
            };

          await createSchedule.mutateAsync(
            payload,
          );

          toast.success(
            "Horario creado correctamente",
          );
        }

        onClose();
      } catch (error) {
        toast.error(
          getApiErrorMessage(
            error,
            schedule
              ? "No se pudo actualizar el horario"
              : "No se pudo crear el horario",
          ),
        );
      }
    };

  const isPending =
    createSchedule.isPending ||
    updateSchedule.isPending;

  return (
    <AttendanceEditorDialog title={schedule ? "Editar horario" : "Nuevo horario"}
      description={academicYear.name + " · " + educationalLevel.name + " · Configura las jornadas y ventanas de marcación del horario regular."}
      action={schedule ? "Guardar cambios" : "Crear horario"}
      dirty={form.formState.isDirty} busy={isPending || form.formState.isSubmitting}
      activeLabel="Horario activo" active={active}
      onActive={active => form.setValue("is_active", active, { shouldDirty: true })}
      onClose={onClose} onSubmit={form.handleSubmit(onSubmit, errors => {
        const first = DAY_NUMBERS.findIndex((_, i) => errors.days?.[i]);
        if (first !== -1) select(first);
        toast.error("Revisa los campos marcados antes de guardar.");
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="dialog"] input[aria-invalid="true"]')?.focus());
      })}>
      <div className="grid min-w-0 items-start gap-4 @xl:grid-cols-2">
          {/* Nombre */}

          <Controller
            control={
              form.control
            }
            name="name"
            render={({
              field,
              fieldState,
            }) => (
              <Field
                data-invalid={
                  fieldState.invalid
                }
              >
                <FieldLabel>
                  Nombre del horario
                </FieldLabel>

                <Input
                  {...field}
                  placeholder="Ej. Horario regular Secundaria 2026"
                  aria-invalid={
                    fieldState.invalid
                  }
                />

                {fieldState.invalid && (
                  <FieldError
                    errors={[
                      fieldState.error,
                    ]}
                  />
                )}
              </Field>
            )}
          />

          {/* Scope */}

          <Controller
            control={
              form.control
            }
            name="scope"
            render={({
              field,
              fieldState,
            }) => (
              <Field
                data-invalid={
                  fieldState.invalid
                }
              >
                <FieldLabel>
                  Aplicar horario a
                </FieldLabel>

                <Select
                  value={
                    field.value
                  }
                  disabled={
                    Boolean(
                      schedule,
                    )
                  }
                  onValueChange={(
                    value,
                  ) => {
                    field.onChange(
                      value,
                    );

                    if (
                      value ===
                      "level"
                    ) {
                      form.setValue(
                        "grade_section_id",
                        null,
                        {
                          shouldValidate:
                            true,
                        },
                      );
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="level">
                      Todo el nivel educativo
                    </SelectItem>

                    <SelectItem value="classroom">
                      Un aula específica
                    </SelectItem>
                  </SelectContent>
                </Select>

                <FieldDescription>
                  Un horario de aula tiene prioridad sobre
                  el horario general del nivel.
                </FieldDescription>

                {fieldState.invalid && (
                  <FieldError
                    errors={[
                      fieldState.error,
                    ]}
                  />
                )}
              </Field>
            )}
          />

      </div>
          {/* Aula */}

          {scope ===
            "classroom" && (
            <Controller
              control={
                form.control
              }
              name="grade_section_id"
              render={({
                field,
                fieldState,
              }) => (
                <Field
                  data-invalid={
                    fieldState.invalid
                  }
                >
                  <FieldLabel>
                    Aula
                  </FieldLabel>

                  <Select
                    value={
                      field.value
                        ? String(
                            field.value,
                          )
                        : ""
                    }
                    disabled={
                      Boolean(
                        schedule,
                      )
                    }
                    onValueChange={(
                      value,
                    ) =>
                      field.onChange(
                        Number(
                          value,
                        ),
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona un aula" />
                    </SelectTrigger>

                    <SelectContent>
                      {classroomOptions.map(
                        (
                          classroom,
                        ) => (
                          <SelectItem
                            key={
                              classroom.id
                            }
                            value={String(
                              classroom.id,
                            )}
                          >
                            {
                              classroom
                                .grade
                                .name
                            }{" "}
                            ·{" "}
                            {
                              classroom
                                .section
                                .name
                            }{" "}
                            ·{" "}
                            {
                              classroom.shift
                            }
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>

                  {classroomOptions.length ===
                    0 && (
                    <FieldDescription>
                      No hay aulas activas para este nivel
                      y año académico.
                    </FieldDescription>
                  )}

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error,
                      ]}
                    />
                  )}
                </Field>
              )}
            />
          )}

          {/* Vigencia */}

          <div className="grid gap-4 @xl:grid-cols-2">
            <Controller
              control={
                form.control
              }
              name="valid_from"
              render={({
                field,
                fieldState,
              }) => (
                <Field
                  data-invalid={
                    fieldState.invalid
                  }
                >
                  <FieldLabel>
                    Vigente desde
                  </FieldLabel>

                  <Input
                    {...field}
                    type="date"
                    aria-invalid={
                      fieldState.invalid
                    }
                  />

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error,
                      ]}
                    />
                  )}
                </Field>
              )}
            />

            <Controller
              control={
                form.control
              }
              name="valid_until"
              render={({
                field,
                fieldState,
              }) => (
                <Field
                  data-invalid={
                    fieldState.invalid
                  }
                >
                  <FieldLabel>
                    Vigente hasta
                  </FieldLabel>

                  <Input
                    {...field}
                    type="date"
                    aria-invalid={
                      fieldState.invalid
                    }
                  />

                  {fieldState.invalid && (
                    <FieldError
                      errors={[
                        fieldState.error,
                      ]}
                    />
                  )}
                </Field>
              )}
            />
          </div>

      <WeeklyEditor key={index} form={form} index={index} select={select} labels={labels} />
    </AttendanceEditorDialog>
  );
}

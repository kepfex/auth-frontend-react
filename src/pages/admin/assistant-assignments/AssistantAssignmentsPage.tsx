import { AcademicContext } from "@/components/shared/AcademicContext";
import { GradeSectionPicker } from "@/features/classrooms/components/GradeSectionPicker";
import { Allowed } from "@/router/guards/Allowed";
import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Plus, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppContextStore } from "@/store/app-context.store";
import { useClassrooms } from "@/features/classrooms/hooks/useClassrooms";
import { useAssistantAssignments } from "@/features/assistant-assignments/hooks/useAssistantAssignments";
import { AssistantAssignmentCreateDialog } from "@/features/assistant-assignments/components/AssistantAssignmentCreateDialog";
import { AssistantAssignmentFinishDialog } from "@/features/assistant-assignments/components/AssistantAssignmentFinishDialog";
import type { AssistantAssignment } from "@/features/assistant-assignments/types/assistant-assignment.types";

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

type AssignmentStatus = "Inactiva" | "Programada" | "Finalizada" | "Vigente";

function statusOf(item: AssistantAssignment, today: string): AssignmentStatus {
  if (!item.is_active) return "Inactiva";
  if (item.start_date > today) return "Programada";
  if (item.end_date !== null && item.end_date < today) return "Finalizada";
  return "Vigente";
}

function canFinish(item: AssistantAssignment, today: string): boolean {
  return (
    item.is_active &&
    item.start_date <= today &&
    (item.end_date === null || item.end_date >= today)
  );
}

function nameOf(item: AssistantAssignment): string {
  return (
    [
      item.employee?.person?.first_names,
      item.employee?.person?.paternal_surname,
      item.employee?.person?.maternal_surname,
    ]
      .filter(Boolean)
      .join(" ") || `Empleado #${item.employee_id}`
  );
}

export function AssistantAssignmentsPage() {
  const academicYear = useAppContextStore((s) => s.academicYear);
  const level = useAppContextStore((s) => s.educationalLevel);

  return (
    <AssistantAssignmentsContent
      key={`${academicYear?.id ?? "no-year"}-${level?.id ?? "no-level"}`}
    />
  );
}

function AssistantAssignmentsContent() {
  const academicYear = useAppContextStore((s) => s.academicYear);
  const level = useAppContextStore((s) => s.educationalLevel);
  const classrooms = useClassrooms();

  const [classroomFilter, setClassroomFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState<"all" | "effective">("all");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [finishing, setFinishing] = useState<AssistantAssignment | null>(null);
  const today = localDate();

  // El año y el nivel se filtran en Laravel ANTES de paginar (fase 7K-I1).
  const picking = classroomFilter === "pending";
  const filters = {
    academic_year_id: academicYear?.id,
    educational_level_id: level?.id,
    grade_section_id:
      picking || classroomFilter === "all"
        ? undefined
        : Number(classroomFilter),
    effective_on: periodFilter === "effective" ? today : undefined,
    page,
    per_page: 15,
  };

  const assignments = useAssistantAssignments(
    filters,
    Boolean(academicYear?.id) && !picking,
  );
  const classroomOptions = classrooms.data ?? [];
  const rows = assignments.data?.data ?? [];
  // keepPreviousData no debe mostrar registros de otro año/nivel durante la transición.
  const showLoading = assignments.isPending || assignments.isPlaceholderData;
  const pagination = assignments.data?.meta;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Asignaciones de auxiliares
          </h1>
          <p className="text-sm text-muted-foreground">
            Administra responsables por grado y sección y consulta su historial.
          </p>
        </div>
        <Allowed permission="asignaciones.gestionar personal.ver">
          <Button
            onClick={() => setCreateOpen(true)}
            disabled={
              !academicYear ||
              classrooms.isLoading ||
              classroomOptions.length === 0
            }
          >
            <Plus className="mr-2 size-4" />
            Nueva asignación
          </Button>
        </Allowed>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Asignaciones por aula</CardTitle>
          <AcademicContext />
        </CardHeader>
        <CardContent className="space-y-4">
          {!academicYear ? (
            <p className="rounded-md border p-6 text-sm text-muted-foreground">
              Selecciona un año académico en la barra superior.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[200px] flex-1">
                  <GradeSectionPicker
                    key={[academicYear?.id, level?.id].join("-")}
                    filter
                    rooms={classroomOptions}
                    value={
                      picking || classroomFilter === "all"
                        ? null
                        : Number(classroomFilter)
                    }
                    onChange={(id, pending) => {
                      setPage(1);
                      setClassroomFilter(
                        pending ? "pending" : id ? String(id) : "all",
                      );
                    }}
                    disabled={classrooms.isLoading || classrooms.isError}
                  />
                </div>
                <div className="min-w-[180px]">
                  <Select
                    value={periodFilter}
                    onValueChange={(value) => {
                      setPeriodFilter(value as "all" | "effective");
                      setPage(1);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Período" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo el historial</SelectItem>
                      <SelectItem value="effective">Vigentes hoy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Actualizar asignaciones"
                  onClick={() => assignments.refetch()}
                  disabled={picking || assignments.isFetching}
                >
                  <RefreshCcw
                    className={`size-4 ${assignments.isFetching ? "animate-spin" : ""}`}
                  />
                </Button>
              </div>

              {classrooms.isError && (
                <p className="text-xs text-muted-foreground">
                  No se pudieron cargar las aulas. Puedes seguir consultando el
                  listado.
                </p>
              )}
              {picking ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Elige una sección para consultar las asignaciones del aula.
                </p>
              ) : assignments.isError ? (
                <div className="space-y-2 rounded-md border p-5 text-sm text-destructive">
                  <p>No se pudieron cargar las asignaciones.</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => assignments.refetch()}
                  >
                    Reintentar
                  </Button>
                </div>
              ) : showLoading ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  Cargando asignaciones…
                </p>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Auxiliar</TableHead>
                        <TableHead>Aula</TableHead>
                        <TableHead>Inicio</TableHead>
                        <TableHead>Fin</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.length > 0 ? (
                        rows.map((item) => {
                          const status = statusOf(item, today);
                          return (
                            <TableRow key={item.id}>
                              <TableCell>
                                <Link
                                  to={`/admin/employees/${item.employee_id}`}
                                  className="font-medium text-primary hover:underline"
                                >
                                  {nameOf(item)}
                                </Link>
                                <p className="font-mono text-xs text-muted-foreground">
                                  {item.employee?.employee_code}
                                </p>
                              </TableCell>
                              <TableCell>
                                {item.grade_section?.grade?.name ?? "Grado"} ·{" "}
                                {item.grade_section?.section?.name ??
                                  item.grade_section_id}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                {item.start_date}
                              </TableCell>
                              <TableCell className="whitespace-nowrap">
                                {item.end_date ?? "Sin fecha"}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    status === "Vigente"
                                      ? "default"
                                      : "secondary"
                                  }
                                >
                                  {status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                {canFinish(item, today) && (
                                  <Allowed permission="asignaciones.gestionar">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => setFinishing(item)}
                                    >
                                      <CalendarClock className="mr-1 size-4" />
                                      Finalizar
                                    </Button>
                                  </Allowed>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="h-28 text-center text-muted-foreground"
                          >
                            {periodFilter === "effective"
                              ? "No hay asignaciones vigentes hoy en este contexto."
                              : "No se encontraron asignaciones en este contexto."}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  {pagination && pagination.total > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                      <span>
                        Página {pagination.current_page} de{" "}
                        {pagination.last_page} · {pagination.total} registros
                        encontrados
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={page <= 1 || assignments.isFetching}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Anterior
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            page >= pagination.last_page ||
                            assignments.isFetching
                          }
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Siguiente
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
      <Allowed permission="asignaciones.gestionar personal.ver">
        <AssistantAssignmentCreateDialog
          key={`${academicYear?.id ?? "no-year"}-${level?.id ?? "no-level"}-${createOpen}`}
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      </Allowed>
      <Allowed permission="asignaciones.gestionar">
        <AssistantAssignmentFinishDialog
          key={finishing?.id ?? "no-assignment"}
          assignment={finishing}
          onOpenChange={(open) => {
            if (!open) setFinishing(null);
          }}
        />
      </Allowed>
    </div>
  );
}

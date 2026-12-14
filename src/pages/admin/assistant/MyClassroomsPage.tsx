import { DailyPanel } from "./DailyPanel";
import { useEffect, useState } from "react";
import { useQuery, useIsFetching, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  RefreshCw,
  School,
  Search,
  UsersRound,
} from "lucide-react";
import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAccess } from "@/features/users/accounts";
import {
  schoolDate,
  todayEvents,
  roomName,
  filterRoster,
  surname,
  type Room,
  type Roster,
} from "@/features/assistant/roster";

const endpoint = "/assistant/classrooms";
const options = {
  gcTime: 0,
  retry: false,
  refetchInterval: 60000,
  refetchOnWindowFocus: "always",
} as const;
const panel =
  "rounded-2xl border border-slate-200 bg-card shadow-sm dark:border-slate-700";
const muted = "text-sm text-slate-500 dark:text-slate-400";
function level(room: Room) {
  return room.grade.educational_level?.name ?? "";
}
function description(room: Room) {
  return [level(room), room.academic_year.name, room.shift]
    .filter(Boolean)
    .join(" · ");
}
function Problem({ error }: { error: unknown }) {
  const status = isAxiosError(error) ? error.response?.status : 0;
  return (
    <div role="alert" className={panel + " space-y-2 p-6"}>
      <h2 className="font-semibold">
        {status === 403
          ? "Acceso de auxiliar no disponible"
          : status === 404
            ? "Aula no disponible"
            : "No se pudo completar la consulta"}
      </h2>
      <p className={muted}>
        {status === 403
          ? "Pide a administración que verifique tu cuenta, el empleado vinculado y el cargo activo de Auxiliar de Educación."
          : status === 404
            ? "Actualiza tus aulas para consultar las asignaciones vigentes."
            : "Verifica tu conexión y pulsa Actualizar."}
      </p>
    </div>
  );
}

export function MyClassroomsPage() {
  const { id } = useAccess();
  const cache = useQueryClient();
  const [day, setDay] = useState(() => schoolDate(new Date()));
  useEffect(() => {
    const refresh = () =>
      setDay((old) => {
        const next = schoolDate(new Date());
        return old.iso === next.iso ? old : next;
      });
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const [chosen, choose] = useState<number | null>(null);
  const key = ["assistant-rooms", id, day.iso];
  const pending = useIsFetching({ queryKey: key }) > 0;
  const rooms = useQuery({
    ...options,
    queryKey: key,
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get<{ data: Room[] }>(endpoint, {
        signal,
      });
      return data.data.sort(
        (a, b) =>
          level(a).localeCompare(level(b), "es") ||
          a.grade.order - b.grade.order ||
          a.section.name.localeCompare(b.section.name, "es", {
            numeric: true,
          }) ||
          a.shift.localeCompare(b.shift),
      );
    },
  });
  const list = rooms.data ?? [];
  const room = list.find((r) => r.id === chosen) ?? list[0];
  return (
    <section className="@container mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mis aulas</h1>
          <p className={"mt-1 flex items-center gap-2 " + muted}>
            <CalendarDays size={16} />
            {day.label}
          </p>
        </div>
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => cache.invalidateQueries({ queryKey: key })}
        >
          <RefreshCw className={pending ? "animate-spin" : ""} />
          Actualizar
        </Button>
      </header>
      {rooms.isError ? (
        <Problem error={rooms.error} />
      ) : rooms.isPending ? (
        <p role="status">Consultando asignaciones…</p>
      ) : !room ? (
        <div className={panel + " py-14 px-5 text-center"}>
          <School className="mx-auto mb-4 size-9 text-indigo-500" />
          <h2 className="mb-2 font-semibold">
            No tienes aulas asignadas para hoy
          </h2>
          <p className={muted}>
            Si esperabas ver un aula, consulta con administración las fechas de
            tu asignación.
          </p>
        </div>
      ) : (
        <div className="grid items-start gap-5 @3xl:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className={panel + " p-3"}>
            <h2 className="mb-2 flex items-center justify-between gap-2 px-2 pt-1 text-sm font-semibold">
              Aulas asignadas
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700">
                {list.length}
              </span>
            </h2>
            <select
              aria-label="Seleccionar aula"
              className="w-full rounded-lg border border-slate-200 bg-card p-2 text-sm @3xl:hidden"
              value={room.id}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {list.map((r) => (
                <option key={r.id} value={r.id}>
                  {roomName(r)} · {description(r)}
                </option>
              ))}
            </select>
            <div className="hidden space-y-1 @3xl:block">
              {list.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={r.id === room.id}
                  onClick={() => choose(r.id)}
                  className="flex w-full items-center justify-between gap-1 rounded-xl border border-transparent p-3 text-left hover:bg-slate-50 aria-pressed:border-indigo-200 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700 dark:hover:bg-slate-800 dark:aria-pressed:bg-indigo-950 dark:aria-pressed:text-indigo-200"
                >
                  <span>
                    <span className="block text-sm font-semibold">
                      {roomName(r)}
                    </span>
                    <span className="text-xs opacity-80">{description(r)}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0" />
                </button>
              ))}
            </div>
          </aside>
          <RoomDetail
            key={day.iso + "-" + room.id}
            room={room}
            weekday={day.weekday}
            queryKey={[...key, room.id]}
          />
        </div>
      )}
    </section>
  );
}
function RoomDetail({
  room,
  weekday,
  queryKey,
}: {
  room: Room;
  weekday: number;
  queryKey: readonly unknown[];
}) {
  const { can } = useAccess();
  const [term, setTerm] = useState("");
  const daily = can("asistencia.asignada") || can("asistencia.ver");
  const result = useQuery({
    ...options,
    queryKey: [...queryKey, daily],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<Roster>(endpoint + "/" + room.id + "/students", {
          signal,
        })
      ).data,
  });
  if (result.isError) return <Problem error={result.error} />;
  if (result.isPending) return <p role="status">Cargando {roomName(room)}…</p>;
  const { data, schedule } = result.data;
  const events = todayEvents(schedule, result.data.weekday ?? weekday);
  const { attendance, date, schedule_reason } = result.data;
  const visible = filterRoster(data, term);
  return (
    <div className="min-w-0 space-y-4">
      <div className={panel + " space-y-4 p-5"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">{roomName(room)}</h2>
            <p className={muted}>{description(room)}</p>
          </div>
          <span className="flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700">
            <UsersRound size={16} />
            {data.length} {data.length === 1 ? "estudiante" : "estudiantes"}
          </span>
        </div>
        {!!data.length && (
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-700">
            <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <Clock3 size={16} />
              Horario de hoy
              {schedule && (
                <span className={"font-normal " + muted}>{schedule.name}</span>
              )}
            </h3>
            {events.length ? (
              <div className="grid grid-cols-2 gap-2 @5xl:grid-cols-4">
                {events.map((e) => (
                  <div
                    key={e.id}
                    className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800"
                  >
                    <div
                      className={
                        "flex items-center gap-1 text-xs font-medium " +
                        (e.event_type === "entry"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-700 dark:text-amber-400")
                      }
                    >
                      {e.event_type === "entry" ? (
                        <ArrowDownLeft size={15} />
                      ) : (
                        <ArrowUpRight size={15} />
                      )}
                      {e.event_type_label}
                    </div>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {e.expected_time}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className={muted}>
                No hay marcaciones programadas disponibles para hoy.
              </p>
            )}
          </div>
        )}
      </div>
      {daily && date && attendance && data.length > 0 ? (
        <DailyPanel
          room={roomName(room)}
          key={date}
          date={date}
          pupils={data}
          days={attendance}
          events={events}
          reason={schedule_reason}
        />
      ) : (
        <section className={panel + " overflow-hidden"}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <h3 className="font-semibold">Estudiantes matriculados</h3>
            {!!data.length && (
              <div className="relative w-full @4xl:w-64">
                <Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
                <Input
                  type="search"
                  aria-label="Buscar estudiante"
                  placeholder="Nombre, apellido o código"
                  className="border-slate-200 pl-9 dark:border-slate-700"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
              </div>
            )}
          </div>
          {!visible.length ? (
            <p role="status" className={muted + " px-4 pb-6"}>
              {data.length
                ? "No hay coincidencias en esta aula."
                : "Esta aula aún no tiene matrículas vigentes."}
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="hidden w-12 py-3 pl-4 @xl:table-cell">N.º</th>
                  <th className="p-3">Apellidos y nombres</th>
                  <th className="p-3 text-right">Código</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p, i) => (
                  <tr
                    key={p.enrollment_id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    <td className="hidden pl-4 text-xs text-slate-500 @xl:table-cell">
                      {i + 1}
                    </td>
                    <td className="break-words p-3">
                      <span className="font-medium">{surname(p)}</span>,{" "}
                      {p.first_names}
                    </td>
                    <td className="p-3 text-right font-mono text-xs">
                      {p.student_code}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}

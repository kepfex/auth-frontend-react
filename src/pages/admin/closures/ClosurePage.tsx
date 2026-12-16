import { GradeSectionPicker } from "@/features/classrooms/components/GradeSectionPicker";
import { opts } from "./model";
import { useState } from "react";
import { useQuery, useQueryClient, useIsFetching } from "@tanstack/react-query";
import {
  CalendarCheck,
  CircleCheck,
  CircleDashed,
  CircleMinus,
  Clock3,
  RefreshCw,
  History,
  Eye,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/api/client";
import { useAccess } from "@/features/users/accounts";
import { schoolDate } from "@/features/assistant/roster";
import {
  type Overview,
  type Run,
  type Target,
  type Counts,
  targetFor,
  formatDate,
  origins,
  states,
  place,
  time,
} from "./model";
import {
  api,
  field,
  muted,
  panel,
  primary,
  Status,
  Pager,
  Retry,
} from "./common";
import { Simulation, Detail } from "./Dialogs";

type Modal = { id: number } | { target: Target; name: string };
const indicators = [
  [
    "present",
    "Presentes",
    CircleCheck,
    "bg-emerald-50 text-emerald-700",
    "bg-emerald-500",
  ],
  [
    "partial",
    "Parciales",
    CircleMinus,
    "bg-amber-50 text-amber-700",
    "bg-amber-400",
  ],
  [
    "absent",
    "Ausentes",
    CircleDashed,
    "bg-rose-50 text-rose-700",
    "bg-rose-500",
  ],
  [
    "pending",
    "Por cerrar",
    Clock3,
    "bg-indigo-50 text-indigo-700",
    "bg-indigo-400",
  ],
] as const;
function Indicators({ counts }: { counts: Counts }) {
  const closed = counts.present + counts.partial + counts.absent;
  const total = closed + counts.pending;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        {indicators.map(([key, label, Icon, style]) => (
          <div key={key} className={panel + " p-4"}>
            <div className="flex justify-between items-center gap-1">
              <span className="text-sm font-medium text-muted-foreground">
                {label}
              </span>
              <span className={"p-1.5 rounded-lg " + style}>
                <Icon size={17} />
              </span>
            </div>
            <div className="text-3xl font-bold tracking-tight tabular-nums">
              {counts[key]}
            </div>
          </div>
        ))}
      </div>
      <div className="px-1">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-medium">
            {closed} de {total} jornadas cerradas
          </span>
          <span>
            {total ? Math.round((100 * closed) / total) + "%" : "Sin jornadas"}
          </span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-muted">
          {total > 0 &&
            indicators.map(([key, , , , color]) => (
              <div
                key={key}
                className={color}
                style={{ width: (100 * counts[key]) / total + "%" }}
              />
            ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Por cerrar incluye matrículas con horario aún vigente o pendientes de
          revisión.
        </p>
      </div>
    </div>
  );
}
export function ClosurePage() {
  const { id, can } = useAccess();
  const client = useQueryClient();
  const today = schoolDate(new Date()).iso;
  const [date, setDate] = useState(today);
  const [room, setRoom] = useState("all");
  const [modal, open] = useState<Modal | null>(null);
  const valid = !!date && date <= today;
  const visible = can("cierres.ver");
  const rooms = can("aulas.ver");
  const query = useQuery({
    ...opts,
    queryKey: ["closures", id, "overview", date, rooms],
    enabled: visible && valid,
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{ data: Overview }>(api + "/summary", {
          params: { date },
          signal,
        })
      ).data.data,
  });
  const pending = useIsFetching({ queryKey: ["closures", id] }) > 0;
  const overview = query.data;
  const selected = overview?.rooms.find((r) => String(r.id) === room);
  const counts = room === "all" ? overview?.counts : selected?.counts;
  const target = targetFor(date, room, overview);
  const name =
    room === "all"
      ? "Toda la institución"
      : (selected?.name ?? "Aula no disponible");
  if (!visible) return null;
  return (
    <section className="@container mx-auto max-w-7xl min-w-0 space-y-5">
      <header className="flex flex-wrap items-center gap-4 justify-between">
        <div>
          <h1 className="font-bold text-2xl tracking-tight">Cierre diario</h1>
          <p className={muted + " mt-1"}>
            Supervisa la asistencia y consulta las ejecuciones del día.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              client.invalidateQueries({ queryKey: ["closures", id] })
            }
          >
            <RefreshCw className={pending ? "animate-spin" : ""} />
            Actualizar
          </Button>
          {can("cierres.simular") && (
            <Button
              className={primary}
              disabled={!target || query.isError || query.isFetching}
              onClick={() => target && open({ target, name })}
            >
              <Eye />
              Simular cierre
            </Button>
          )}
        </div>
      </header>
      <div
        className={
          panel +
          " grid gap-3 p-4 @xl:grid-cols-[12rem_minmax(0,1fr)_auto] items-end"
        }
      >
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Fecha escolar
          <input
            aria-label="Fecha escolar"
            type="date"
            max={today}
            className={field + " w-full"}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
            }}
          />
        </label>
        <div className="grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            Alcance
            <select className={field + " w-full"} disabled={!rooms || !overview}
              value={room === "all" ? "all" : "classroom"}
              onChange={(e) => setRoom(e.target.value)}>
              <option value="all">Toda la institución</option>
              <option value="classroom">Un aula específica</option>
            </select>
          </label>
          {room !== "all" && (
            <GradeSectionPicker key={date} rooms={overview?.rooms.filter(r => !!r.grade_id) ?? []}
              value={selected?.id ?? null} disabled={!rooms || !overview}
              onChange={(id) => setRoom(id ? String(id) : "classroom")} />
          )}
        </div>
        <Button
          variant="outline"
          className="h-10"
          disabled={date === today}
          onClick={() => {
            setDate(today);
          }}
        >
          <CalendarDays />
          Hoy
        </Button>
      </div>
      {!valid ? (
        <p role="alert">Selecciona hoy o una fecha anterior.</p>
      ) : query.isError ? (
        <Retry retry={() => query.refetch()} />
      ) : query.isPending ? (
        <p role="status">Consultando jornadas…</p>
      ) : counts ? (
        <Indicators counts={counts} />
      ) : (
        <p role="alert">Selecciona un aula disponible.</p>
      )}
      {valid && (room === "all" || selected) && (
        <HistoryList
          key={date + "-" + room}
          date={date}
          room={room}
          show={(id) => open({ id })}
        />
      )}
      {modal &&
        ("target" in modal ? (
          can("cierres.simular") && (
            <Simulation
              {...modal}
              close={() => open(null)}
              saved={(id) => open({ id })}
            />
          )
        ) : (
          <Detail id={modal.id} close={() => open(null)} />
        ))}
    </section>
  );
}
function HistoryList({
  date,
  room,
  show,
}: {
  date: string;
  room: string;
  show: (id: number) => void;
}) {
  const { id, can } = useAccess();
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [page, change] = useState(1);
  const params = {
    date,
    grade_section_id: room === "all" ? undefined : room,
    source: source || undefined,
    status: status || undefined,
    page,
    per_page: 8,
  };
  const query = useQuery({
    ...opts,
    queryKey: ["closures", id, "history", params, can("cierres.ver_errores")],
    queryFn: async ({ signal }) =>
      (
        await apiClient.get<{
          data: Run[];
          meta: { total: number; last_page: number };
        }>(api, { params, signal })
      ).data,
  });
  const rows = query.data?.data;
  return (
    <section className={panel + " overflow-hidden"}>
      <div className="flex flex-wrap gap-3 items-center justify-between p-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <History className="text-indigo-500" size={19} />
            Historial de ejecuciones
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDate(date)} ·{" "}
            {room === "all"
              ? "Todos los alcances"
              : "Solo cierres solicitados para esta aula"}
          </p>
        </div>
        <div className="flex gap-2 max-w-full flex-wrap">
          <select
            aria-label="Origen"
            className={field}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              change(1);
            }}
          >
            <option value="">Todo origen</option>
            {Object.entries(origins).map(([v, t]) => (
              <option value={v} key={v}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Estado"
            className={field}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              change(1);
            }}
          >
            <option value="">Todo estado</option>
            {Object.entries(states).map(([v, t]) => (
              <option value={v} key={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      {query.isError ? (
        <Retry retry={() => query.refetch()} />
      ) : !rows ? (
        <p role="status" className="p-5">
          Consultando historial…
        </p>
      ) : !rows.length ? (
        <div className="border-t py-10 text-center px-4">
          <CalendarCheck className="mx-auto text-indigo-500 mb-3" />
          <p className="font-medium">Sin ejecuciones para esta selección</p>
          <p className={muted}>Prueba otra fecha o cambia los filtros.</p>
          {(status || source) && (
            <Button
              variant="link"
              onClick={() => {
                setStatus("");
                setSource("");
                change(1);
              }}
            >
              Limpiar filtros
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="hidden @4xl:grid grid-cols-[1fr_2fr_1fr_1fr_1.4fr_2rem] gap-2 bg-muted/60 px-5 py-3 text-xs font-semibold text-muted-foreground">
            {["Inicio", "Alcance", "Origen", "Cerradas", "Estado"].map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          {rows.map((r) => (
            <button
              key={r.id}
              aria-label={"Ver ejecución " + r.id}
              onClick={() => show(r.id)}
              className="grid grid-cols-2 @4xl:grid-cols-[1fr_2fr_1fr_1fr_1.4fr_2rem] items-center gap-2 w-full border-t px-5 py-4 text-left text-sm hover:bg-muted/50 cursor-pointer"
            >
              <span className="font-medium">
                {time(r.started_at)}{" "}
                <span className="text-xs text-muted-foreground">#{r.id}</span>
              </span>
              <span className="font-medium @max-4xl:col-span-2">
                {place(r)}
              </span>
              <span>{origins[r.source] ?? r.source}</span>
              <span>
                {r.closed_count}{" "}
                <span className="text-muted-foreground">
                  / {r.total_enrollments}
                </span>
                <span className="@4xl:hidden"> cerradas</span>
              </span>
              <span className="@max-4xl:row-start-1 @max-4xl:col-start-2 @max-4xl:justify-self-end">
                <Status value={r.status} />
              </span>
              <ChevronRight
                size={17}
                className="text-muted-foreground hidden @4xl:block"
              />
            </button>
          ))}
          {query.data && (
            <div className="border-t px-4 py-3">
              <Pager
                page={page}
                last={query.data.meta.last_page}
                total={query.data.meta.total}
                change={change}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}

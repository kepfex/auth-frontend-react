import { ExportButtons } from "./ExportButtons";
import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  UserRoundMinus,
  ChevronRight,
} from "lucide-react";
import { panel, field, muted, Pager } from "../closures/common";
import { formatDate } from "../closures/model";
import { DayBadge, DayDetail } from "./DayDetail";
import { roomName, labels } from "./daily";
import { percent, symbol } from "./monthly";
import {
  calendar,
  initials,
  monthName,
  incident,
  names,
  type Profile,
  type Day,
} from "./individual";

const colors: Record<string, string> = {
  A: "bg-emerald-50 text-emerald-800",
  P: "bg-amber-50 text-amber-900",
  F: "bg-rose-50 text-rose-800",
  FJ: "bg-blue-50 text-blue-800",
  PJ: "bg-blue-50 text-blue-800",
  PE: "bg-indigo-50 text-indigo-700",
  REV: "bg-purple-50 text-purple-800",
  NL: "bg-muted text-muted-foreground",
  NM: "bg-muted text-muted-foreground",
};
function Month({
  month,
  days,
  open,
}: {
  month: string;
  days: Day[];
  open: (d: Day) => void;
}) {
  const { slots, offset } = calendar(month, days);
  return (
    <div className={panel + " p-3 @md:p-5"}>
      <h3 className="mb-4 font-semibold capitalize">{monthName(month)}</h3>
      <div className="grid grid-cols-7 gap-1 @md:gap-2 text-center text-xs">
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((k) => (
          <span className="text-muted-foreground py-1" key={k}>
            {k}
          </span>
        ))}
        {slots.map((d, i) => {
          const style = i === 0 ? { gridColumnStart: offset + 1 } : undefined;
          return d ? (
            <button
              key={i}
              style={style}
              aria-label={
                formatDate(d.date) +
                " · " +
                [d.code, ...d.incidents].map((c) => labels[c]).join(", ")
              }
              onClick={() => open(d)}
              className={
                "flex flex-col py-2 items-center justify-center rounded-lg gap-1 hover:ring-2 hover:ring-indigo-400 " +
                (d.incidents.length
                  ? "bg-orange-50 text-orange-900"
                  : colors[d.code])
              }
            >
              <span>{i + 1}</span>
              <strong className="text-[10px] @md:text-xs break-all">
                {symbol(d)}
              </strong>
            </button>
          ) : (
            <span key={i} style={style} className="py-3 opacity-40">
              {i + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}
const tabs = [
  "Calendario",
  "Marcaciones",
  "Incidencias",
  "Justificaciones",
  "Correcciones",
];
function RecordList({
  days,
  tab,
  open,
}: {
  days: Day[];
  tab: string;
  open: (d: Day) => void;
}) {
  const [page, change] = useState(1);
  const list = days
    .filter((d) =>
      tab === "Marcaciones"
        ? d.marks.length
        : tab === "Incidencias"
          ? incident(d)
          : tab === "Justificaciones"
            ? d.justifications?.length
            : d.changes?.length,
    )
    .reverse();
  return (
    <div className={panel + " divide-y divide-slate-200 dark:divide-slate-700"}>
      {!list.length ? (
        <p className="text-center text-sm p-8">
          Sin registros en este período.
        </p>
      ) : (
        list.slice((page - 1) * 10, page * 10).map((d) => (
          <button
            onClick={() => open(d)}
            key={d.date}
            className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/40 text-sm"
          >
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <strong>{formatDate(d.date)}</strong>
                <DayBadge code={d.code} />
                <span className={muted}>{roomName(d.room)}</span>
              </div>
              {tab === "Marcaciones" && (
                <div className="flex gap-x-4 gap-y-1 flex-wrap">
                  {d.marks.map((m, i) => (
                    <span key={i}>
                      {m.type === "entry" ? "Entrada" : "Salida"}{" "}
                      <b>{m.time.slice(0, 5)}</b> · {m.source}
                    </span>
                  ))}
                </div>
              )}
              {tab === "Incidencias" && d.incidents.length > 0 && (
                <p>{d.incidents.map((c) => labels[c]).join(" · ")}</p>
              )}
              {tab === "Justificaciones" &&
                d.justifications?.map((j, i) => (
                  <p key={i}>
                    {j.target} · {names[j.status]}
                  </p>
                ))}
              {tab === "Correcciones" &&
                d.changes?.map((c, i) => (
                  <div key={i}>
                    <p>
                      {c.event} · {c.old_time ?? "Sin marca"} → {c.new_time}
                    </p>
                    <p className={muted}>
                      {names[c.before]} → {names[c.after]} · {c.at}
                    </p>
                  </div>
                ))}
            </div>
            <ChevronRight className="shrink-0 size-4" />
          </button>
        ))
      )}
      {list.length > 10 && (
        <div className="p-4">
          <Pager
            page={page}
            last={Math.ceil(list.length / 10)}
            total={list.length}
            change={change}
          />
        </div>
      )}
    </div>
  );
}
export function StudentHistory({
  year,
  levelId,
  profile: p,
  assigned,
}: {
  year: number;
  levelId?: string;
  profile: Profile;
  assigned: boolean;
}) {
  const [period, setPeriod] = useState("");
  const [tab, choose] = useState("Calendario");
  const [selected, select] = useState("");
  const detail = p.days.find((d) => d.date === selected);
  const open = (day: Day | null) => select(day?.date ?? "");
  const months = [...new Set(p.days.map((d) => d.date.slice(0, 7)))].reverse();
  const days = p.days.filter((d) => d.date.startsWith(period));
  const latest = [...p.days].reverse().find((d) => d.marks.length);
  const room = p.days.at(-1)?.room;
  const m = p.metrics;
  const allowed = tabs.filter((t) =>
    t === "Justificaciones"
      ? p.days[0]?.justifications != null
      : t === "Correcciones"
        ? p.days[0]?.changes != null
        : true,
  );
  const active = allowed.includes(tab) ? tab : "Calendario";
  return (
    <>
      <div className={panel + " flex items-center flex-wrap gap-4 p-5"}>
        {p.photo ? (
          <img
            className="size-16 rounded-full object-cover"
            src={p.photo}
            alt={"Foto de " + p.name}
          />
        ) : (
          <span className="rounded-full size-16 grid place-items-center font-bold text-xl bg-indigo-100 text-indigo-700">
            {initials(p.name)}
          </span>
        )}
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="font-semibold text-lg">{p.name}</h2>
          <p className={muted}>
            {p.student_code} · Matrícula #{p.enrollment_id}{" "}
            {p.status && " · " + p.status}
          </p>
          {room && (
            <p className="text-sm">
              {room.level} · {roomName(room)} · {room.shift}
            </p>
          )}
        </div>
        <div className={muted}>
          {p.enrolled_on && <p>Matrícula del {formatDate(p.enrolled_on)}</p>}
          <p>
            Última marca ·{" "}
            {latest
              ? formatDate(latest.date) +
                " " +
                latest.marks.at(-1)?.time.slice(0, 5)
              : "Sin registro"}
          </p>
        </div>
      </div>
      <div>
        <h2 className="font-semibold mb-2">
          {assigned
            ? "Acumulado de fechas autorizadas"
            : "Acumulado del año académico"}
        </h2>
        <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
          {[
            {
              label: "Presencia",
              value: percent(m.percentages.presence),
              Icon: CheckCircle2,
              color: "text-emerald-600",
            },
            {
              label: "Jornadas cerradas",
              value: m.closed,
              Icon: CalendarDays,
              color: "text-indigo-600",
            },
            {
              label: "Ausencias",
              value: m.absent,
              Icon: UserRoundMinus,
              color: "text-rose-600",
            },
            {
              label: "Tardanzas",
              value: m.incidents.T + m.incidents.TJ,
              Icon: Clock3,
              color: "text-amber-600",
            },
          ].map(({ label, value, Icon, color }) => (
            <div className={panel + " p-4"} key={label}>
              <div className="flex justify-between gap-1 text-sm">
                {label}
                <Icon className={"size-5 shrink-0 " + color} />
              </div>
              <strong className="text-2xl">{value}</strong>
            </div>
          ))}
        </div>
        <p className={muted + " mt-3"}>
          Completas {m.complete} · Parciales {m.partial} · Faltas justificadas{" "}
          {m.days.FJ} · Pendientes {m.pending} · Por revisar {m.review_count}
        </p>
      </div>
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div
          className="flex gap-1 flex-wrap"
          role="group"
          aria-label="Secciones del historial"
        >
          {allowed.map((t) => (
            <button
              key={t}
              aria-pressed={t === active}
              onClick={() => choose(t)}
              className={
                "rounded-lg text-sm px-3 py-2 font-medium " +
                (t === active ? "bg-indigo-600 text-white" : "hover:bg-muted")
              }
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            aria-label="Período del historial"
            className={field}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="">Todo el año</option>
            {months.map((month) => (
              <option key={month} value={month}>
                {monthName(month)}
              </option>
            ))}
          </select>
          <ExportButtons
            report="individual"
            params={{ academic_year_id: year, educational_level_id: levelId, student_id: p.id, period }}
          />
        </div>
      </div>
      {active === "Calendario" ? (
        <>
          <p className={muted}>
            Selecciona un día para ver el detalle. Las fechas atenuadas no
            tienen datos disponibles.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {Object.entries(labels).map(([k, v]) => (
              <span key={k}>
                <b>{k}</b> {v}
              </span>
            ))}
          </div>
          <div className="grid @4xl:grid-cols-2 gap-4 items-start">
            {months
              .filter((k) => !period || k === period)
              .map((k) => (
                <Month key={k} month={k} days={days} open={open} />
              ))}
          </div>
        </>
      ) : (
        <RecordList
          key={period + active}
          tab={active}
          days={days}
          open={open}
        />
      )}
      {detail && (
        <DayDetail
          row={{
            ...detail,
            room_id: detail.room.id,
            name: p.name,
            student_code: p.student_code,
          }}
          room={detail.room}
          date={detail.date}
          close={() => open(null)}
        />
      )}
    </>
  );
}

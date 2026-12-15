import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  UserRoundSearch,
  ChartColumn,
  FileCheck2,
  ClockAlert,
  CalendarClock,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Contact,
  GraduationCap,
  School,
  IdCard,
  ScanQrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { useAccess } from "@/features/users/accounts";
import { canVisit } from "@/router/access";

const shortcuts = [
  { path: "/admin/attendance-closures", label: "Cierre diario", icon: CalendarCheck },
  { path: "/admin/reports/daily", label: "Asistencia diaria", icon: ChartNoAxesCombined },
  { path: "/admin/reports/monthly", label: "Asistencia mensual", icon: CalendarDays },
  { path: "/admin/reports/individual", label: "Historial del estudiante", icon: Contact },
  { path: "/admin/reports/incidents", label: "Tardanzas y faltas", icon: ClockAlert },
  { path: "/admin/reports/justifications", label: "Justificaciones", icon: FileCheck2 },
  { path: "/admin/reports/statistics", label: "Estadísticas", icon: ChartColumn },
  { path: "/admin/reports/risk", label: "Estudiantes en riesgo", icon: UserRoundSearch },
  { path: "/admin/my-classrooms", label: "Mis aulas", icon: School },
  { path: "/admin/students", label: "Estudiantes", icon: GraduationCap },
  { path: "/admin/enrollments", label: "Matrículas", icon: BookOpen },
  {
    path: "/admin/attendance-settings",
    label: "Horarios y calendario",
    icon: CalendarClock,
  },
  { path: "/admin/credentials", label: "Credenciales escolares", icon: IdCard },
  { path: "/admin/employees", label: "Empleados", icon: Contact },
  { path: "/admin/users", label: "Usuarios", icon: Users },
  { path: "/admin/roles", label: "Roles y permisos", icon: ShieldCheck },
  { path: "/kiosk/attendance", label: "Kiosco QR", icon: ScanQrCode },
];
export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { can } = useAccess();
  return (
    <section className="space-y-6">
      <header className="rounded-2xl bg-linear-to-br from-indigo-600 to-indigo-800 p-6 text-white sm:p-8">
        <p className="mb-2 text-sm text-indigo-100">Panel institucional</p>
        <h1 className="text-2xl font-bold">Hola, {user?.name}</h1>
        <p className="mt-1 text-sm text-indigo-100">{user?.email}</p>
      </header>
      <h2 className="text-lg font-semibold">Accesos rápidos</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shortcuts
          .filter((item) => canVisit(item.path, can))
          .map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-card p-5 font-medium shadow-sm hover:border-indigo-400 dark:border-slate-700"
            >
              <Icon className="size-5 text-indigo-500" />
              {label}
              <ArrowUpRight className="ml-auto size-4 text-slate-400" />
            </Link>
          ))}
      </div>
    </section>
  );
}

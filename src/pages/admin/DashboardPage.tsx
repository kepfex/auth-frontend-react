import { useAuthStore } from "@/features/auth/store/auth.store";
import { DashboardAttendanceOverview } from "./dashboard/DashboardAttendanceOverview";

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <section className="space-y-6">
      <header className="rounded-2xl bg-linear-to-br from-indigo-600 to-indigo-800 p-6 text-white sm:p-8">
        <p className="mb-2 text-sm text-indigo-100">Panel institucional</p>
        <h1 className="text-2xl font-bold">Hola, {user?.name}</h1>
        <p className="mt-1 text-sm text-indigo-100">Resumen general del control de asistencia.</p>
      </header>
      <DashboardAttendanceOverview />
    </section>
  );
}

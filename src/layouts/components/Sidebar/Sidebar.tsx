import { useAccess } from "@/features/users/accounts";
import type { MenuGroup } from "@/layouts/schemas/layout.schema";
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  HouseCog,
  IdCard,
  LayoutDashboard,
  ScanQrCodeIcon,
  School,
  Sliders,
  UserCog,
  ShieldCheck,
  Users,
} from "lucide-react";
import SidebarItem from "./SidebarItem";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { isRouteActive } from "@/layouts/utils/navigation";

const MENU_GROUPS: MenuGroup[] = [
  {
    groupTitle: "Menú Principal",
    items: [
      {
        id: "dashboard",
        label: "Inicio / Panel",
        icon: LayoutDashboard,
        path: "/admin",
      },
      {
        id: "students",
        label: "Estudiantes",
        icon: GraduationCap,
        path: "/admin/students",
      },
      {
        id: "enrollments",
        label: "Matrículas",
        icon: ClipboardList,
        path: "/admin/enrollments",
      },
      {
        id: "attendance-settings",
        label: "Horarios y Calendario",
        icon: CalendarClock,
        path: "/admin/attendance-settings",
      },
      {
        id: "attendance-kiosk",
        label: "Kiosco QR",
        icon: ScanQrCodeIcon,
        path: "/kiosk/attendance",
      },
      {
        id: "credentials",
        label: "Credenciales escolares",
        icon: IdCard,
        path: "/admin/credentials",
      },
      {
        id: "employees",
        label: "Empleados",
        icon: BriefcaseBusiness,
        path: "/admin/employees",
      },
      {
        id: "assistant-assignments",
        label: "Asignaciones de auxiliares",
        icon: ClipboardList,
        path: "/admin/assistant-assignments",
      },
      {
        id: "users",
        label: "Usuarios",
        icon: UserCog,
        path: "/admin/users",
      },
      {
        id: "roles",
        label: "Roles y permisos",
        icon: ShieldCheck,
        path: "/admin/roles",
      },
      {
        id: "institution-settings",
        label: "Datos generales",
        icon: HouseCog,
        path: "/admin/institution-settings",
      },
      {
        id: "asistencia",
        label: "Gestión Asistencia",
        icon: CalendarCheck2,
        items: [
          { id: "asistencia-toma", label: "Toma de Asistencia" },
          {
            id: "asistencia-justificaciones",
            label: "Inasistencias & Justificaciones",
          },
          { id: "asistencia-reportes", label: "Reportes Mensuales" },
        ],
      },
      {
        id: "estudiantes",
        label: "Estudiantes",
        icon: Users,
        items: [
          { id: "estudiantes-directorio", label: "Directorio de Alumnos" },
          { id: "estudiantes-registro", label: "Matrícula & Registro" },
          { id: "estudiantes-expediente", label: "Expediente Académico" },
        ],
      },
      {
        id: "academico",
        label: "Gestión Académica",
        icon: School,
        items: [
          {
            id: "academico-anios",
            label: "Años Académicos",
            path: "/admin/academic-years",
          },
          {
            id: "academico-level-grade-section",
            label: "Catálogo Base",
            path: "/admin/academic-structure",
          },
          {
            id: "academico-aulas",
            label: "Aulas y Secciones",
            path: "/admin/classrooms",
          },
        ],
      },
    ],
  },
  {
    groupTitle: "Administración",
    items: [
      { id: "kpis", label: "Estadísticas & KPIs", icon: BarChart3 },
      { id: "export", label: "Exportación de Datos", icon: FileSpreadsheet },
      { id: "config", label: "Configuración", icon: Sliders },
    ],
  },
];

interface SidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  openSubmenu: string | null;
  setOpenSubmenu: (id: string | null) => void;
}

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  openSubmenu,
  setOpenSubmenu,
}: SidebarProps) {
  const { can } = useAccess();
  const { pathname } = useLocation();

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    const collapse = () => {
      if (narrow.matches) setSidebarOpen(false);
    };
    collapse();
    narrow.addEventListener("change", collapse);

    const activeGroup = MENU_GROUPS.flatMap((group) => group.items).find(
      (item) =>
        item.items?.some((subItem) => isRouteActive(subItem.path, pathname)),
    );

    if (activeGroup) {
      setOpenSubmenu(activeGroup.id);
    }
    return () => narrow.removeEventListener("change", collapse);
  }, [pathname, setOpenSubmenu, setSidebarOpen]);

  return (
    <aside
      className={`max-md:fixed max-md:inset-x-0 max-md:top-16 max-md:h-[calc(100dvh-4rem)] max-md:shadow-lg transition-all duration-300 ease-in-out bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between shrink-0 select-none z-20 h-full overflow-hidden
        ${sidebarOpen ? "w-64" : "max-md:hidden md:w-20"}`}
    >
      <div className="p-3 overflow-y-auto overflow-x-hidden space-y-6 flex-1 min-h-0">
        {MENU_GROUPS.map((group, groupIdx) => (
          <div key={groupIdx}>
            {sidebarOpen && (
              <div className="px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                {group.groupTitle}
              </div>
            )}

            <nav className="space-y-1">
              {group.items.filter(item => (item.id !== "users" || can("usuarios.ver")) && (item.id !== "roles" || can("roles.ver"))).map((item) => (
                <SidebarItem
                  key={item.id}
                  item={item}
                  sidebarOpen={sidebarOpen}
                  setSidebarOpen={setSidebarOpen}
                  openSubmenu={openSubmenu}
                  setOpenSubmenu={setOpenSubmenu}
                />
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Sidebar Footer Info Card */}
      {sidebarOpen && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <div className="p-3.5 bg-linear-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 rounded-xl border border-indigo-200/50 dark:border-indigo-800/40 text-center">
            <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              Período Lectivo 2026
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Semestre Académico II
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}

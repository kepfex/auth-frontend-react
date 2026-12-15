import { canVisit } from "@/router/access";
import { useAccess } from "@/features/users/accounts";
import type { MenuGroup } from "@/layouts/schemas/layout.schema";
import {
  ContactRound,
  CalendarDays,
  ChartNoAxesCombined,
  BriefcaseBusiness,
  UserRoundSearch,
  ChartColumn,
  FileCheck2,
  ClockAlert,
  CalendarClock,
  CalendarCheck,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  HouseCog,
  IdCard,
  LayoutDashboard,
  ScanQrCodeIcon,
  School,
  UserCog,
  ShieldCheck,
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
    ],
  },
  {
    groupTitle: "Operación diaria",
    items: [
      {
        id: "attendance-kiosk",
        label: "Kiosco QR",
        icon: ScanQrCodeIcon,
        path: "/kiosk/attendance",
      },
      {
        id: "my-classrooms",
        label: "Mis aulas",
        icon: School,
        path: "/admin/my-classrooms",
      },
      {
        id: "attendance-closures",
        label: "Cierre diario",
        icon: CalendarCheck,
        path: "/admin/attendance-closures",
      },
    ],
  },
  {
    groupTitle: "Reportes y seguimiento",
    items: [
      {
        id: "daily-report",
        label: "Asistencia diaria",
        icon: ChartNoAxesCombined,
        path: "/admin/reports/daily",
      },
      {
        id: "monthly-report",
        label: "Asistencia mensual",
        icon: CalendarDays,
        path: "/admin/reports/monthly",
      },
      {
        id: "individual-report",
        label: "Historial del estudiante",
        icon: ContactRound,
        path: "/admin/reports/individual",
      },
      {
        id: "incidents-report",
        label: "Tardanzas y faltas",
        icon: ClockAlert,
        path: "/admin/reports/incidents",
      },
      {
        id: "justifications-report",
        label: "Justificaciones",
        icon: FileCheck2,
        path: "/admin/reports/justifications",
      },
      {
        id: "statistics-report",
        label: "Estadísticas",
        icon: ChartColumn,
        path: "/admin/reports/statistics",
      },
      {
        id: "risk-report",
        label: "Estudiantes en riesgo",
        icon: UserRoundSearch,
        path: "/admin/reports/risk",
      },
    ],
  },
  {
    groupTitle: "Gestión escolar",
    items: [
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
        id: "imports",
        label: "Importar desde Excel",
        icon: FileSpreadsheet,
        path: "/admin/imports",
      },
      {
        id: "attendance-settings",
        label: "Horarios y Calendario",
        icon: CalendarClock,
        path: "/admin/attendance-settings",
      },
      {
        id: "credentials",
        label: "Credenciales escolares",
        icon: IdCard,
        path: "/admin/credentials",
      },
    ],
  },
  {
    groupTitle: "Personal y configuración",
    items: [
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
  const visibleGroups = MENU_GROUPS.map(group => ({
    ...group,
    items: group.items.map(item => ({
      ...item,
      items: item.items?.filter(child => canVisit(child.path, can)),
    })).filter(item => item.items ? item.items.length > 0 : canVisit(item.path, can)),
  })).filter(group => group.items.length > 0);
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
        {visibleGroups.map((group, groupIdx) => (
          <div key={groupIdx}>
            {sidebarOpen && (
              <div className="px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                {group.groupTitle}
              </div>
            )}

            <nav className="space-y-1">
              {group.items.map((item) => (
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

    </aside>
  );
}

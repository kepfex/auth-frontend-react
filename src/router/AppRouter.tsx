import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthGuard } from "./guards/AuthGuard";
import AdminLayout from "@/layouts/AdminLayout";

// Páginas públicas
const HomePage = lazy(() => import("@/pages/HomePage"));
const LoginPage = lazy(() =>
  import("@/pages/auth/LoginPage").then((module) => ({
    default: module.LoginPage,
  })),
);
const RegisterPage = lazy(() =>
  import("@/pages/auth/RegisterPage").then((module) => ({
    default: module.RegisterPage,
  })),
);

// Kiosco
const AttendanceKioskPage = lazy(() =>
  import("@/pages/kiosk/AttendanceKioskPage").then((module) => ({
    default: module.AttendanceKioskPage,
  })),
);

// Dashboard
const DashboardPage = lazy(() =>
  import("@/pages/admin/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  })),
);

// Reportes
const ReportScope = lazy(() =>
  import("@/pages/admin/reports/ReportScope").then((module) => ({
    default: module.ReportScope,
  })),
);
const IndividualPage = lazy(() =>
  import("@/pages/admin/reports/IndividualPage").then((module) => ({
    default: module.IndividualPage,
  })),
);
const IncidentsPage = lazy(() =>
  import("@/pages/admin/reports/IncidentsPage").then((module) => ({
    default: module.IncidentsPage,
  })),
);
const JustificationReportPage = lazy(() =>
  import("@/pages/admin/reports/JustificationReportPage").then((module) => ({
    default: module.JustificationReportPage,
  })),
);
const StatisticsPage = lazy(() =>
  import("@/pages/admin/reports/StatisticsPage").then((module) => ({
    default: module.StatisticsPage,
  })),
);
const RiskPage = lazy(() =>
  import("@/pages/admin/reports/RiskPage").then((module) => ({
    default: module.RiskPage,
  })),
);
const MonthlyPage = lazy(() =>
  import("@/pages/admin/reports/MonthlyPage").then((module) => ({
    default: module.MonthlyPage,
  })),
);
const DailyReportPage = lazy(() =>
  import("@/pages/admin/reports/DailyReportPage").then((module) => ({
    default: module.DailyReportPage,
  })),
);

// Asistencia y aulas
const ClosurePage = lazy(() =>
  import("@/pages/admin/closures/ClosurePage").then((module) => ({
    default: module.ClosurePage,
  })),
);
const MyClassroomsPage = lazy(() =>
  import("@/pages/admin/assistant/MyClassroomsPage").then((module) => ({
    default: module.MyClassroomsPage,
  })),
);
const AttendanceSettingsPage = lazy(() =>
  import("@/pages/admin/attendance/AttendanceSettingsPage").then((module) => ({
    default: module.AttendanceSettingsPage,
  })),
);
const ClassroomsPage = lazy(() =>
  import("@/pages/admin/classrooms/ClassroomsPage").then((module) => ({
    default: module.ClassroomsPage,
  })),
);

// Estructura académica
const AcademicYearsPage = lazy(() =>
  import("@/pages/admin/academic-years/AcademicYearsPage").then((module) => ({
    default: module.AcademicYearsPage,
  })),
);
const AcademicStructurePage = lazy(() =>
  import("@/pages/admin/academic-structure/AcademicStructurePage").then(
    (module) => ({
      default: module.AcademicStructurePage,
    }),
  ),
);

// Estudiantes y matrículas
const StudentsPage = lazy(() =>
  import("@/pages/admin/students/StudentsPage").then((module) => ({
    default: module.StudentsPage,
  })),
);
const StudentCreatePage = lazy(() =>
  import("@/pages/admin/students/StudentCreatePage").then((module) => ({
    default: module.StudentCreatePage,
  })),
);
const StudentGuardianSetupPage = lazy(() =>
  import("@/pages/admin/students/StudentGuardianSetupPage").then((module) => ({
    default: module.StudentGuardianSetupPage,
  })),
);
const StudentDetailPage = lazy(() =>
  import("@/pages/admin/students/StudentDetailPage").then((module) => ({
    default: module.StudentDetailPage,
  })),
);
const BulkEnrollmentPage = lazy(() =>
  import("@/pages/admin/enrollments/BulkEnrollmentPage").then((module) => ({
    default: module.BulkEnrollmentPage,
  })),
);
const ImportsPage = lazy(() =>
  import("@/pages/admin/imports/ImportsPage").then((module) => ({
    default: module.ImportsPage,
  })),
);
const ContinuityPage = lazy(() =>
  import("@/pages/admin/enrollments/ContinuityPage").then((module) => ({
    default: module.ContinuityPage,
  })),
);
const EnrollmentsPage = lazy(() =>
  import("@/pages/admin/enrollments/EnrollmentsPage").then((module) => ({
    default: module.EnrollmentsPage,
  })),
);
const NewEnrollmentPage = lazy(() =>
  import("@/pages/admin/enrollments/NewEnrollmentPage").then((module) => ({
    default: module.NewEnrollmentPage,
  })),
);

// Credenciales
const CredentialsPage = lazy(() =>
  import("@/pages/admin/credentials/CredentialsPage").then((module) => ({
    default: module.CredentialsPage,
  })),
);

// Usuarios y personal
const UsersPage = lazy(() =>
  import("@/pages/admin/users/UsersPage").then((module) => ({
    default: module.UsersPage,
  })),
);
const RolesPage = lazy(() =>
  import("@/pages/admin/roles/RolesPage").then((module) => ({
    default: module.RolesPage,
  })),
);
const EmployeesPage = lazy(() =>
  import("@/pages/admin/employees/EmployeesPage").then((module) => ({
    default: module.EmployeesPage,
  })),
);
const EmployeeDetailPage = lazy(() =>
  import("@/pages/admin/employees/EmployeeDetailPage").then((module) => ({
    default: module.EmployeeDetailPage,
  })),
);
const AssistantAssignmentsPage = lazy(() =>
  import("@/pages/admin/assistant-assignments/AssistantAssignmentsPage").then(
    (module) => ({
      default: module.AssistantAssignmentsPage,
    }),
  ),
);

// Institución
const InstitutionSettingsPage = lazy(() =>
  import("@/pages/admin/institution/InstitutionSettingsPage").then(
    (module) => ({
      default: module.InstitutionSettingsPage,
    }),
  ),
);

function PageLoader() {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <span className="text-sm text-muted-foreground">Cargando módulo...</span>
    </div>
  );
}

export const AppRouter = () => (
  <BrowserRouter>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Rutas públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Kiosco público */}
        <Route path="/kiosk/attendance" element={<AttendanceKioskPage />} />

        {/* Rutas privadas */}
        <Route element={<AuthGuard />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />

            <Route element={<ReportScope />}>
              <Route path="reports/individual" element={<IndividualPage />} />
              <Route path="reports/incidents" element={<IncidentsPage />} />
              <Route
                path="reports/justifications"
                element={<JustificationReportPage />}
              />
              <Route path="reports/statistics" element={<StatisticsPage />} />
              <Route path="reports/risk" element={<RiskPage />} />
              <Route path="reports/monthly" element={<MonthlyPage />} />
              <Route path="reports/daily" element={<DailyReportPage />} />
            </Route>

            <Route path="attendance-closures" element={<ClosurePage />} />
            <Route path="my-classrooms" element={<MyClassroomsPage />} />
            <Route path="academic-years" element={<AcademicYearsPage />} />
            <Route
              path="academic-structure"
              element={<AcademicStructurePage />}
            />
            <Route path="classrooms" element={<ClassroomsPage />} />

            <Route path="imports" element={<ImportsPage />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="students/new" element={<StudentCreatePage />} />
            <Route
              path="students/:studentId/setup/guardians"
              element={<StudentGuardianSetupPage />}
            />
            <Route path="students/:studentId" element={<StudentDetailPage />} />

            <Route path="enrollments" element={<EnrollmentsPage />} />
            <Route path="enrollments/bulk" element={<BulkEnrollmentPage />} />
            <Route path="enrollments/continuity" element={<ContinuityPage />} />
            <Route path="enrollments/new" element={<NewEnrollmentPage />} />

            <Route
              path="attendance-settings"
              element={<AttendanceSettingsPage />}
            />
            <Route path="credentials" element={<CredentialsPage />} />

            <Route path="users" element={<UsersPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route
              path="employees/:employeeId"
              element={<EmployeeDetailPage />}
            />
            <Route
              path="assistant-assignments"
              element={<AssistantAssignmentsPage />}
            />

            <Route
              path="institution-settings"
              element={<InstitutionSettingsPage />}
            />
          </Route>
        </Route>

        {/* Ruta por defecto */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);

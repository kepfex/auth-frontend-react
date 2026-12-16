import { ReportScope } from "@/pages/admin/reports/ReportScope";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthGuard } from "./guards/AuthGuard";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { DashboardPage } from "../pages/admin/DashboardPage";
import HomePage from "@/pages/HomePage";
import AdminLayout from "@/layouts/AdminLayout";
import { AcademicYearsPage } from "@/pages/admin/academic-years/AcademicYearsPage";
import { AcademicStructurePage } from "@/pages/admin/academic-structure/AcademicStructurePage";
import { ClassroomsPage } from "@/pages/admin/classrooms/ClassroomsPage";
import { IndividualPage } from "@/pages/admin/reports/IndividualPage";
import { IncidentsPage } from "@/pages/admin/reports/IncidentsPage";
import { JustificationReportPage } from "@/pages/admin/reports/JustificationReportPage";
import { StatisticsPage } from "@/pages/admin/reports/StatisticsPage";
import { RiskPage } from "@/pages/admin/reports/RiskPage";
import { MonthlyPage } from "@/pages/admin/reports/MonthlyPage";
import { DailyReportPage } from "@/pages/admin/reports/DailyReportPage";
import { ClosurePage } from "@/pages/admin/closures/ClosurePage";
import { MyClassroomsPage } from "@/pages/admin/assistant/MyClassroomsPage";
import { StudentsPage } from "@/pages/admin/students/StudentsPage";
import { StudentCreatePage } from "@/pages/admin/students/StudentCreatePage";
import { StudentGuardianSetupPage } from "@/pages/admin/students/StudentGuardianSetupPage";
import { StudentDetailPage } from "@/pages/admin/students/StudentDetailPage";
import { BulkEnrollmentPage } from "@/pages/admin/enrollments/BulkEnrollmentPage";
import { ImportsPage } from "@/pages/admin/imports/ImportsPage";
import { ContinuityPage } from "@/pages/admin/enrollments/ContinuityPage";
import { EnrollmentsPage } from "@/pages/admin/enrollments/EnrollmentsPage";
import { NewEnrollmentPage } from "@/pages/admin/enrollments/NewEnrollmentPage";
import { AttendanceSettingsPage } from "@/pages/admin/attendance/AttendanceSettingsPage";
import { AttendanceKioskPage } from "@/pages/kiosk/AttendanceKioskPage";
import { CredentialsPage } from "@/pages/admin/credentials/CredentialsPage";
import { UsersPage } from "@/pages/admin/users/UsersPage";
import { RolesPage } from "@/pages/admin/roles/RolesPage";
import { EmployeesPage } from "@/pages/admin/employees/EmployeesPage";
import { EmployeeDetailPage } from "@/pages/admin/employees/EmployeeDetailPage";
import { AssistantAssignmentsPage } from "@/pages/admin/assistant-assignments/AssistantAssignmentsPage";
import { InstitutionSettingsPage } from "@/pages/admin/institution/InstitutionSettingsPage";

export const AppRouter = () => (
  <BrowserRouter>
    <Routes>
      {/* Rutas públicas */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Kiosco público */}

      <Route path="/kiosk/attendance" element={<AttendanceKioskPage />} />

      {/* Rutas privadas — protegidas por AuthGuard */}
      <Route element={<AuthGuard />}>
        {/* Rutas administrativas */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route element={<ReportScope />}>
            <Route path="reports/individual" element={<IndividualPage />} />
            <Route path="reports/incidents" element={<IncidentsPage />} />
            <Route path="reports/justifications" element={<JustificationReportPage />} />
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
  </BrowserRouter>
);

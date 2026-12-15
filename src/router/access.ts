import { matchRoutes } from "react-router-dom";

type Can = (permission: string) => boolean;

// Incluye los permisos de lectura de las consultas auxiliares de cada pantalla.
const enrollment = [
  "matriculas.ver",
  "configuracion.ver",
  "aulas.ver",
  "catalogos.ver",
];
const routes: Record<string, string[]> = {
  "/admin": [],
  "/admin/reports/individual": ["reportes.ver", "reportes.individual"],
  "/admin/reports/incidents": ["reportes.ver", "reportes.incidencias"],
  "/admin/reports/justifications": ["reportes.ver", "reportes.justificaciones"],
  "/admin/reports/statistics": ["reportes.ver", "reportes.estadisticas", "reportes.institucional"],
  "/admin/reports/risk": ["reportes.ver", "reportes.riesgo"],
  "/admin/reports/monthly": ["reportes.ver", "reportes.mensual"],
  "/admin/reports/daily": ["reportes.ver", "reportes.diario"],
  "/admin/attendance-closures": ["cierres.ver"],
  "/admin/my-classrooms": ["asignaciones.propias"],
  "/kiosk/attendance": [],
  "/admin/imports": ["importaciones.ver"],
  "/admin/students": ["estudiantes.ver"],
  "/admin/students/new": [
    "estudiantes.ver",
    "estudiantes.crear",
    "personas.buscar",
  ],
  "/admin/students/:id/setup/guardians": [
    "estudiantes.ver",
    "apoderados.ver",
    "apoderados.gestionar",
    "catalogos.ver",
    "personas.buscar",
  ],
  "/admin/students/:id": ["estudiantes.ver"],
  "/admin/enrollments": enrollment,
  "/admin/enrollments/bulk": ["matriculas.ver", "matriculas.gestionar", "matriculas.masiva"],
  "/admin/enrollments/continuity": [
    "matriculas.ver",
    "matriculas.gestionar",
    "matriculas.continuidad",
  ],
  "/admin/enrollments/new": [
    ...enrollment,
    "matriculas.gestionar",
    "estudiantes.ver",
  ],
  "/admin/attendance-settings": ["horarios.ver", "configuracion.ver"],
  "/admin/credentials": [
    "credenciales.imprimir",
    "configuracion.ver",
    "aulas.ver",
  ],
  "/admin/employees": ["personal.ver"],
  "/admin/employees/:id": ["personal.ver"],
  "/admin/assistant-assignments": [
    "asignaciones.ver",
    "aulas.ver",
    "configuracion.ver",
  ],
  "/admin/users": ["usuarios.ver"],
  "/admin/roles": ["roles.ver"],
  "/admin/institution-settings": ["configuracion.ver"],
  "/admin/academic-years": ["configuracion.ver"],
  "/admin/academic-structure": ["configuracion.ver"],
  "/admin/classrooms": ["configuracion.ver", "aulas.ver"],
};
const patterns = Object.entries(routes).map(([path, permissions]) => ({
  path,
  permissions,
}));

export function canVisit(path: string | undefined, can: Can) {
  if (!path) return false;
  const match = matchRoutes(patterns, path)?.[0];
  return !!match && match.route.permissions.every(can);
}

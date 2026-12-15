export type Role = {
  name: string;
  users: number;
  allowed: string[];
  requires?: Record<string, string>;
  permissions: string[];
};
export const groups: Record<string, string> = {
  catalogos: "Catálogos",
  configuracion: "Configuración institucional",
  aulas: "Aulas",
  horarios: "Horarios",
  estudiantes: "Estudiantes",
  importaciones: "Importaciones",
  matriculas: "Matrículas",
  personas: "Personas",
  apoderados: "Apoderados",
  credenciales: "Credenciales QR",
  personal: "Personal",
  asignaciones: "Asignaciones de auxiliares",
  asistencia: "Asistencia",
  reportes: "Reportes y seguimiento",
  cierres: "Cierre diario de asistencia",
  justificaciones: "Justificaciones",
  usuarios: "Usuarios",
  roles: "Roles y permisos",
};
const actions: Record<string, string> = {
  ver: "Consultar",
  importar: "Importar desde Excel",
  masiva: "Matricular en grupo",
  continuidad: "Matricular por continuidad",
  cancelar: "Cancelar importaciones",
  descargar_errores: "Descargar observaciones",
  gestionar: "Gestionar",
  crear: "Crear",
  editar: "Editar",
  eliminar: "Eliminar",
  buscar: "Buscar por documento",
  imprimir: "Imprimir",
  estado: "Activar o desactivar",
  propias: "Ver asignaciones propias",
  asignada: "Consultar aulas asignadas",
  registrar_manual: "Registrar asistencia manual",
  restablecer_clave: "Restablecer contraseña",
  asignar_roles: "Asignar roles",
  revisar: "Revisar",
  institucional: "Consultar toda la institución",
  asignados: "Consultar solo aulas asignadas por fecha",
  diario: "Asistencia diaria",
  mensual: "Asistencia mensual",
  individual: "Historial del estudiante",
  incidencias: "Tardanzas e inasistencias",
  justificaciones: "Reporte de justificaciones",
  estadisticas: "Estadísticas institucionales",
  riesgo: "Estudiantes en riesgo",
  exportar_excel: "Exportar a Excel",
  exportar_pdf: "Exportar a PDF",
  simular: "Simular cierre",
  ejecutar: "Ejecutar cierre",
  reprocesar: "Corregir y reprocesar jornadas cerradas",
  ver_errores: "Ver detalle por matrícula y errores",
};
export function label(key: string) {
  const [group, action] = key.split(".");
  return { group: groups[group] ?? group, action: actions[action] ?? key };
}
export function differences(role: Role, selected: string[]) {
  return {
    added: selected.filter((p) => !role.permissions.includes(p)),
    removed: role.permissions.filter(
      (p) => role.allowed.includes(p) && !selected.includes(p),
    ),
  };
}

export function missingRequirements(role: Role, selected: string[]) {
  return Object.entries(role.requires ?? {}).filter(
    ([permission, required]) =>
      selected.includes(permission) && !selected.includes(required),
  );
}

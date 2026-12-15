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
  matriculas: "Matrículas",
  personas: "Personas",
  apoderados: "Apoderados",
  credenciales: "Credenciales QR",
  personal: "Personal",
  asignaciones: "Asignaciones de auxiliares",
  asistencia: "Asistencia",
  cierres: "Cierre diario de asistencia",
  justificaciones: "Justificaciones",
  usuarios: "Usuarios",
  roles: "Roles y permisos",
};
const actions: Record<string, string> = {
  ver: "Consultar",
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

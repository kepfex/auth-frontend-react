import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { useAuthStore } from "@/features/auth/store/auth.store";
import type { Person } from "@/features/students/types/person.types";

export const profiles = {
  employee: "Empleado",
  guardian: "Apoderado",
  student: "Estudiante",
};
export type Profile = keyof typeof profiles;
export const roleNames: Record<string, string> = {
  administrador: "Administrador",
  direccion: "Dirección",
  secretaria: "Secretaría",
  auxiliar: "Auxiliar",
};

export interface Account {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  person: Pick<
    Person,
    | "first_names"
    | "paternal_surname"
    | "maternal_surname"
    | "document_type"
    | "document_number"
  > | null;
  available_profiles: { type: Profile; code: string }[];
  roles: string[];
  created_at: string | null;
}
export function fullName(user: Account) {
  const p = user.person;
  return p
    ? [p.first_names, p.paternal_surname, p.maternal_surname]
        .filter(Boolean)
        .join(" ")
    : user.name;
}

export const base = "/institutional-users";
export const usersKey = ["institutional-users"] as const;
export function useAccess(monitor = false) {
  const id = useAuthStore((state) => state.user?.id);
  const session = useQuery({
    queryKey: ["session-access", id],
    queryFn: async () =>
      (await apiClient.get<{ id: number; permissions: string[] }>("/auth/me"))
        .data,
    enabled: !!id,
    retry: false,
    staleTime: 30000,
    refetchInterval: monitor ? 60000 : false,
    refetchOnWindowFocus: monitor ? "always" : false,
    gcTime: 0,
  });
  return {
    id: session.data?.id,
    can: (permission: string) =>
      !session.isError && !!session.data?.permissions?.includes(permission),
    session,
  };
}

export function useRoles(enabled: boolean) {
  return useQuery({
    queryKey: ["api-roles"],
    queryFn: async () =>
      (await apiClient.get<{ data: { id: number; name: string }[] }>("/roles"))
        .data.data,
    enabled,
    retry: false,
    staleTime: 60000,
    gcTime: 0,
  });
}

export interface Directory {
  data: Account[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    from: number;
    to: number;
  };
}
export type Action = "detail" | "password" | "roles" | "status";
export type Panel = { action: "create" } | { action: Action; user: Account };

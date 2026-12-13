import type { ReactNode } from "react";
import { useContext } from "react";
import { PermissionContext } from "../access-context";
import { canVisit } from "../access";

type Requirement =
  { permission: string; path?: never } | { path: string; permission?: never };
export function Allowed({
  children,
  path,
  permission,
}: Requirement & { children: ReactNode }) {
  const can = useContext(PermissionContext);
  const granted =
    permission !== undefined
      ? permission.split(" ").every(can)
      : canVisit(path, can);
  return granted ? <>{children}</> : null;
}

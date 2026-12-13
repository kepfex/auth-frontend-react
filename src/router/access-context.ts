import { createContext } from "react";
export const PermissionContext = createContext<(permission: string) => boolean>(
  () => false,
);

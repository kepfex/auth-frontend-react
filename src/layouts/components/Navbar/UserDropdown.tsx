import { LogOut } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import { useLogout } from "@/features/auth/hooks/useAuth";
import { useAuthStore } from "@/features/auth/store/auth.store";

interface UserDropdownProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function UserDropdown({ isOpen, setIsOpen }: UserDropdownProps) {
  const user = useAuthStore((state) => state.user);
  const cache = useQueryClient();
  const { logout } = useLogout();
  const [busy, setBusy] = useState(false);
  const name = user?.name?.trim() || user?.email || "Mi cuenta";

  async function signOut() {
    setBusy(true);
    try {
      await apiClient.post("/auth/logout");
    } catch {
      toast.warning(
        "Se cerró la sesión local. No se pudo confirmar el cierre en el servidor.",
      );
    } finally {
      cache.clear();
      logout();
    }
  }

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") setIsOpen(false);
      }}
    >
      <button
        aria-label="Mi cuenta"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="grid size-9 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 ring-2 ring-indigo-600"
      >
        {name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase()}
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-3 w-64 rounded-2xl border border-slate-200 bg-white py-2 shadow-xl dark:border-slate-700 dark:bg-slate-800">
          <div className="break-words border-b border-slate-100 px-4 py-3 dark:border-slate-700">
            <p className="text-sm font-semibold">{name}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {user?.email}
            </p>
          </div>
          <button
            disabled={busy}
            onClick={signOut}
            className="flex w-full items-center gap-3 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
          >
            <LogOut className="size-4" /> {busy ? "Cerrando…" : "Cerrar sesión"}
          </button>
        </div>
      )}
    </div>
  );
}

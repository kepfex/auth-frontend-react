import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw, UserRound } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { portraitQuery } from "../api/portrait";
import type { CredentialStudent } from "../types/credential-print.types";

function attachPortrait(img: HTMLImageElement | null, blob: Blob) {
  if (!img) return;
  const url = URL.createObjectURL(blob);
  img.src = url;
  return () => URL.revokeObjectURL(url);
}

export function CredentialPortrait({ student }: { student: CredentialStudent }) {
  const viewer = useAuthStore(state => state.user?.id);
  const photo = useQuery(portraitQuery(student, viewer));
  const blob = photo.data;
  const attach = useCallback((img: HTMLImageElement | null) => {
    if (blob) return attachPortrait(img, blob);
  }, [blob]);
  if (!student.has_photo) return <UserRound className="size-9 text-slate-400" aria-label="Sin retrato" />;
  if (photo.isLoading) return <Loader2 className="size-5 animate-spin" aria-label="Cargando fotografía" />;
  if (!photo.data) return (
    <button type="button" className="grid justify-items-center gap-1 text-[10px] text-red-800"
      onClick={() => void photo.refetch()} aria-label={"Reintentar foto de " + student.full_name}>
      <RefreshCw className="size-4" />Reintentar
    </button>
  );
  return <img key={student.photo_version} ref={attach}
    alt={"Fotografía de " + student.full_name} className="size-full object-cover" />;
}

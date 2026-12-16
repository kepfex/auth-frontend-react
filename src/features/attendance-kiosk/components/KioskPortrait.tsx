import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { publicApiClient } from "@/api/public-client";
import { useAuthStore } from "@/features/auth/store/auth.store";

export function KioskPortrait({ qr }: { qr?: string }) {
  const token = useAuthStore(state => state.token);
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!token || !qr) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    // La consulta de la foto es opcional. Un fallo no debe interrumpir la marcación pública.
    void publicApiClient.post<Blob>("/attendance/kiosk-photo", { qr }, {
      signal: controller.signal, responseType: "blob", timeout: 3000,
      headers: { Authorization: "Bearer " + token, Accept: "application/json, image/jpeg" },
    }).then(({ data }) => {
      if (!controller.signal.aborted && data?.type === "image/jpeg" && data.size) {
        objectUrl = URL.createObjectURL(data);
        setUrl(objectUrl);
      }
    }).catch(() => undefined);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, qr]);
  return (
    <div className="grid h-30 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
      {url && qr && token
        ? <img src={url} alt="Foto del estudiante" onError={() => setUrl(undefined)} className="size-full object-cover" />
        : <UserRound className="size-10 text-slate-500" aria-hidden />}
    </div>
  );
}

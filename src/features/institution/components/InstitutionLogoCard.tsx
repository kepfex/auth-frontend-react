import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Shield, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useInstitutionLogo } from "../hooks/useInstitutionLogo";
import { prepareLogo } from "../lib/logo";
import type { InstitutionSetting } from "../types/institution.types";

type Draft = Awaited<ReturnType<typeof prepareLogo>>;
type Props = { institution: InstitutionSetting; editable: boolean };

export function InstitutionLogoCard({ institution, editable }: Props) {
  const { logo, save } = useInstitutionLogo(institution.logo_version);
  const file = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Draft | "remove" | null>(null);
  const [reading, setReading] = useState(false);
  const remove = draft === "remove";
  const preview = draft && draft !== "remove" ? draft.preview : logo.data;
  const busy = reading || save.isPending;

  async function select(image: File) {
    setReading(true);
    try {
      setDraft(await prepareLogo(image));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo abrir la imagen.");
    } finally { setReading(false); }
  }

  async function confirm() {
    if (!draft || busy) return;
    try {
      await save.mutateAsync(draft === "remove" ? null : draft.blob);
      toast.success(remove ? "Insignia eliminada." : "Insignia guardada.");
      setDraft(null);
    } catch (e) {
      const response = isAxiosError(e) ? e.response : undefined;
      toast.error(response?.status === 403 ? "No tienes permiso para modificar la insignia."
        : response?.status === 422 ? response.data?.errors?.logo?.[0] ?? "Revisa el archivo."
        : "No se pudo actualizar la insignia. Comprueba la conexión y vuelve a intentarlo.");
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-5">
        <div className="grid size-24 shrink-0 place-items-center rounded-xl bg-[#163c70] p-3 text-white">
          {logo.data ? <img className="size-full object-contain" src={logo.data.dataUrl} alt="Insignia actual" />
            : <Shield className="size-9 opacity-70" />}
        </div>
        <div className="min-w-48 flex-1 space-y-1">
          <h2 className="font-semibold">Insignia institucional</h2>
          <p className="text-sm text-muted-foreground">
            {logo.isError ? "No se pudo cargar la insignia." : logo.isLoading ? "Cargando insignia…"
              : institution.logo_version ? "Se muestra en las credenciales y el PDF." : "Las credenciales usarán las iniciales hasta que subas un escudo."}
          </p>
          {logo.isError && <Button variant="link" onClick={() => logo.refetch()}>Reintentar</Button>}
          {editable && <p className="text-xs text-muted-foreground">PNG o JPEG · Hasta 5 MB. Para un fondo transparente usa PNG.</p>}
        </div>
        {editable && <div className="flex flex-wrap gap-2">
          <input hidden type="file" ref={file} accept="image/png,image/jpeg" aria-label="Elegir insignia"
            onChange={e => {
              const selected = e.target.files?.[0];
              e.target.value = "";
              if (selected) void select(selected);
            }} />
          <Button variant="outline" disabled={busy} onClick={() => file.current?.click()}>
            <Upload />{reading ? "Preparando…" : institution.logo_version ? "Reemplazar" : "Subir insignia"}
          </Button>
          {institution.logo_version && <Button variant="ghost" disabled={busy} className="text-destructive"
            onClick={() => setDraft("remove")}><Trash2 />Eliminar</Button>}
        </div>}
      </CardContent>
      <Dialog open={!!draft} onOpenChange={value => { if (!value && !busy) setDraft(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{remove ? "¿Eliminar la insignia?" : "Vista previa de la insignia"}</DialogTitle>
            <DialogDescription>
              {remove ? "Las próximas credenciales mostrarán las iniciales de la institución."
                : "Comprueba el contraste sobre el fondo azul. El cambio se aplica al guardar la insignia."}
            </DialogDescription>
          </DialogHeader>
          {preview && <div className="flex items-center gap-4 rounded-lg bg-[#163c70] p-4 text-white">
            <img src={preview.dataUrl} alt="Vista previa del escudo" className="size-16 shrink-0 object-contain" />
            <div className="min-w-0 break-words text-sm font-bold uppercase">{institution.name}
              <div className="mt-1 text-xs font-normal">Credencial escolar</div>
            </div>
          </div>}
          {draft && draft !== "remove" && <p className="text-xs text-muted-foreground">
            {draft.preview.width} × {draft.preview.height} px · {Math.ceil(draft.blob.size / 1024)} KB
          </p>}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setDraft(null)}>Cancelar</Button>
            <Button variant={remove ? "destructive" : "default"} disabled={busy || !editable} onClick={confirm}>
              {busy ? "Guardando…" : remove ? "Eliminar insignia" : "Guardar insignia"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

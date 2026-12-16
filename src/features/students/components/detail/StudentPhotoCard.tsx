import { useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogHeader,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { PortraitEditorDialog } from "@/components/shared/image-editor/PortraitEditorDialog";
import { useAccess } from "@/features/users/accounts";
import { useChangeStudentPhoto } from "../../hooks/useStudentPhoto";
import { StudentPhoto } from "../photo/StudentPhoto";
import type { Student } from "../../types/student.types";

export function StudentPhotoCard({ student, startOpen, onClose }: {
  student: Student; startOpen: boolean; onClose: () => void;
}) {
  const editable = useAccess().can("estudiantes.editar");
  const [editor, setEditor] = useState(startOpen);
  const [removing, setRemoving] = useState(false);
  const change = useChangeStudentPhoto(student.id);
  const name = [student.person.first_names, student.person.paternal_surname, student.person.maternal_surname].filter(Boolean).join(" ");

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-center gap-5 xl:flex-col xl:text-center">
        <StudentPhoto student={student} />
        <div className="min-w-40 flex-1 space-y-2 xl:w-full">
          <h2 className="font-semibold">Fotografía escolar</h2>
          <p className="text-sm text-muted-foreground">{student.has_photo
            ? "Fotografía registrada" + (student.photo_updated_at ? " · " + new Date(student.photo_updated_at).toLocaleDateString("es-PE", { timeZone: "America/Lima" }) : "")
            : "Aún no tiene fotografía."}</p>
          {editable && <>
            <p className="text-xs text-muted-foreground">JPG o PNG · Hasta 10 MB. Podrás ajustar el encuadre antes de guardar.</p>
            <div className="flex flex-wrap gap-2 pt-1 xl:flex-col">
              <Button type="button" onClick={() => setEditor(true)}><Camera />
                {student.has_photo ? "Cambiar fotografía" : "Subir fotografía"}
              </Button>
              {student.has_photo && <Button type="button" variant="ghost" className="text-destructive"
                onClick={() => { change.reset(); setRemoving(true); }}><Trash2 />Eliminar</Button>}
            </div>
          </>}
        </div>
      </CardContent>
      {editable && <>
        <PortraitEditorDialog open={editor} onOpenChange={open => { setEditor(open); if (!open) onClose(); }}
          studentName={name} confirmLabel="Guardar fotografía" onConfirm={async file => {
            await change.mutateAsync(file);
            toast.success("Fotografía guardada.");
          }} />
        <AlertDialog open={removing} onOpenChange={open => { if (!change.isPending) setRemoving(open); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar la fotografía?</AlertDialogTitle>
              <AlertDialogDescription>Se eliminarán la foto y la miniatura de {name}. Su matrícula y código QR se conservarán.</AlertDialogDescription>
            </AlertDialogHeader>
            {change.error && <p role="alert" className="text-destructive">{change.error.message}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={change.isPending}>Cancelar</AlertDialogCancel>
              <Button variant="destructive" disabled={change.isPending} onClick={() => change.mutate(null, {
                onSuccess: () => { setRemoving(false); toast.success("Fotografía eliminada."); },
              })}>{change.isPending ? "Eliminando…" : "Eliminar fotografía"}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>}
    </Card>
  );
}

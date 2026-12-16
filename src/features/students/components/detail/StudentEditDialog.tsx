import { useState } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
  AlertDialogCancel, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { PortraitEditorDialog } from "@/components/shared/image-editor/PortraitEditorDialog";
import { studentEditSchema, type StudentEditFormValues } from "../../schemas/student-edit.schema";
import { mapStudentEditToRequest, mapStudentToEditForm } from "../../utils/student.mapper";
import { useUpdateStudent } from "../../hooks/useStudents";
import { useChangeStudentPhoto } from "../../hooks/useStudentPhoto";
import type { Student } from "../../types/student.types";
import type { ErrorResponse } from "@/shared/types/shared.types";
import { StudentPhoto } from "../photo/StudentPhoto";

const inputs = {
  "person.first_names": "Nombres",
  "person.paternal_surname": "Apellido paterno",
  "person.maternal_surname": "Apellido materno",
  "person.document_number": "Número de documento",
  "person.birth_date": "Fecha de nacimiento",
  "person.phone": "Teléfono",
  "person.email": "Correo electrónico",
  "person.address": "Dirección",
  "student.student_code": "Código de estudiante",
};
const choices = {
  "person.document_type": { DNI: "DNI", CE: "Carné de extranjería", PASSPORT: "Pasaporte" },
  "person.sex": { M: "Masculino", F: "Femenino" },
  "student.status": { activo: "Activo", inactivo: "Inactivo", egresado: "Egresado" },
};

export function StudentEditDialog({ student, onClose }: { student: Student; onClose: () => void }) {
  const update = useUpdateStudent(student.id);
  const photo = useChangeStudentPhoto(student.id);
  const [draft, setDraft] = useState<File | null>(null);
  const [cropping, setCropping] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [notice, setNotice] = useState("");
  const form = useForm<StudentEditFormValues>({
    resolver: zodResolver(studentEditSchema),
    defaultValues: mapStudentToEditForm(student),
  });
  const { isDirty, isSubmitting } = form.formState;
  const busy = isSubmitting || photo.isPending || update.isPending;
  const changed = isDirty || !!draft;
  const fullName = [student.person.first_names, student.person.paternal_surname, student.person.maternal_surname].filter(Boolean).join(" ");

  function close() {
    if (busy) return;
    if (changed) setDiscard(true);
    else onClose();
  }

  async function finish(dataSaved: boolean) {
    setNotice("");
    if (draft) {
      try {
        await photo.mutateAsync(draft);
      } catch (error) {
        const prefix = dataSaved ? "Los datos se guardaron. Queda pendiente la foto. " : "";
        setNotice(prefix + (error instanceof Error ? error.message : "Reintenta guardar la foto."));
        return;
      }
    }
    toast.success(draft && !dataSaved ? "Fotografía guardada." : "Estudiante actualizado.");
    onClose();
  }

  const submit = form.handleSubmit(async values => {
    setNotice("");
    try {
      const saved = await update.mutateAsync(mapStudentEditToRequest(values));
      // La foto tiene su propio endpoint. Si falla, no volver a enviar los datos.
      form.reset(mapStudentToEditForm(saved));
    } catch (error) {
      if (axios.isAxiosError<ErrorResponse>(error) && error.response?.status === 422) {
        const fields = error.response.data.errors ?? {};
        let focus = true;
        for (const [key, messages] of Object.entries(fields)) {
          const path = key === "status" || key === "student_code" ? "student." + key : key;
          if (!(Object.hasOwn(inputs, path) || Object.hasOwn(choices, path))) continue;
          form.setError(path as FieldPath<StudentEditFormValues>, { message: messages[0] }, { shouldFocus: focus });
          focus = false;
        }
        setNotice("Revisa los datos marcados antes de guardar.");
      } else {
        setNotice("No se pudieron guardar los datos. Revisa tus permisos y la conexión.");
      }
      return;
    }
    await finish(true);
  }, () => setNotice("Revisa los campos marcados antes de guardar."));

  function input(name: keyof typeof inputs, type = "text", className = "") {
    const error = form.getFieldState(name, form.formState).error;
    return <div className={`min-w-0 space-y-1.5 ${className}`}>
      <Label htmlFor={name}>{inputs[name]}</Label>
      <Input id={name} type={type} aria-invalid={!!error} {...form.register(name)} />
      {error && <p className="text-xs text-destructive">{error.message}</p>}
    </div>;
  }

  function select(name: keyof typeof choices, label: string) {
    return <Controller control={form.control} name={name} render={({ field, fieldState }) => (
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor={name}>{label}</Label>
        <Select value={field.value ?? ""} onValueChange={field.onChange}>
          <SelectTrigger ref={field.ref} id={name} className="w-full" aria-invalid={!!fieldState.error}>
            <SelectValue placeholder="Seleccionar" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(choices[name]).map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}
          </SelectContent>
        </Select>
        {fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}
      </div>
    )} />;
  }

  if (cropping) return (
    <PortraitEditorDialog open onOpenChange={setCropping} studentName={fullName}
      confirmLabel="Usar fotografía" onConfirm={file => { setDraft(file); setNotice(""); }} />
  );

  return (
    <>
      <Dialog open onOpenChange={open => { if (!open) close(); }}>
        <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 md:p-0 sm:max-w-3xl lg:max-w-4xl" showCloseButton={!busy}>
          <DialogHeader className="m-0 shrink-0 px-6 py-4 pr-14 text-left">
            <DialogTitle>Editar estudiante</DialogTitle>
            <DialogDescription className="truncate">{fullName} · {student.student_code}</DialogDescription>
          </DialogHeader>
          <form noValidate className="flex min-h-0 flex-col" onSubmit={event => {
            event.preventDefault();
            if (busy || !changed) return;
            if (isDirty) void submit(event);
            else void finish(false);
          }}>
            <div className="min-h-0 overflow-y-auto">
              <fieldset disabled={busy} className="grid min-w-0 items-start gap-5 p-5 sm:p-6 md:grid-cols-[12rem_minmax(0,1fr)]">
                <aside className="flex flex-wrap items-center justify-center gap-4 rounded-xl border bg-muted/40 p-4 text-center md:flex-col">
                  <StudentPhoto student={student} draft={draft} />
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-semibold">Fotografía</h3>
                    <p className="text-xs text-muted-foreground">{draft ? "Lista para guardar" : student.has_photo ? "Registrada" : "Sin fotografía"}</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => setCropping(true)}>
                      <Camera />{draft || student.has_photo ? "Cambiar foto" : "Subir foto"}
                    </Button>
                    {draft && <Button type="button" size="sm" variant="ghost" onClick={() => { setDraft(null); setNotice(""); }}>Deshacer foto</Button>}
                  </div>
                </aside>
                <div className="min-w-0 space-y-5">
                  <section className="space-y-3">
                    <h3 className="font-semibold">Datos personales</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {select("person.document_type", "Tipo de documento")}
                      {input("person.document_number")}
                      {input("person.first_names", "text", "sm:col-span-2")}
                      {input("person.paternal_surname")}
                      {input("person.maternal_surname")}
                      {input("person.birth_date", "date")}
                      {select("person.sex", "Sexo")}
                    </div>
                  </section>
                  <section className="space-y-3 border-t pt-4">
                    <h3 className="font-semibold">Contacto</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {input("person.phone", "tel")}
                      {input("person.email", "email")}
                      {input("person.address", "text", "sm:col-span-2")}
                    </div>
                  </section>
                  <section className="space-y-3 border-t pt-4">
                    <h3 className="font-semibold">Registro escolar</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {input("student.student_code")}
                      {select("student.status", "Estado")}
                    </div>
                  </section>
                </div>
              </fieldset>
            </div>
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-5 py-3">
              {notice && <p role="alert" className="mr-auto basis-full text-sm text-destructive sm:flex-1">{notice}</p>}
              <Button type="button" variant="outline" disabled={busy} onClick={close}>Cancelar</Button>
              <Button type="submit" disabled={busy || !changed}>{busy && <Loader2 className="animate-spin" />}
                {busy ? "Guardando…" : "Guardar cambios"}
              </Button>
            </footer>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={discard} onOpenChange={setDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Descartar los cambios pendientes?</AlertDialogTitle>
            <AlertDialogDescription>Se perderán solo los cambios que aún no hayas guardado.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir editando</AlertDialogCancel>
            <Button variant="destructive" onClick={onClose}>Descartar</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

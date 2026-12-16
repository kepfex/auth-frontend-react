import { useState, type ReactNode, type FormEventHandler } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Props = {
  title: string; description: string; action: string; activeLabel: string;
  dirty: boolean; busy: boolean; active: boolean; compact?: boolean;
  onClose: () => void; onActive: (value: boolean) => void;
  onSubmit: FormEventHandler<HTMLFormElement>; children: ReactNode;
};

export function AttendanceEditorDialog(props: Props) {
  const [discard, setDiscard] = useState(false);
  const { busy, onClose, dirty } = props;
  function close() {
    if (busy) return;
    if (dirty) setDiscard(true);
    else onClose();
  }
  return (
    <>
      <Dialog open onOpenChange={open => { if (!open) close(); }}>
        <DialogContent showCloseButton={!busy}
          className={"flex max-h-[94dvh] w-[96vw] max-w-[96vw] flex-col gap-0 overflow-hidden p-0 md:p-0 " +
            (props.compact ? "sm:max-w-[660px]" : "sm:max-w-[960px]")}>
          <header className="shrink-0 space-y-1 border-b py-4 pl-5 pr-12">
            <DialogTitle>{props.title}</DialogTitle>
            <DialogDescription>{props.description}</DialogDescription>
          </header>
          <form noValidate className="flex min-h-0 flex-col" onSubmit={e => {
            if (busy) e.preventDefault();
            else props.onSubmit(e);
          }}>
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              <fieldset disabled={busy} className="@container min-w-0 space-y-5 p-4 sm:px-6">
                {props.children}
              </fieldset>
            </div>
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-muted/20 px-4 py-3 sm:px-6">
              <label className="mr-auto flex w-full items-center gap-2 text-sm font-medium sm:w-auto">
                <Switch checked={props.active} disabled={busy} onCheckedChange={props.onActive} />
                {props.activeLabel}
              </label>
              <Button type="button" variant="outline" disabled={busy} onClick={close}>Cancelar</Button>
              <Button type="submit" disabled={busy}>{busy ? "Guardando..." : props.action}</Button>
            </footer>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={discard} onOpenChange={setDiscard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Descartar los cambios?</AlertDialogTitle>
            <AlertDialogDescription>Se perderán los cambios que aún no hayas guardado.</AlertDialogDescription>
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

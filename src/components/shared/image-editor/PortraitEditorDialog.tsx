import { useEffect, useRef, useState } from "react";
import { Camera, Check, RotateCcw, RotateCw, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  WIDTH, HEIGHT, drawPortrait, encodePortrait, fileSize, initialFrame, layout,
  loadPortrait, rotate, zoomAtCenter, type Frame,
} from "@/lib/image/portrait";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (photo: File) => void | Promise<void>;
  confirmLabel?: string;
  studentName?: string;
};
type Source = { image: ImageBitmap; size: number };
type Result = { file: File; url: string };

export function PortraitEditorDialog(props: Props) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={props.open} onOpenChange={value => { if (!saving) props.onOpenChange(value); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto sm:max-w-2xl" showCloseButton={!saving}>
        {props.open && <Editor {...props} saving={saving} setSaving={setSaving} />}
      </DialogContent>
    </Dialog>
  );
}

function Editor({ onOpenChange, onConfirm, studentName, confirmLabel, saving, setSaving }:
  Props & { saving: boolean; setSaving: (value: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const request = useRef(0);
  const [source, setSource] = useState<Source | null>(null);
  const [frame, setFrame] = useState(initialFrame);
  const [output, setOutput] = useState<Result | null>(null);
  const [reading, setReading] = useState(false);
  const [hover, setHover] = useState(false);
  const [error, setError] = useState("");
  const busy = reading || saving;

  useEffect(() => () => { request.current++; }, []);
  useEffect(() => () => source?.image.close(), [source]);
  useEffect(() => () => { if (output) URL.revokeObjectURL(output.url); }, [output]);

  useEffect(() => {
    if (!source || !canvas.current) return;
    const view = canvas.current;
    let cancelled = false;
    const paint = requestAnimationFrame(() => {
      try {
        drawPortrait(view, source.image, frame);
      } catch {
        setError("No se pudo dibujar el encuadre. Prueba con otra imagen.");
      }
    });
    const timer = window.setTimeout(async () => {
      try {
        // Render independiente para que el archivo corresponda a este encuadre.
        const final = document.createElement("canvas");
        final.width = WIDTH;
        final.height = HEIGHT;
        drawPortrait(final, source.image, frame);
        const file = await encodePortrait(final);
        if (!cancelled) setOutput({ file, url: URL.createObjectURL(file) });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "No se pudo procesar la imagen.");
      }
    }, 220);
    return () => { cancelled = true; cancelAnimationFrame(paint); clearTimeout(timer); };
  }, [source, frame]);

  async function choose(files: File[]) {
    if (busy || !files.length) return;
    if (files.length !== 1) { setError("Selecciona una sola fotografía."); return; }
    const ticket = ++request.current;
    setReading(true);
    setError("");
    try {
      const image = await loadPortrait(files[0]);
      if (ticket !== request.current) { image.close(); return; }
      drag.current = null;
      setOutput(null);
      setFrame(initialFrame);
      setSource({ image, size: files[0].size });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la fotografía.");
    } finally { setReading(false); }
  }

  function adjust(next: (previous: Frame) => Frame) {
    if (!source || busy) return;
    setError("");
    setOutput(null);
    setFrame(previous => layout(source.image, next(previous)).frame);
  }

  function move(x: number, y: number) {
    adjust(f => ({ ...f, x: f.x + x, y: f.y + y }));
  }

  async function save() {
    if (!output || busy) return;
    setSaving(true);
    setError("");
    try {
      await onConfirm(output.file);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar. Inténtalo otra vez.");
    } finally { setSaving(false); }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Editar fotografía</DialogTitle>
        <DialogDescription>{studentName || "Fotografía del estudiante"} · Vertical 2:3</DialogDescription>
      </DialogHeader>
      <input hidden type="file" ref={input} accept="image/png,image/jpeg" aria-label="Seleccionar fotografía"
        onChange={e => { void choose(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <div onDragOver={e => { e.preventDefault(); if (!busy) setHover(true); }}
        onDragLeave={() => setHover(false)}
        onDrop={e => { e.preventDefault(); setHover(false); void choose(Array.from(e.dataTransfer.files)); }}
        className={hover ? "rounded-xl ring-2 ring-primary" : ""}>
        {!source ? (
          <button type="button" className="flex min-h-64 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-muted/30 p-6 hover:bg-muted"
            disabled={busy} onClick={() => input.current?.click()}>
            <Camera className="size-9 text-muted-foreground" />
            <strong>{reading ? "Abriendo…" : "Arrastra o selecciona una fotografía"}</strong>
            <span className="text-xs text-muted-foreground">JPG o PNG · Hasta 10 MB y 24 megapíxeles</span>
          </button>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[1.1fr_1fr]">
            <div className="grid place-items-center rounded-xl bg-slate-900 p-3">
              <div className="relative w-full max-w-[min(240px,33dvh)]">
                <canvas ref={canvas} width={WIDTH} height={HEIGHT} tabIndex={0}
                  aria-label="Encuadre. Arrastra o usa las flechas del teclado para mover la foto."
                  className="block w-full touch-none cursor-grab rounded-sm focus-visible:outline-2 focus-visible:outline-amber-400 active:cursor-grabbing"
                  onPointerDown={e => {
                    if (busy || !e.isPrimary || e.button !== 0) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                  }}
                  onLostPointerCapture={() => { drag.current = null; }}
                  onPointerMove={e => {
                    const last = drag.current;
                    if (!last || last.id !== e.pointerId) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    move((e.clientX - last.x) * WIDTH / rect.width, (e.clientY - last.y) * HEIGHT / rect.height);
                    last.x = e.clientX;
                    last.y = e.clientY;
                  }}
                  onKeyDown={e => {
                    const step = e.shiftKey ? 20 : 4;
                    const arrows: Record<string, [number, number]> = {
                      ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0],
                    };
                    if (arrows[e.key]) { e.preventDefault(); move(...arrows[e.key]); }
                  }} />
                <div className="pointer-events-none absolute inset-1/3 border border-white/60
                  before:absolute before:inset-x-0 before:-inset-y-full before:border-x before:border-white/50
                  after:absolute after:-inset-x-full after:inset-y-0 after:border-y after:border-white/50" />
              </div>
            </div>
            <div className="flex flex-col justify-center gap-4">
              <div className="flex items-center gap-4">
                <div className="grid h-27 w-18 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted">
                  {output ? <img src={output.url} alt="Recorte final" className="size-full" /> : <Camera className="text-muted-foreground" />}
                </div>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">Vista previa</p>
                  <p>JPEG · 400 × 600 px</p>
                  <p>Original · {fileSize(source.size)}</p>
                  <p>{output ? "Final · " + fileSize(output.file.size) : "Ajustando…"}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Arrastra la foto para centrar el rostro. Las guías no se imprimirán.</p>
              <label className="space-y-2">
                <span className="flex justify-between font-medium">Zoom <span>{Math.round(frame.zoom * 100)} %</span></span>
                <span className="flex items-center gap-2">
                  <ZoomOut className="size-4" />
                  <input aria-label="Zoom" className="min-w-0 flex-1 accent-amber-500" type="range" min="1" max="4" step="0.01"
                    value={frame.zoom} disabled={busy} onChange={e => {
                      const value = e.target.valueAsNumber;
                      adjust(f => zoomAtCenter(source.image, f, value));
                    }} />
                  <ZoomIn className="size-4" />
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy} variant="outline" size="icon" aria-label="Girar a la izquierda" onClick={() => adjust(f => rotate(source.image, f, -1))}><RotateCcw /></Button>
                <Button type="button" disabled={busy} variant="outline" size="icon" aria-label="Girar a la derecha" onClick={() => adjust(f => rotate(source.image, f, 1))}><RotateCw /></Button>
                <Button type="button" disabled={busy} variant="outline" onClick={() => adjust(() => initialFrame)}>Restablecer</Button>
              </div>
              <Button type="button" disabled={busy} variant="ghost" onClick={() => input.current?.click()}>
                <Upload /> {reading ? "Abriendo…" : "Elegir otra foto"}
              </Button>
            </div>
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button>
        <Button type="button" disabled={!output || busy} onClick={save}>
          <Check />{saving ? "Guardando…" : confirmLabel ?? "Usar fotografía"}
        </Button>
      </DialogFooter>
    </>
  );
}

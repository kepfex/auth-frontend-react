import { toast } from "sonner";
import { cameraConstraints, cameraSession } from "../lib/camera-session";
import { useKioskPreferencesStore } from "../store/kiosk-preferences.store";
import { useCallback, useEffect, useRef, useState } from "react";

import type { IScannerControls } from "@zxing/browser";

import { Camera, CameraOff, LoaderCircle, ScanLine } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { Button } from "@/components/ui/button";

import { prepareKioskAudio } from "../lib/kiosk-audio";

// ─────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────
export interface KioskCameraDevice {
  deviceId: string;
  label: string;
}

interface QrCameraScannerProps {
  disabled?: boolean;
  processing?: boolean;
  cameraDeviceId: string | null;
  onCameraDevicesChange: (devices: KioskCameraDevice[]) => void;
  onScan: (value: string) => void | Promise<void>;
}

export function QrCameraScanner({
  disabled = false,
  processing = false,
  cameraDeviceId,
  onCameraDevicesChange,
  onScan,
}: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [session] = useState(cameraSession);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<{
    id: string | null;
    label: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const previous = useRef<string | null | undefined>(undefined);
  const disabledRef = useRef(disabled);
  const onScanRef = useRef(onScan);
  const lastScanRef = useRef({ value: "", timestamp: 0 });
  const changeDevice = useKioskPreferencesStore((s) => s.setCameraDeviceId);

  useEffect(() => {
    disabledRef.current = disabled;
    onScanRef.current = onScan;
  }, [disabled, onScan]);

  const refresh = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices?.enumerateDevices();
      if (!devices) return;

      onCameraDevicesChange(
        devices
          .filter((d) => d.kind === "videoinput" && d.deviceId)
          .map((d, i) => ({
            deviceId: d.deviceId,
            label: d.label || "Cámara " + (i + 1),
          })),
      );
    } catch {
      // Enumerar dispositivos es opcional y no debe detener el lector.
    }
  }, [onCameraDevicesChange]);

  useEffect(() => {
    void refresh();
    const update = () => void refresh();

    navigator.mediaDevices?.addEventListener?.("devicechange", update);

    return () =>
      navigator.mediaDevices?.removeEventListener?.("devicechange", update);
  }, [refresh]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !running) return;

    function fail(error: unknown) {
      const fallback = previous.current;
      previous.current = undefined;
      setState(null);

      if (fallback !== undefined && fallback !== cameraDeviceId) {
        toast.warning(
          "No se pudo abrir la cámara elegida. Volviendo a la anterior.",
        );
        changeDevice(fallback);
        return;
      }

      setRunning(false);

      const name = error instanceof Error ? error.name : "";

      setErrorMessage(
        name === "NotAllowedError"
          ? "Permite el acceso a la cámara en tu navegador."
          : name === "NotReadableError"
            ? "Cierra otras aplicaciones que estén usando esta cámara."
            : "Revisa la conexión o elige otra cámara en Configuración.",
      );

      void refresh();
    }

    void session.start(async (current) => {
      // ZXing se descarga solamente cuando se inicia la cámara.
      const { BrowserQRCodeReader } = await import("@zxing/browser");

      // La sesión pudo cancelarse mientras se descargaba ZXing.
      if (!current()) return () => {};

      const stream = await navigator.mediaDevices.getUserMedia(
        cameraConstraints(cameraDeviceId),
      );

      // Si se canceló durante la solicitud de cámara, liberar el stream.
      if (!current()) {
        stream.getTracks().forEach((track) => track.stop());
        return () => {};
      }

      const track = stream.getVideoTracks()[0];
      let controls: IScannerControls | undefined;

      const ended = () => {
        if (!current()) return;
        session.stop();
        fail(new Error("Cámara desconectada"));
      };

      const close = () => {
        track?.removeEventListener("ended", ended);

        try {
          controls?.stop();
        } finally {
          stream.getTracks().forEach((t) => t.stop());

          if (video.srcObject === stream) {
            video.srcObject = null;
          }
        }
      };

      if (!current()) return close;

      try {
        const reader = new BrowserQRCodeReader(undefined, {
          delayBetweenScanAttempts: 120,
          delayBetweenScanSuccess: 500,
        });

        controls = await reader.decodeFromStream(stream, video, (result) => {
          if (!current() || !result || disabledRef.current) return;

          const value = result.getText().trim();
          const now = Date.now();
          const last = lastScanRef.current;

          if (!value || (last.value === value && now - last.timestamp < 4000))
            return;

          lastScanRef.current = { value, timestamp: now };
          void onScanRef.current(value);
        });

        if (!current()) return close;

        if (!track || track.readyState === "ended") {
          throw new Error("Sin video");
        }

        track.addEventListener("ended", ended);

        previous.current = cameraDeviceId;

        setState({
          id: cameraDeviceId,
          label: track.label || "Cámara activa",
        });

        void refresh();

        return close;
      } catch (error) {
        close();
        throw error;
      }
    }, fail);

    return session.stop;
  }, [cameraDeviceId, running, session, refresh, changeDevice]);

  function startCamera() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Usa un navegador compatible en HTTPS o localhost.");
      return;
    }

    void prepareKioskAudio().catch(() => undefined);
    setErrorMessage("");
    setRunning(true);
  }

  function stopCamera() {
    session.stop();
    previous.current = undefined;
    setState(null);
    setRunning(false);
    setErrorMessage("");
  }

  const cameraState = !running
    ? errorMessage
      ? "error"
      : "idle"
    : state?.id === cameraDeviceId
      ? "active"
      : "starting";

  return (
    <div className="space-y-4">
      <div className="relative aspect-4/3 overflow-hidden rounded-3xl bg-black">
        <video
          ref={videoRef}
          muted
          playsInline
          className="size-full object-cover"
        />

        {/* Scan frame */}

        {cameraState === "active" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative aspect-square w-[58%] max-w-80 rounded-3xl border-2 border-white/80">
              <span className="absolute left-0 top-0 size-8 -translate-x-0.5 -translate-y-0.5 border-l-4 border-t-4 border-white" />
              <span className="absolute right-0 top-0 size-8 translate-x-0.5 -translate-y-0.5 border-r-4 border-t-4 border-white" />
              <span className="absolute bottom-0 left-0 size-8 -translate-x-0.5 translate-y-0.5 border-b-4 border-l-4 border-white" />
              <span className="absolute bottom-0 right-0 size-8 translate-x-0.5 translate-y-0.5 border-b-4 border-r-4 border-white" />
              <div className="absolute left-[10%] right-[10%] top-1/2 h-0.5 bg-white/80" />
            </div>
          </div>
        )}

        {/* Idle */}

        {cameraState === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/95 p-6 text-center">
            <Camera className="size-14 text-muted-foreground" />

            <div>
              <p className="text-lg font-semibold">Cámara desactivada</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Activa la cámara para comenzar a registrar asistencias.
              </p>
            </div>

            <Button type="button" size="lg" onClick={startCamera}>
              <Camera className="size-5" />
              Activar cámara
            </Button>
          </div>
        )}

        {/* Starting */}

        {cameraState === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/90">
            <LoaderCircle className="size-10 animate-spin" />

            <p className="font-medium">
              {state ? "Cambiando cámara…" : "Iniciando cámara…"}
            </p>

            <Button type="button" variant="outline" onClick={stopCamera}>
              Cancelar
            </Button>
          </div>
        )}

        {/* Error */}

        {cameraState === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/95 p-6">
            <CameraOff className="size-12" />

            <Button type="button" onClick={startCamera}>
              Reintentar
            </Button>
          </div>
        )}

        {/* Busy */}

        {cameraState === "active" && disabled && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <div className="flex items-center gap-2 rounded-full bg-background px-5 py-3 font-medium shadow-lg">
              {processing && <LoaderCircle className="size-5 animate-spin" />}
              {processing ? "Verificando asistencia…" : "Lectura en pausa"}
            </div>
          </div>
        )}
      </div>

      {/* State */}

      {cameraState === "active" && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <ScanLine className="size-4" />
            <span className="min-w-0 wrap-break-word">{state?.label}</span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={stopCamera}
          >
            <CameraOff className="size-4" />
            Detener
          </Button>
        </div>
      )}

      {cameraState === "error" && errorMessage && (
        <Alert variant="destructive">
          <CameraOff className="size-4" />
          <AlertTitle>Cámara no disponible</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

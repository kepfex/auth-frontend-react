type Stop = () => void;
type Open = (current: () => boolean) => Promise<Stop>;

// Un inicio de getUserMedia puede seguir pendiente cuando se elige otra cámara.
// Solo el último pedido puede publicar lecturas y todos usan el mismo elemento de video.
export function cameraSession() {
  let revision = 0;
  let release: Stop | undefined;
  let queue = Promise.resolve();

  function stop() {
    revision++;
    const previous = release;
    release = undefined;
    previous?.();
  }

  function start(open: Open, failed: (error: unknown) => void) {
    stop();
    const id = revision;
    const current = () => revision === id;
    queue = queue.then(async () => {
      if (!current()) return;
      try {
        const close = await open(current);
        if (current()) release = close;
        else close();
      } catch (error) {
        if (current()) failed(error);
      }
    });
    return queue;
  }

  return { start, stop };
}

export function cameraConstraints(id: string | null): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: "environment" } }),
      width: { ideal: 1280 }, height: { ideal: 720 },
    },
  };
}

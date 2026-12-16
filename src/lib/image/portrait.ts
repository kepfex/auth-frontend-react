export const WIDTH = 400;
export const HEIGHT = 600;
export const MAX_BYTES = 10 * 1024 * 1024;

type Dimensions = { width: number; height: number };
export type Frame = { x: number; y: number; zoom: number; turns: number };
export const initialFrame: Frame = { x: 0, y: 0, zoom: 1, turns: 0 };
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export function layout(image: Dimensions, frame: Frame) {
  const zoom = Math.min(4, Math.max(1, frame.zoom));
  const turns = ((frame.turns % 4) + 4) % 4;
  const w = turns % 2 ? image.height : image.width;
  const h = turns % 2 ? image.width : image.height;
  const scale = Math.max(WIDTH / w, HEIGHT / h) * zoom;
  const x = clamp(frame.x, Math.max(0, (w * scale - WIDTH) / 2));
  const y = clamp(frame.y, Math.max(0, (h * scale - HEIGHT) / 2));
  return { scale, frame: { x, y, turns, zoom } };
}

export function zoomAtCenter(image: Dimensions, frame: Frame, value: number) {
  const zoom = Math.min(4, Math.max(1, value));
  const ratio = zoom / frame.zoom;
  return layout(image, { ...frame, x: frame.x * ratio, y: frame.y * ratio, zoom }).frame;
}

export function rotate(image: Dimensions, frame: Frame, direction: 1 | -1) {
  const turns = frame.turns + direction;
  const ratio = layout(image, { ...frame, turns }).scale / layout(image, frame).scale;
  return layout(image, {
    ...frame, turns, x: -frame.y * direction * ratio, y: frame.x * direction * ratio,
  }).frame;
}

export function drawPortrait(canvas: HTMLCanvasElement, source: ImageBitmap, frame: Frame) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar la fotografía en este navegador.");
  const crop = layout(source, frame);
  ctx.save();
  try {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.translate(WIDTH / 2 + crop.frame.x, HEIGHT / 2 + crop.frame.y);
    ctx.rotate(crop.frame.turns * Math.PI / 2);
    ctx.scale(crop.scale, crop.scale);
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
  } finally {
    ctx.restore();
  }
}

export async function loadPortrait(file: File) {
  if (!file.size || file.size > MAX_BYTES)
    throw new Error("Elige una fotografía de hasta 10 MB que no esté vacía.");
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const jpg = [255, 216, 255].every((v, i) => header[i] === v);
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => header[i] === v);
  if (!jpg && !png) throw new Error("Selecciona una fotografía JPG o PNG.");
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("No se pudo abrir la imagen. Prueba con otra fotografía.");
  });
  if (image.width * image.height > 24_000_000 || Math.min(image.width, image.height) < 80 || Math.max(image.width, image.height) < 120) {
    image.close();
    throw new Error("Elige una imagen de al menos 80 × 120 px y hasta 24 megapíxeles.");
  }
  return image;
}

export async function encodePortrait(canvas: HTMLCanvasElement) {
  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob?.type === "image/jpeg" && blob.size && blob.size <= 2 * 1024 * 1024) resolve(blob);
      else reject(new Error("No se pudo generar un JPEG válido de hasta 2 MB."));
    }, "image/jpeg", 0.9);
  });
  return new File([jpeg], "fotografia.jpg", { type: jpeg.type });
}

export function fileSize(bytes: number) {
  const mb = bytes >= 1024 ** 2;
  const amount = bytes / (mb ? 1024 ** 2 : 1024);
  return amount.toLocaleString("es-PE", { maximumFractionDigits: 1 }) + (mb ? " MB" : " KB");
}

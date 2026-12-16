export type InstitutionLogo = {
  dataUrl: string;
  format: "PNG" | "JPEG";
  width: number;
  height: number;
};

export function logoDimensions(width: number, height: number) {
  if (width < 1 || height < 1 || width * height > 24_000_000)
    throw new Error("Elige una imagen válida de hasta 24 megapíxeles.");
  const scale = Math.min(1, 512 / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function readLogo(blob: Blob): Promise<InstitutionLogo> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(blob);
  });
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return {
    dataUrl, format: blob.type === "image/png" ? "PNG" : "JPEG",
    width: image.naturalWidth, height: image.naturalHeight,
  };
}

export async function prepareLogo(file: File) {
  if (!["image/png", "image/jpeg"].includes(file.type) || !file.size)
    throw new Error("Selecciona una imagen PNG o JPEG válida.");
  if (file.size > 5 * 1024 ** 2) throw new Error("La imagen supera los 5 MB.");
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("No se pudo abrir la imagen. Prueba con otro PNG o JPEG.");
  });
  try {
    const { width, height } = logoDimensions(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo preparar la insignia.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(value => value ? resolve(value) : reject(new Error("No se pudo procesar la imagen.")), file.type, 0.9);
    });
    return { blob, preview: await readLogo(blob) };
  } finally {
    image.close();
  }
}

import { photoPath, photoProblem } from "../utils/student-photo";
import { isAxiosError } from "axios";
import { apiClient } from "@/api/client";
import type { PhotoInfo, PhotoSize } from "../types/student-photo.types";

export async function fetchPhoto(id: number, size: PhotoSize, version: string, signal: AbortSignal) {
  const { data } = await apiClient.get<Blob>(photoPath(id, size), {
    params: { v: version }, responseType: "blob", signal,
  });
  if (!data.size || data.type !== "image/jpeg") throw new Error("Imagen no disponible.");
  return data;
}

export async function changePhoto(id: number, photo: File | null): Promise<PhotoInfo> {
  const path = photoPath(id);
  try {
    if (!photo) return (await apiClient.delete<{data: PhotoInfo}>(path)).data.data;
    const body = new FormData();
    body.append("photo", photo, "fotografia.jpg");
    const { data } = await apiClient.post<{data: PhotoInfo}>(path, body, {
      headers: { "Content-Type": "multipart/form-data" }, timeout: 30000,
    });
    return data.data;
  } catch (e) {
    const res = isAxiosError(e) ? e.response : undefined;
    throw new Error(photoProblem(res?.status, res?.data?.message, res?.data?.errors?.photo?.[0]), { cause: e });
  }
}

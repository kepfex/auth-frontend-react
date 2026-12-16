import { apiClient } from "@/api/client";
import type { InstitutionSetting } from "../types/institution.types";
import { readLogo } from "../lib/logo";

const path = "/institution-settings/logo";
type Result = { data: InstitutionSetting };

export async function getLogo(version: string) {
  const { data } = await apiClient.get<Blob>(path, { params: { v: version }, responseType: "blob" });
  return readLogo(data);
}

export async function changeLogo(blob: Blob | null) {
  if (!blob) return (await apiClient.delete<Result>(path)).data.data;
  const form = new FormData();
  form.append("logo", blob, blob.type === "image/png" ? "logo.png" : "logo.jpg");
  const { data } = await apiClient.post<Result>(path, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.data;
}

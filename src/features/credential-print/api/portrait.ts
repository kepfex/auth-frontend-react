import { queryOptions } from "@tanstack/react-query";
import { fetchPhoto } from "@/features/students/api/student-photo.api";
import type { CredentialStudent } from "../types/credential-print.types";

export function portraitQuery(student: CredentialStudent, viewer?: string | number) {
  const { student_id: id, photo_version: version } = student;
  return queryOptions({
    queryKey: ["credential-portrait", viewer, id, version],
    enabled: !!viewer && !!student.has_photo && !!version,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!viewer || !version) throw new Error("Actualiza la selección.");
      const blob = await fetchPhoto(id, "portrait", version, signal);
      const image = new Image();
      const url = URL.createObjectURL(blob);
      try {
        image.src = url;
        await image.decode();
        if (image.naturalWidth * 3 !== image.naturalHeight * 2) {
          throw new Error("Formato de retrato incorrecto.");
        }
        return blob;
      } finally {
        URL.revokeObjectURL(url);
      }
    },
  });
}

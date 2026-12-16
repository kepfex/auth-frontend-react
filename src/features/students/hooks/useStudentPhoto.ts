import { withPhoto } from "../utils/student-photo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { changePhoto, fetchPhoto } from "../api/student-photo.api";
import type { PhotoSize } from "../types/student-photo.types";
import type { Student } from "../types/student.types";
import { STUDENT_KEYS } from "./useStudents";

export function useStudentPhoto(student: Student, size: PhotoSize) {
  const viewer = useAuthStore(state => state.user?.id);
  const version = student.photo_version;
  return useQuery({
    queryKey: ["student-photo", viewer, student.id, size, version],
    queryFn: ({signal}) => fetchPhoto(student.id, size, version!, signal),
    enabled: !!viewer && !!student.has_photo && !!version,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
  });
}

export function useChangeStudentPhoto(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File | null) => changePhoto(id, file),
    onSuccess: async info => {
      const key = STUDENT_KEYS.detail(id);
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Student>(key, student => withPhoto(student, info));
      for (const queryKey of [STUDENT_KEYS.lists(), ["enrollments"], ["credential-print"]]) {
        void client.invalidateQueries({ queryKey });
      }
    },
  });
}

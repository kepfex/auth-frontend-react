import { useCallback } from "react";
import { Loader2, RefreshCw, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useStudentPhoto } from "../../hooks/useStudentPhoto";
import { STUDENT_KEYS } from "../../hooks/useStudents";
import type { Student } from "../../types/student.types";

function PhotoImage({ blob }: { blob: Blob }) {
  const attach = useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    const url = URL.createObjectURL(blob);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return <img ref={attach} className="size-full object-cover" alt="Fotografía del estudiante" />;
}

export function StudentPhoto({ student, small = false, draft }: {
  student: Student; small?: boolean; draft?: File | null;
}) {
  const client = useQueryClient();
  const photo = useStudentPhoto(student, small ? "thumbnail" : "portrait");
  const image = draft || photo.data;
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden border bg-muted text-muted-foreground ${small
      ? "size-14 rounded-full" : "aspect-[2/3] w-24 rounded-lg sm:w-28"}`}>
      {image ? <PhotoImage blob={image} /> : photo.isLoading
        ? <Loader2 aria-label="Cargando fotografía" className="size-5 animate-spin" />
        : photo.isError && !small
          ? <button type="button" className="grid justify-items-center gap-2 p-2 text-xs" onClick={() => {
            void client.invalidateQueries({ queryKey: STUDENT_KEYS.detail(student.id) });
            void photo.refetch();
          }}><RefreshCw className="size-5" />Reintentar</button>
          : <UserRound className={small ? "size-6" : "size-10"} aria-label="Sin imagen disponible" />}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { CameraOff } from "lucide-react";
import type { Student } from "../../types/student.types";
import { StudentPhoto } from "./StudentPhoto";

export function StudentThumbnail({ student }: { student: Student }) {
  const target = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const element = target.current;
    if (!element || !student.has_photo || visible) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [student.has_photo, visible]);

  if (student.has_photo && visible) return <StudentPhoto student={student} compact />;

  return (
    <span ref={target} title={student.has_photo ? undefined : "Sin fotografía"}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed bg-muted/60 text-muted-foreground">
      {!student.has_photo && <><CameraOff className="size-4" /><span className="sr-only">Sin fotografía</span></>}
    </span>
  );
}

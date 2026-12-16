import { EMBLEM_MM, PHOTO, fitLogo, type CredentialIdentity } from "./credentialIdentity.ts";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";

import type {
  ClassroomCredentialData,
  CredentialStudent,
} from "../types/credential-print.types";

import { CARDS_PER_PAGE, isCredentialEligible } from "./credentialPrint.ts";

// Medidas físicas en milímetros
const CARD_WIDTH = 85.6;
const CARD_HEIGHT = 54;

const MARGIN_X = 10;
const MARGIN_Y = 10;

const GAP_X = 5;
const GAP_Y = 5;

const CARDS_PER_ROW = 2;


interface GenerateCredentialsPdfOptions {
  loadPortrait: (student: CredentialStudent) => Promise<Blob>;
  onProgress?: (completed: number) => void;
  identity: CredentialIdentity;
  data: ClassroomCredentialData;
  students: CredentialStudent[];
  academicYearName: string;
}

function drawStudentPhotoPlaceholder(pdf: jsPDF, x: number, y: number): void {
  pdf.setFillColor(241, 245, 249);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(x, y, PHOTO.width, PHOTO.height, 1, 1, "FD");

  // Silueta predeterminada.
  pdf.setFillColor(148, 163, 184);

  // Cabeza
  pdf.circle(x + 9.5, y + 9, 4, "F");

  // Hombros / cuerpo
  pdf.ellipse(x + 9.5, y + 21, 7, 6, "F");
}

function drawCredential(
  pdf: jsPDF,
  student: CredentialStudent,
  data: ClassroomCredentialData,
  identity: CredentialIdentity,
  year: string,
  qrImage: string,
  portrait: Uint8Array | null,
  x: number,
  y: number,
): void {
  // Fondo y borde.
  pdf.setFillColor(255, 255, 255);
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(x, y, CARD_WIDTH, CARD_HEIGHT, "FD");

  // Encabezado institucional.
  pdf.setFillColor(22, 60, 112);
  pdf.rect(x, y, CARD_WIDTH, 12, "F");

  const center = x + 2.5 + EMBLEM_MM / 2;
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  if (identity.logo) {
    const { width, height } = fitLogo(identity.logo);
    pdf.addImage(identity.logo.dataUrl, identity.logo.format,
      center - width / 2, y + 6 - height / 2, width, height, "institution-logo");
  } else {
    pdf.setDrawColor(255, 255, 255);
    pdf.setLineWidth(0.25);
    pdf.circle(center, y + 6, EMBLEM_MM / 2, "S");
    pdf.setFontSize(7);
    pdf.text(identity.initials, center, y + 6.8, { align: "center" });
  }

  const twoLines = identity.lines.length === 2;
  pdf.setFontSize(identity.fontSize);
  pdf.text(identity.lines, x + 13.5, y + (twoLines ? 3.6 : 5.6), { lineHeightFactor: 1.1 });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.5);
  pdf.text(`CREDENCIAL ESCOLAR · ${year}`, x + 13.5, y + (twoLines ? 9.9 : 9));

  if (portrait) {
    pdf.addImage(portrait, "JPEG", x + 3, y + 15, PHOTO.width, PHOTO.height, "portrait-" + student.student_id);
  } else {
    drawStudentPhotoPlaceholder(pdf, x + 3, y + 15);
  }

  // Información del estudiante.
  const textX = x + 25;
  const textWidth = 32;

  pdf.setTextColor(100, 116, 139);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6);
  pdf.text("ESTUDIANTE", textX, y + 18);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.4);

  const nameLines = pdf
    .splitTextToSize(student.full_name.toUpperCase(), textWidth)
    .slice(0, 3) as string[];

  pdf.text(nameLines, textX, y + 22, {
    lineHeightFactor: 1.15,
  });

  pdf.setTextColor(100, 116, 139);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6);
  pdf.text("GRADO Y SECCIÓN", textX, y + 34);

  pdf.setTextColor(30, 41, 59);
  pdf.setFontSize(7);

  const classroomText = `${data.grade} ${data.section} · ${data.level}`;

  const classroomLines = pdf
    .splitTextToSize(classroomText, textWidth)
    .slice(0, 2) as string[];

  pdf.text(classroomLines, textX, y + 38, {
    lineHeightFactor: 1.1,
  });

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(6.5);
  pdf.text(student.student_code, textX, y + 44);

  // QR generado a partir del UUID almacenado en Laravel.
  pdf.addImage(qrImage, "PNG", x + 60, y + 17, 23, 23, "qr-" + student.student_id);

  // Pie de tarjeta.
  pdf.setFillColor(241, 245, 249);
  pdf.rect(x, y + CARD_HEIGHT - 5, CARD_WIDTH, 5, "F");

  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(6);
  pdf.text(
    "IDENTIFICACIÓN ESCOLAR - CONTROL DE ASISTENCIA",
    x + CARD_WIDTH / 2,
    y + CARD_HEIGHT - 1.8,
    { align: "center" },
  );
}

export async function buildCredentialsPdf({
  loadPortrait,
  onProgress,
  identity,
  data,
  students,
  academicYearName,
}: GenerateCredentialsPdfOptions) {
  if (students.length === 0) {
    throw new Error("No hay estudiantes seleccionados.");
  }

  // Segunda protección: nunca generar tarjetas sin QR activo.
  if (!students.every(isCredentialEligible)) {
    throw new Error("La selección contiene estudiantes sin QR habilitado.");
  }

  if (!data.grade || !data.section || !data.level || !academicYearName) {
    throw new Error("Faltan datos académicos para el PDF.");
  }

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Mantener el orden de selección aunque las fotografías lleguen en otro orden.
  const batchSize = 4;
  for (let start = 0; start < students.length; start += batchSize) {
    const batch = students.slice(start, start + batchSize);
    const cards = await Promise.all(batch.map(async student => {
      let portrait = null;
      if (student.has_photo) {
        try {
          if (!student.photo_version) throw new Error("Falta la versión.");
          const blob = await loadPortrait(student);
          portrait = new Uint8Array(await blob.arrayBuffer());
        } catch {
          throw new Error("No se pudo cargar la foto de " + student.student_code +
            ". Reintenta o vuelve a preparar la vista previa.");
        }
      }
      const qr = await QRCode.toDataURL(student.qr!.uuid, {
        errorCorrectionLevel: "M", width: 320, margin: 2,
        color: { dark: "#000000", light: "#FFFFFF" },
      });
      return { student, portrait, qr };
    }));

    cards.forEach(({ student, portrait, qr }, offset) => {
      const index = start + offset;
      const position = index % CARDS_PER_PAGE;
      if (index && !position) pdf.addPage();
      const x = MARGIN_X + (position % CARDS_PER_ROW) * (CARD_WIDTH + GAP_X);
      const y = MARGIN_Y + Math.floor(position / CARDS_PER_ROW) * (CARD_HEIGHT + GAP_Y);
      drawCredential(pdf, student, data, identity, academicYearName, qr, portrait, x, y);
    });
    onProgress?.(start + cards.length);
  }
  return pdf;
}

export async function generateCredentialsPdf(options: GenerateCredentialsPdfOptions) {
  const pdf = await buildCredentialsPdf(options);
  const { data, academicYearName } = options;
  const safeYear = academicYearName.replace(/[^a-zA-Z0-9_-]/g, "_");

  const filename = `credenciales_${safeYear}_aula_${data.grade_section_id}.pdf`;

  pdf.save(filename);
}

import { jsPDF } from "jspdf";
import type { InstitutionSetting } from "../../institution/types/institution.types";

import type { InstitutionLogo } from "../../institution/lib/logo";

type Institution = Pick<InstitutionSetting, "name" | "abbreviation" | "logo_version">;
export type CredentialLogo = InstitutionLogo;

export const PHOTO = { width: 19, height: 28.5 };
export const EMBLEM_MM = 9;

export function fitLogo(logo: CredentialLogo) {
  const scale = EMBLEM_MM / Math.max(logo.width, logo.height);
  return { width: logo.width * scale, height: logo.height * scale };
}

export function createIdentity(institution?: Institution | null, logo?: CredentialLogo) {
  const name = institution?.name?.trim().replace(/\s+/g, " ").toUpperCase();
  const short = institution?.abbreviation?.trim().toUpperCase() ?? "";
  if (!name) return null;

  const logoVersion = institution?.logo_version ?? null;
  const letters = short.replace(/-/g, "");
  const initials = letters && letters.length <= 3
    ? letters
    : name.split(" ").map(word => word[0]).join("").slice(0, 3);

  // Medir una sola vez con la misma fuente y unidad que se usan al imprimir.
  const doc = new jsPDF({ unit: "mm" });
  doc.setFont("helvetica", "bold");
  const maxWidth = 67;
  for (const text of [name, short].filter(Boolean)) {
    for (const fontSize of [10, 9, 8, 7]) {
      doc.setFontSize(fontSize);
      if (doc.getTextWidth(text) <= maxWidth) {
        return { name, short, initials, logo, logoVersion, lines: [text], fontSize };
      }
    }
    for (const fontSize of [8, 7]) {
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      if (lines.length <= 2 && lines.every(line => doc.getTextWidth(line) <= maxWidth + 0.1)) {
        return { name, short, initials, logo, logoVersion, lines, fontSize };
      }
    }
  }
  return null;
}

export type CredentialIdentity = NonNullable<ReturnType<typeof createIdentity>>;

export function matchesIdentity(previous: CredentialIdentity, current: Institution | null) {
  return previous.name === current?.name?.trim().replace(/\s+/g, " ").toUpperCase()
    && previous.short === current.abbreviation.trim().toUpperCase()
    && previous.logoVersion === (current.logo_version ?? null);
}

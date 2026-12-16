export function enrollmentPhotoLink(id: number, hasPhoto: boolean | undefined, canView: boolean, canEdit: boolean) {
  if (!canView) return undefined;
  const base = "/admin/students/" + id + "?tab=information";
  return hasPhoto === false && canEdit ? base + "&photo=1" : base;
}

export function enrollmentReturnPath(search: unknown) {
  if (typeof search !== "string") return undefined;
  const params = new URLSearchParams(search);
  const result = new URLSearchParams();
  for (const key of ["grade", "classroom", "search", "status", "photo", "page"]) {
    const value = params.get(key);
    if (value) result.set(key, value);
  }
  return "/admin/enrollments" + (result.size ? "?" + result.toString() : "");
}

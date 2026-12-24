
export function requireLoaded(doc, fields) {
  if (
    doc === null ||
    typeof doc !== "object" ||
    Array.isArray(doc) ||
    (Object.getPrototypeOf(doc) !== Object.prototype &&
      Object.getPrototypeOf(doc) !== null) ||
    !Array.isArray(fields) ||
    fields.length === 0 ||
    !fields.every((field) => typeof field === "string")
  ) {
    return { status: "invalid", missing: [] };
  }

  const missing = fields.filter(
    (field) => !Object.hasOwn(doc, field)
  );

  return missing.length === 0
    ? { status: "ok", missing: [] }
    : { status: "incomplete", missing };
}

// Soft-deleted rows still occupy their unique slug, code or number.
// Renaming the deleted row to this value frees the original for reuse.
export function retiredValue(value: string): string {
  return `${value.slice(0, 120)}~deleted~${Date.now()}`;
}

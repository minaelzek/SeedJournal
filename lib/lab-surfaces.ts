/**
 * Diagnostic tree labs stay available in local development and founder still-packs.
 * Production builds must not ship these routes as public product surfaces.
 */
export function labSurfacesEnabled(): boolean {
  if (process.env.SEED_JOURNAL_LAB === "1") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * Diagnostic tree labs stay available in local development and founder still-packs.
 * Production builds must not ship these routes as public product surfaces.
 */
export function labSurfacesEnabled(): boolean {
  if (process.env.SEED_JOURNAL_LAB === "1") return true;
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.NODE_ENV === "development") return true;
  const viteEnv = (import.meta as { env?: { PROD?: boolean; DEV?: boolean } })
    .env;
  if (viteEnv?.PROD === true) return false;
  if (viteEnv?.DEV === true) return true;
  return false;
}

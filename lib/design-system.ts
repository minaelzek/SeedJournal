/**
 * The living design-system catalogue is a development surface.
 * Production builds must not expose it, even when founder labs are opted in.
 */
export function designSystemEnabled(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.NODE_ENV === "development") return true;
  const viteEnv = (import.meta as { env?: { PROD?: boolean; DEV?: boolean } })
    .env;
  if (viteEnv?.PROD === true) return false;
  if (viteEnv?.DEV === true) return true;
  return false;
}

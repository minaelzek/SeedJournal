import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import { DatabaseUnavailableError } from "./errors";
import * as schema from "./schema";

export { DatabaseUnavailableError, isDatabaseFailure } from "./errors";

export function getDb() {
  const workerEnv = env as unknown as { DB?: D1Database };
  if (!workerEnv.DB) {
    throw new DatabaseUnavailableError(
      "Cloudflare D1 binding `DB` is unavailable. Attach the seedjournal database in wrangler.toml before using the database.",
    );
  }

  return drizzle(workerEnv.DB, { schema });
}

export function getD1() {
  const workerEnv = env as unknown as { DB?: D1Database };
  if (!workerEnv.DB) {
    throw new DatabaseUnavailableError(
      "Cloudflare D1 binding `DB` is unavailable.",
    );
  }
  return workerEnv.DB;
}

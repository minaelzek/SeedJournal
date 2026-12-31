export class DatabaseUnavailableError extends Error {
  readonly code = "database_unavailable";

  constructor(message = "The journal database is unavailable.") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export function isDatabaseFailure(error: unknown): boolean {
  if (error instanceof DatabaseUnavailableError) return true;
  if (!(error instanceof Error)) return false;
  const name = error.name.toLowerCase();
  const message = error.message.toLowerCase();
  return (
    name.includes("d1") ||
    message.includes("d1_") ||
    message.includes("d1 error") ||
    message.includes("sqlite") ||
    message.includes("database is unavailable") ||
    message.includes("binding `db`")
  );
}

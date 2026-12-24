export const LOCK_SIGNOUT_WARNING =
  "Your journal is locked on this screen, but server sign-out did not finish. Sign out again when back online.";

export const LOCK_SIGNOUT_WARNING_KEY = "seed-journal:lock-signout-warning";

export async function completeInactivityLock(input: {
  signOut: () => Promise<boolean>;
  clearPlaintext: () => void;
  rememberWarning: (message: string) => void;
}): Promise<void> {
  let signedOut = false;
  try {
    signedOut = await input.signOut();
  } catch {
    signedOut = false;
  }
  if (!signedOut) input.rememberWarning(LOCK_SIGNOUT_WARNING);
  input.clearPlaintext();
}

export function rememberLockSignOutWarning(
  message: string,
  storage: Pick<Storage, "setItem"> | null = typeof sessionStorage === "undefined"
    ? null
    : sessionStorage,
): void {
  try {
    storage?.setItem(LOCK_SIGNOUT_WARNING_KEY, message);
  } catch {
    // Private mode — the welcome screen still opens locked.
  }
}

export function consumeLockSignOutWarning(
  storage: Pick<Storage, "getItem" | "removeItem"> | null = typeof sessionStorage ===
  "undefined"
    ? null
    : sessionStorage,
): string | null {
  try {
    const message = storage?.getItem(LOCK_SIGNOUT_WARNING_KEY) ?? null;
    storage?.removeItem(LOCK_SIGNOUT_WARNING_KEY);
    return message;
  } catch {
    return null;
  }
}

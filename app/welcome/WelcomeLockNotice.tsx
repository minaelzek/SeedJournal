"use client";

import { useEffect, useState } from "react";
import { consumeLockSignOutWarning } from "@/features/app/lockJournal";

export function WelcomeLockNotice() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setMessage(consumeLockSignOutWarning());
  }, []);

  if (!message) return null;
  return (
    <p className="sj-welcome__lock-notice" role="alert">
      {message}
    </p>
  );
}

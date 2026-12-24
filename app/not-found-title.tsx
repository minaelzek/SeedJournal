"use client";

import { useEffect } from "react";

export function NotFoundTitle() {
  useEffect(() => {
    document.title = "Page not found · Seed Journal";
  }, []);
  return null;
}

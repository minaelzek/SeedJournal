import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { labSurfacesEnabled } from "@/lib/lab-surfaces";

export const metadata: Metadata = {
  title: "Living Sakura lab",
  description:
    "Internal Living Sakura study surface for Seed Journal. Not part of the private journal.",
  robots: { index: false, follow: false },
};

export default async function LivingSakuraStudyPage() {
  if (!labSurfacesEnabled()) notFound();
  const { LivingSakuraLab } = await import(
    "@/features/garden/living-sakura/LivingSakuraLab"
  );
  return <LivingSakuraLab />;
}

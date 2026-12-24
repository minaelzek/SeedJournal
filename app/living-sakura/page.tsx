import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LivingSakuraLab } from "@/features/garden/living-sakura/LivingSakuraLab";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";

export const metadata: Metadata = {
  title: "Living Sakura lab",
  description:
    "Internal Living Sakura study surface for Seed Journal. Not part of the private journal.",
  robots: { index: false, follow: false },
};

export default function LivingSakuraStudyPage() {
  if (!labSurfacesEnabled()) notFound();
  return <LivingSakuraLab />;
}

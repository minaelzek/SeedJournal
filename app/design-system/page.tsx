import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { designSystemEnabled } from "@/lib/design-system";
import { DesignSystemCatalog } from "./DesignSystemCatalog";

export const metadata: Metadata = {
  title: "Design system",
  description: "Internal Seed Journal design-system catalogue.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (!designSystemEnabled()) notFound();
  return <DesignSystemCatalog />;
}

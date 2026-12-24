import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";
import { GrowthSakuraAudit } from "./GrowthSakuraAudit";

export const metadata: Metadata = {
  title: "Growth topology lab",
  robots: { index: false, follow: false },
};

export default function Img2ThreeGrowthLabPage() {
  if (!labSurfacesEnabled()) notFound();
  return <GrowthSakuraAudit />;
}

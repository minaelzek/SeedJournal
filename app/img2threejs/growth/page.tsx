import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";

export const metadata: Metadata = {
  title: "Growth topology lab",
  robots: { index: false, follow: false },
};

export default async function Img2ThreeGrowthLabPage() {
  if (!labSurfacesEnabled()) notFound();
  const { GrowthSakuraAudit } = await import(
    "@/app/img2threejs/growth/GrowthSakuraAudit"
  );
  return <GrowthSakuraAudit />;
}

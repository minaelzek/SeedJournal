import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";

export const metadata: Metadata = {
  title: "Sakura reconstruction lab",
  robots: { index: false, follow: false },
};

export default async function Img2ThreeLabPage() {
  if (!labSurfacesEnabled()) notFound();
  const { SakuraReconstructionPreview } = await import(
    "@/app/img2threejs/SakuraReconstructionPreview"
  );
  return <SakuraReconstructionPreview />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";
import { SakuraReconstructionPreview } from "./SakuraReconstructionPreview";

export const metadata: Metadata = {
  title: "Sakura reconstruction lab",
  robots: { index: false, follow: false },
};

export default function Img2ThreeLabPage() {
  if (!labSurfacesEnabled()) notFound();
  return <SakuraReconstructionPreview />;
}

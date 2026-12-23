import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";
import { Img2ThreeProductPreview } from "./Img2ThreeProductPreview";

export const metadata: Metadata = {
  title: "Integrated renderer lab",
  robots: { index: false, follow: false },
};

export default function Img2ThreeProductLabPage() {
  if (!labSurfacesEnabled()) notFound();
  return <Img2ThreeProductPreview />;
}

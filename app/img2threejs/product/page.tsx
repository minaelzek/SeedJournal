import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { labSurfacesEnabled } from "@/lib/lab-surfaces";

export const metadata: Metadata = {
  title: "Integrated renderer lab",
  robots: { index: false, follow: false },
};

export default async function Img2ThreeProductLabPage() {
  if (!labSurfacesEnabled()) notFound();
  const { Img2ThreeProductPreview } = await import(
    "@/app/img2threejs/product/Img2ThreeProductPreview"
  );
  return <Img2ThreeProductPreview />;
}

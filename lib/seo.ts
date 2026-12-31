import type { Metadata } from "next";
import { absolutePublicUrl } from "./site";

const SITE_NAME = "Seed Journal";

export const PUBLIC_DESCRIPTION =
  "A private reflection journal. Write a page, meet a gentle follow-up, and watch a living sakura grow.";

export function publicPageMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: absolutePublicUrl(input.path) },
    robots: { index: true, follow: true },
    openGraph: {
      title: `${input.title} · ${SITE_NAME}`,
      description: input.description,
      url: absolutePublicUrl(input.path),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${input.title} · ${SITE_NAME}`,
      description: input.description,
    },
  };
}

export function privatePageMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: absolutePublicUrl(input.path) },
    robots: { index: false, follow: false, nocache: true },
    openGraph: {
      title: `${input.title} · ${SITE_NAME}`,
      description: input.description,
      url: absolutePublicUrl(input.path),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${input.title} · ${SITE_NAME}`,
      description: input.description,
    },
  };
}

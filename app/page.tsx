import { privatePageMetadata } from "@/lib/seo";
import { ProtectedSeedJournal } from "./protected-seed-journal";

export const dynamic = "force-dynamic";
export const metadata = privatePageMetadata({
  title: "Home",
  description: "Your private sakura garden and today’s reflection.",
  path: "/",
});

export default function HomePage() {
  return <ProtectedSeedJournal initialPath="/" />;
}

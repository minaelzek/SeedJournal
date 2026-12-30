import { privatePageMetadata } from "@/lib/seo";
import { ProtectedSeedJournal } from "../protected-seed-journal";

export const dynamic = "force-dynamic";
export const metadata = privatePageMetadata({
  title: "Journal",
  description: "Search, browse, and reopen the pages you have kept.",
  path: "/journal",
});

export default function JournalPage() {
  return <ProtectedSeedJournal initialPath="/journal" />;
}

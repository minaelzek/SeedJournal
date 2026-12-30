import { privatePageMetadata } from "@/lib/seo";
import { ProtectedSeedJournal } from "../../protected-seed-journal";

export const dynamic = "force-dynamic";
export const metadata = privatePageMetadata({
  title: "New reflection",
  description: "Write a private page and leave it with the sakura.",
  path: "/journal/new",
});

export default function NewJournalPage() {
  return <ProtectedSeedJournal initialPath="/journal/new" />;
}

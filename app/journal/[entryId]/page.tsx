import { privatePageMetadata } from "@/lib/seo";
import { ProtectedSeedJournal } from "../../protected-seed-journal";

export const dynamic = "force-dynamic";
export const metadata = privatePageMetadata({
  title: "Memory",
  description: "Read, edit, or revisit a page from your journal.",
  path: "/journal",
});

export default async function EntryPage({
  params,
}: {
  params: Promise<{ entryId: string }>;
}) {
  const { entryId } = await params;
  return <ProtectedSeedJournal initialPath={`/journal/${entryId}`} />;
}

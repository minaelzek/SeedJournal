import { privatePageMetadata } from "@/lib/seo";
import { ProtectedSeedJournal } from "../protected-seed-journal";

export const dynamic = "force-dynamic";
export const metadata = privatePageMetadata({
  title: "Settings",
  description: "Care notes, copies, and account controls for your journal.",
  path: "/settings",
});

export default function SettingsPage() {
  return <ProtectedSeedJournal initialPath="/settings" />;
}

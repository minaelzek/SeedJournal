import { redirect } from "next/navigation";
import { SeedJournalApp } from "@/features/app/SeedJournalApp";
import { getRequestPrincipal } from "@/lib/auth/principal";

export async function ProtectedSeedJournal({
  initialPath,
}: {
  initialPath: string;
}) {
  const principal = await getRequestPrincipal();
  if (!principal) {
    redirect("/welcome");
  }

  const displayName =
    principal && principal.kind === "legacy"
      ? (principal.displayName ?? principal.email ?? "Gardener")
      : "Your journal";

  return (
    <SeedJournalApp initialPath={initialPath} displayName={displayName} />
  );
}

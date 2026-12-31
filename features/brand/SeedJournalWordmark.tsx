import { SeedJournalMark, type SeedJournalMarkSize } from "./SeedJournalMark";
import "./seed-journal-wordmark.css";

export interface SeedJournalWordmarkProps {
  size?: SeedJournalMarkSize;
  className?: string;
}

/**
 * Mark + “Seed Journal” lockup with optical alignment. Welcome, privacy,
 * and terms share this so the first impression is one brand, not three.
 */
export function SeedJournalWordmark({
  size = "sm",
  className,
}: SeedJournalWordmarkProps) {
  const classes = ["sj-wordmark-lockup", className].filter(Boolean).join(" ");

  return (
    <span className={classes}>
      <SeedJournalMark size={size} />
      <span className="sj-wordmark-lockup__name">Seed Journal</span>
    </span>
  );
}

/** Canadian English locale for dates, times, and copy-facing formatters. */
export const JOURNAL_LOCALE = "en-CA";

export function formatJournalDate(
  value: Date | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(JOURNAL_LOCALE, options).format(value);
}

export function formatJournalMonth(value: Date | number): string {
  return formatJournalDate(value, { month: "long", year: "numeric" });
}

export function formatJournalLongDate(value: Date | number): string {
  return formatJournalDate(value, { dateStyle: "long" });
}

export function formatJournalShortDate(value: Date | number): string {
  return formatJournalDate(value, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

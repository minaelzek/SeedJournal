import type { DecryptedJournalEntry } from "@/features/journal";
import { monthDayFromLocalDay } from "@/features/growth/onThisDay";

const LOCAL_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;

export interface ArchiveCalendarDay {
  localDay: string;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
  isOnThisDay: boolean;
  entries: DecryptedJournalEntry[];
  hasReturnBud: boolean;
}

export interface ArchiveCalendarMonth {
  year: number;
  month: number;
  label: string;
  weeks: ArchiveCalendarDay[][];
}

export function localDayFromEntry(entry: DecryptedJournalEntry): string {
  if (entry.localDay && LOCAL_DAY_PATTERN.test(entry.localDay)) {
    return entry.localDay;
  }
  const timestamp = entry.completedAt ?? entry.updatedAt ?? entry.createdAt;
  return formatLocalDay(new Date(timestamp));
}

export function formatLocalDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseYearMonth(localDay: string): { year: number; month: number } | null {
  const match = LOCAL_DAY_PATTERN.exec(localDay.trim());
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]) };
}

export function shiftYearMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const date = new Date(year, month - 1 + delta, 1, 12);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function groupEntriesByLocalDay(
  entries: readonly DecryptedJournalEntry[],
): Map<string, DecryptedJournalEntry[]> {
  const grouped = new Map<string, DecryptedJournalEntry[]>();
  for (const entry of entries) {
    const day = localDayFromEntry(entry);
    const bucket = grouped.get(day);
    if (bucket) bucket.push(entry);
    else grouped.set(day, [entry]);
  }
  return grouped;
}

export function returnBudDays(
  entries: readonly DecryptedJournalEntry[],
): Set<string> {
  const days = new Set<string>();
  for (const entry of entries) {
    const bud = entry.payload.returnBud;
    if (bud?.state === "waiting" && LOCAL_DAY_PATTERN.test(bud.dueLocalDay)) {
      days.add(bud.dueLocalDay);
    }
  }
  return days;
}

/**
 * Build a Sunday-start month grid. Adjacent-month days stay visible so the
 * week rows stay complete, but they are marked `inMonth: false`.
 */
export function buildArchiveCalendarMonth(input: {
  year: number;
  month: number;
  entries: readonly DecryptedJournalEntry[];
  todayLocalDay: string;
}): ArchiveCalendarMonth {
  const grouped = groupEntriesByLocalDay(input.entries);
  const buds = returnBudDays(input.entries);
  const todayKey = monthDayFromLocalDay(input.todayLocalDay);
  const first = new Date(input.year, input.month - 1, 1, 12);
  const startOffset = first.getDay();
  const daysInMonth = new Date(input.year, input.month, 0).getDate();
  const cells: ArchiveCalendarDay[] = [];

  for (let index = 0; index < startOffset; index += 1) {
    const date = new Date(input.year, input.month - 1, index - startOffset + 1, 12);
    cells.push(dayCell(date, false, grouped, buds, input.todayLocalDay, todayKey));
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(input.year, input.month - 1, day, 12);
    cells.push(dayCell(date, true, grouped, buds, input.todayLocalDay, todayKey));
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1];
    const [year, month, day] = last.localDay.split("-").map(Number);
    const date = new Date(year, month - 1, day + 1, 12);
    cells.push(dayCell(date, false, grouped, buds, input.todayLocalDay, todayKey));
  }

  const weeks: ArchiveCalendarDay[][] = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  const label = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(first);

  return { year: input.year, month: input.month, label, weeks };
}

function dayCell(
  date: Date,
  inMonth: boolean,
  grouped: Map<string, DecryptedJournalEntry[]>,
  buds: Set<string>,
  todayLocalDay: string,
  todayKey: string | null,
): ArchiveCalendarDay {
  const localDay = formatLocalDay(date);
  const monthDay = monthDayFromLocalDay(localDay);
  return {
    localDay,
    dayOfMonth: date.getDate(),
    inMonth,
    isToday: localDay === todayLocalDay,
    isOnThisDay: Boolean(
      todayKey && monthDay === todayKey && localDay !== todayLocalDay,
    ),
    entries: grouped.get(localDay) ?? [],
    hasReturnBud: buds.has(localDay),
  };
}

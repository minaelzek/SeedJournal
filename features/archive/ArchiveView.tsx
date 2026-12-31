"use client";

import {
  ArrowLeft,
  MagnifyingGlass,
  NotePencil,
  Trash,
  X,
} from "@phosphor-icons/react";
import {
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { PromptCategory } from "@/lib/contracts";
import type { DecryptedJournalEntry } from "@/features/journal";
import { journalMoodLabel } from "@/features/journal/mood";
import {
  buildArchiveCalendarMonth,
  parseYearMonth,
  shiftYearMonth,
} from "./calendar";
import {
  collectArchiveTags,
  entryExcerpt,
  searchEntries,
} from "./search";
import {
  formatJournalLongDate,
  formatJournalShortDate,
} from "@/lib/locale";
import "./archive.css";

const CATEGORIES: ReadonlyArray<{
  value: PromptCategory | "all";
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "moment", label: "Moments" },
  { value: "feeling", label: "Feelings" },
  { value: "relationship", label: "Relationships" },
  { value: "decision", label: "Decisions" },
  { value: "change", label: "Change" },
  { value: "gratitude", label: "Gratitude" },
  { value: "open", label: "Open pages" },
];

export interface ArchiveViewProps {
  entries: readonly DecryptedJournalEntry[];
  onOpenEntry: (entryId: string) => void;
  onNewEntry: () => void;
  onBack?: () => void;
  onDeleteDraft?: (entryId: string) => Promise<void> | void;
}

function todayLocalDayEnCa(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function ArchiveView({
  entries,
  onOpenEntry,
  onNewEntry,
  onBack,
  onDeleteDraft,
}: ArchiveViewProps) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<PromptCategory | "all">("all");
  const [tag, setTag] = useState("");
  const [onThisDay, setOnThisDay] = useState(false);
  const [draftsOnly, setDraftsOnly] = useState(false);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const pages = useMemo(() => [...entries], [entries]);
  const tags = useMemo(() => collectArchiveTags(pages), [pages]);
  const todayLocalDay = useMemo(() => todayLocalDayEnCa(), []);
  const initialMonth = parseYearMonth(todayLocalDay) ?? {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };
  const [visibleMonth, setVisibleMonth] = useState(initialMonth);
  const results = useMemo(() => {
    const found = searchEntries(pages, {
      query: deferredQuery,
      category,
      tag,
      onThisDayLocalDay: onThisDay ? todayLocalDay : undefined,
    });
    return draftsOnly ? found.filter((entry) => !entry.completedAt) : found;
  }, [category, deferredQuery, draftsOnly, onThisDay, pages, tag, todayLocalDay]);
  const searching = Boolean(
    query || category !== "all" || tag || onThisDay || draftsOnly,
  );
  const draftCount = pages.filter((entry) => !entry.completedAt).length;
  const calendar = useMemo(
    () =>
      buildArchiveCalendarMonth({
        year: visibleMonth.year,
        month: visibleMonth.month,
        entries: results,
        todayLocalDay,
      }),
    [results, todayLocalDay, visibleMonth.month, visibleMonth.year],
  );
  const selectedDayEntries = selectedDay
    ? results.filter((entry) => {
        const day =
          entry.localDay ||
          new Intl.DateTimeFormat("en-CA", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(entry.completedAt ?? entry.updatedAt);
        return day === selectedDay;
      })
    : [];

  return (
    <main
      className="sj-archive"
      id="main-content"
      tabIndex={-1}
      aria-label="Journal archive"
    >
      <div className="sj-archive__shell">
        <header className="sj-archive__header">
          <button
            type="button"
            onClick={onBack}
            aria-label="Return to garden"
            className="sj-archive__icon-btn"
          >
            <ArrowLeft aria-hidden size={20} />
          </button>
          <button
            type="button"
            onClick={onNewEntry}
            className="sj-archive__ghost-btn"
          >
            <NotePencil aria-hidden size={18} />
            New reflection
          </button>
        </header>

        <div className="sj-archive__intro">
          <p className="sj-archive__eyebrow">Held with the sakura</p>
          <h1>Journal</h1>
          <p className="sj-archive__lede">
            Every page stays private to your signed-in session. Return when one
            wants another look.
          </p>
        </div>

        <div className="sj-archive__tools">
          <label className="sr-only" htmlFor="archive-search">
            Search your journal
          </label>
          <div className="sj-archive__search">
            <MagnifyingGlass aria-hidden size={19} />
            <input
              id="archive-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your journal"
              autoComplete="off"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="sj-archive__search-clear"
              >
                <X aria-hidden size={17} />
              </button>
            ) : null}
          </div>

          <div className="sj-archive__view-toggle" role="group" aria-label="Archive view">
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className="sj-archive__segment"
            >
              List
            </button>
            <button
              type="button"
              aria-pressed={view === "calendar"}
              onClick={() => setView("calendar")}
              className="sj-archive__segment"
            >
              Calendar
            </button>
          </div>

          <div className="sj-archive__chips" role="group" aria-label="Filter by topic">
            {CATEGORIES.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={category === item.value}
                onClick={() => setCategory(item.value)}
                className="sj-archive__chip"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={onThisDay}
              onClick={() => setOnThisDay((current) => !current)}
              className="sj-archive__chip sj-archive__chip--on-this-day"
            >
              On this day
            </button>
            {draftCount > 0 ? (
              <button
                type="button"
                aria-pressed={draftsOnly}
                onClick={() => setDraftsOnly((current) => !current)}
                className="sj-archive__chip"
              >
                Drafts
              </button>
            ) : null}
          </div>
          {onThisDay ? (
            <p className="sj-archive__on-this-day-note">
              Past pages that share today’s date — rediscovery without a streak.
            </p>
          ) : null}

          {tags.length > 0 ? (
            <label className="sj-archive__tag-row">
              <span>Tag</span>
              <select
                className="sj-archive__tag-select"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
              >
                <option value="">All tags</option>
                {tags.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {results.length > 0 ? (
          <>
            <p
              className="sj-archive__count"
              role="status"
              aria-live="polite"
              aria-atomic="true"
            >
              {searching
                ? `${results.length} ${results.length === 1 ? "entry" : "entries"} found`
                : `${results.length} ${results.length === 1 ? "page" : "pages"}`}
            </p>
            {view === "calendar" ? (
              <ArchiveCalendar
                calendar={calendar}
                selectedDay={selectedDay}
                selectedDayEntries={selectedDayEntries}
                onShift={(delta) => {
                  setVisibleMonth((current) =>
                    shiftYearMonth(current.year, current.month, delta),
                  );
                  setSelectedDay(null);
                }}
                onSelectDay={setSelectedDay}
                onOpenEntry={onOpenEntry}
                onDeleteDraft={onDeleteDraft}
              />
            ) : (
              <ol className="sj-archive__list">
                {results.map((entry) => (
                  <li key={entry.id}>
                    <EntryRow
                      entry={entry}
                      onOpen={() => onOpenEntry(entry.id)}
                      onDeleteDraft={
                        !entry.completedAt && onDeleteDraft
                          ? () => onDeleteDraft(entry.id)
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : (
          <EmptyArchive
            searching={searching}
            onClear={() => {
              setQuery("");
              setCategory("all");
              setTag("");
              setOnThisDay(false);
              setDraftsOnly(false);
            }}
            onNewEntry={onNewEntry}
          />
        )}
      </div>
    </main>
  );
}

function EntryRow({
  entry,
  onOpen,
  onDeleteDraft,
}: {
  entry: DecryptedJournalEntry;
  onOpen: () => void;
  onDeleteDraft?: () => Promise<void> | void;
}) {
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreDeleteFocus = useRef(false);
  const timestamp = entry.completedAt ?? entry.updatedAt;

  useLayoutEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
      return;
    }
    if (!restoreDeleteFocus.current) return;
    restoreDeleteFocus.current = false;
    deleteTriggerRef.current?.focus();
  }, [confirming]);
  const isDraft = !entry.completedAt;
  const title =
    entry.payload.title.trim() ||
    entry.payload.seedInsight.trim() ||
    entry.payload.prompt.renderedText;
  return (
    <div className="sj-archive__row-wrap">
      <button type="button" onClick={onOpen} className="sj-archive__row sj-control">
        <span
          className="sj-archive__petal-mark"
          aria-hidden="true"
        />
        <time dateTime={new Date(timestamp).toISOString()}>
          {formatJournalShortDate(timestamp)}
        </time>
        <span>
          <span className="sj-archive__row-title">{title}</span>
          <span className="sj-archive__row-excerpt">
            {entryExcerpt(entry.payload.body)}
          </span>
          {isDraft ? (
            <span className="sj-archive__draft-badge">Draft</span>
          ) : (
            <span className="sj-archive__row-form">
              Memory petal
              {entry.payload.mood
                ? ` · ${journalMoodLabel(entry.payload.mood)}`
                : ""}
              {entry.payload.returnBud?.state === "waiting" ? " · Return bud" : ""}
            </span>
          )}
          {entry.payload.tags.length > 0 ? (
            <span className="sj-archive__tags">
              {entry.payload.tags.slice(0, 3).map((tag) => (
                <span className="sj-archive__tag" key={tag}>
                  {tag}
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </button>
      {onDeleteDraft ? (
        confirming ? (
          <div className="sj-archive__draft-confirm" role="group" aria-label="Delete this draft">
            <button
              ref={confirmRef}
              type="button"
              className="sj-archive__ghost-btn"
              onClick={() => void onDeleteDraft()}
            >
              Delete draft
            </button>
            <button
              type="button"
              className="sj-archive__ghost-btn"
              onClick={() => {
                restoreDeleteFocus.current = true;
                setConfirming(false);
              }}
            >
              Keep it
            </button>
          </div>
        ) : (
          <button
            ref={deleteTriggerRef}
            type="button"
            className="sj-archive__draft-delete"
            aria-label="Delete draft"
            onClick={() => setConfirming(true)}
          >
            <Trash aria-hidden size={16} />
            Delete
          </button>
        )
      ) : null}
    </div>
  );
}

function formatArchiveDay(localDay: string): string {
  const [year, month, day] = localDay.split("-").map(Number);
  if (!year || !month || !day) return localDay;
  return formatJournalLongDate(new Date(year, month - 1, day, 12));
}

function ArchiveCalendar({
  calendar,
  selectedDay,
  selectedDayEntries,
  onShift,
  onSelectDay,
  onOpenEntry,
  onDeleteDraft,
}: {
  calendar: ReturnType<typeof buildArchiveCalendarMonth>;
  selectedDay: string | null;
  selectedDayEntries: readonly DecryptedJournalEntry[];
  onShift: (delta: number) => void;
  onSelectDay: (localDay: string) => void;
  onOpenEntry: (entryId: string) => void;
  onDeleteDraft?: (entryId: string) => Promise<void> | void;
}) {
  const days = calendar.weeks.flat();
  const focusedDay =
    selectedDay && days.some((day) => day.localDay === selectedDay)
      ? selectedDay
      : (days.find((day) => day.isToday)?.localDay ?? days[0]?.localDay ?? "");

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>, localDay: string) => {
    const index = days.findIndex((day) => day.localDay === localDay);
    if (index < 0) return;
    const key = event.key;
    let next = index;
    if (key === "ArrowRight") next = Math.min(days.length - 1, index + 1);
    else if (key === "ArrowLeft") next = Math.max(0, index - 1);
    else if (key === "ArrowDown") next = Math.min(days.length - 1, index + 7);
    else if (key === "ArrowUp") next = Math.max(0, index - 7);
    else if (key === "Home") next = index - (index % 7);
    else if (key === "End") next = Math.min(days.length - 1, index - (index % 7) + 6);
    else return;
    event.preventDefault();
    const target = days[next];
    if (!target) return;
    onSelectDay(target.localDay);
    event.currentTarget
      .querySelector<HTMLButtonElement>(`[data-local-day="${target.localDay}"]`)
      ?.focus();
  };

  return (
    <div className="sj-archive__calendar">
      <div className="sj-archive__calendar-nav">
        <button
          type="button"
          className="sj-archive__ghost-btn"
          onClick={() => onShift(-1)}
        >
          Previous month
        </button>
        <h2>{calendar.label}</h2>
        <button
          type="button"
          className="sj-archive__ghost-btn"
          onClick={() => onShift(1)}
        >
          Next month
        </button>
      </div>
      <div className="sj-archive__calendar-weekdays" aria-hidden="true">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div
        className="sj-archive__calendar-grid"
        role="grid"
        aria-label={calendar.label}
        onKeyDown={(event) => {
          const current = (event.target as HTMLElement).closest<HTMLElement>(
            "[data-local-day]",
          );
          if (!current?.dataset.localDay) return;
          moveFocus(event, current.dataset.localDay);
        }}
      >
        {calendar.weeks.map((week) => (
          <div className="sj-archive__calendar-week" role="row" key={week[0]?.localDay}>
            {week.map((day) => {
              const count = day.entries.length;
              return (
                <button
                  key={day.localDay}
                  type="button"
                  role="gridcell"
                  className="sj-archive__calendar-day"
                  data-local-day={day.localDay}
                  data-outside={!day.inMonth || undefined}
                  data-today={day.isToday || undefined}
                  data-on-this-day={day.isOnThisDay || undefined}
                  data-return-bud={day.hasReturnBud || undefined}
                  data-selected={selectedDay === day.localDay || undefined}
                  tabIndex={day.localDay === focusedDay ? 0 : -1}
                  aria-selected={selectedDay === day.localDay}
                  aria-label={`${formatArchiveDay(day.localDay)}${count ? `, ${count} ${count === 1 ? "memory" : "memories"}` : ""}${day.hasReturnBud ? ", return bud" : ""}${day.isOnThisDay ? ", on this day" : ""}`}
                  onClick={() => onSelectDay(day.localDay)}
                >
                  <span>{day.dayOfMonth}</span>
                  {count > 0 ? <i aria-hidden="true" /> : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {selectedDay ? (
        <div className="sj-archive__calendar-daylist">
          <h3>
            {selectedDayEntries.length > 0
              ? `Pages from ${formatArchiveDay(selectedDay)}`
              : `No pages on ${formatArchiveDay(selectedDay)}`}
          </h3>
          {selectedDayEntries.length > 0 ? (
            <ol className="sj-archive__list">
              {selectedDayEntries.map((entry) => (
                <li key={entry.id}>
                  <EntryRow
                    entry={entry}
                    onOpen={() => onOpenEntry(entry.id)}
                    onDeleteDraft={
                      !entry.completedAt && onDeleteDraft
                        ? () => onDeleteDraft(entry.id)
                        : undefined
                    }
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p className="sj-archive__on-this-day-note">
              This day is quiet. Return buds and On this day marks still show
              on the month.
            </p>
          )}
        </div>
      ) : (
        <p className="sj-archive__on-this-day-note">
          Choose a day to see its pages. Use the arrow keys to move through the
          month.
        </p>
      )}
    </div>
  );
}

function EmptyArchive({
  searching,
  onClear,
  onNewEntry,
}: {
  searching: boolean;
  onClear: () => void;
  onNewEntry: () => void;
}) {
  return (
    <div
      className="sj-archive__empty"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <h2>{searching ? "No pages match" : "Your first page is waiting"}</h2>
      <p>
        {searching
          ? "Try another word, or clear the filters."
          : "Write when you’re ready. Each page becomes a memory on your sakura."}
      </p>
      <button
        type="button"
        onClick={searching ? onClear : onNewEntry}
        className="sj-archive__ghost-btn"
      >
        {searching ? "Clear filters" : "Begin a reflection"}
      </button>
    </div>
  );
}

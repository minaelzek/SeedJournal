"use client";

import {
  ArrowLeft,
  FloppyDisk,
  PencilSimple,
  SpinnerGap,
  Trash,
} from "@phosphor-icons/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EntryEditor, type DecryptedJournalEntry } from "@/features/journal";
import type { JournalEntryPayloadV1, PromptCategory } from "@/lib/contracts";
import { journalMoodLabel } from "@/features/journal/mood";
import { formatJournalLongDate } from "@/lib/locale";
import "./archive.css";

const CATEGORIES: ReadonlyArray<{
  value: PromptCategory;
  label: string;
}> = [
  { value: "moment", label: "Moment" },
  { value: "feeling", label: "Feeling" },
  { value: "relationship", label: "Relationship" },
  { value: "decision", label: "Decision" },
  { value: "change", label: "Change" },
  { value: "gratitude", label: "Gratitude" },
  { value: "open", label: "Open" },
];

export interface EntryReaderProps {
  entry: DecryptedJournalEntry;
  onBack: () => void;
  onSave: (
    entryId: string,
    payload: JournalEntryPayloadV1,
  ) => Promise<void> | void;
  onDelete: (entryId: string) => Promise<void> | void;
  onRevisit: (entryId: string) => void;
  onContinueDraft?: (entryId: string) => void;
}

function payloadsEqual(
  left: JournalEntryPayloadV1,
  right: JournalEntryPayloadV1,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function EntryReader({
  entry,
  onBack,
  onSave,
  onDelete,
  onRevisit,
  onContinueDraft,
}: EntryReaderProps) {
  const isDraft = !entry.completedAt;
  const [draft, setDraft] = useState(entry.payload);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [pending, setPending] = useState<"save" | "delete">();
  const [error, setError] = useState<string>();
  const warningRef = useRef<HTMLParagraphElement>(null);
  const discardRef = useRef<HTMLParagraphElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const restoreDeleteFocus = useRef(false);
  const restoreCancelFocus = useRef(false);
  const editGuardPushed = useRef(false);
  const date = entry.completedAt ?? entry.updatedAt;
  const dirty = useMemo(
    () => !payloadsEqual(draft, entry.payload),
    [draft, entry.payload],
  );
  const promptText = entry.payload.prompt.renderedText.trim();
  const savedTitle = draft.title.trim();
  const heading = savedTitle || promptText;
  const showPromptKicker = Boolean(savedTitle) && savedTitle !== promptText;

  useLayoutEffect(() => {
    if (confirmingDelete) {
      warningRef.current?.focus();
      return;
    }
    if (confirmingDiscard) {
      discardRef.current?.focus();
      return;
    }
    if (restoreCancelFocus.current && editing) {
      restoreCancelFocus.current = false;
      cancelRef.current?.focus();
      return;
    }
    if (!restoreDeleteFocus.current) return;
    restoreDeleteFocus.current = false;
    deleteTriggerRef.current?.focus();
  }, [confirmingDelete, confirmingDiscard, editing]);

  const flushTagDraft = (payload: JournalEntryPayloadV1 = draft) => {
    const next = tagDraft.trim();
    if (!next) return payload;
    const existing = payload.tags.map((tag) => tag.toLocaleLowerCase());
    if (existing.includes(next.toLocaleLowerCase())) {
      setTagDraft("");
      return payload;
    }
    const flushed = { ...payload, tags: [...payload.tags, next].slice(0, 12) };
    setDraft(flushed);
    setTagDraft("");
    return flushed;
  };

  const save = async () => {
    const payload = flushTagDraft();
    setPending("save");
    setError(undefined);
    try {
      await onSave(entry.id, payload);
      setEditing(false);
    } catch {
      setError("Couldn’t save. Your words are still on this page.");
    } finally {
      setPending(undefined);
    }
  };

  const remove = async () => {
    setPending("delete");
    setError(undefined);
    try {
      await onDelete(entry.id);
    } catch {
      setError("Couldn’t delete this page. Nothing was changed.");
      setPending(undefined);
    }
  };

  const requestCancel = () => {
    if (dirty || tagDraft.trim()) {
      setConfirmingDiscard(true);
      return;
    }
    setDraft(entry.payload);
    setEditing(false);
  };
  const requestCancelRef = useRef(requestCancel);
  useLayoutEffect(() => {
    requestCancelRef.current = requestCancel;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmingDelete) {
        event.preventDefault();
        restoreDeleteFocus.current = true;
        setConfirmingDelete(false);
        return;
      }
      if (confirmingDiscard) {
        event.preventDefault();
        restoreCancelFocus.current = true;
        setConfirmingDiscard(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmingDelete, confirmingDiscard]);

  useEffect(() => {
    if (!editing) {
      if (!editGuardPushed.current) return;
      editGuardPushed.current = false;
      window.history.back();
      return;
    }
    if (!editGuardPushed.current) {
      window.history.pushState({ sjEntryEdit: true }, "", window.location.href);
      editGuardPushed.current = true;
    }
    const onPopState = () => {
      if (!editGuardPushed.current) return;
      requestCancelRef.current();
      window.history.pushState({ sjEntryEdit: true }, "", window.location.href);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [editing]);

  useEffect(() => {
    return () => {
      if (!editGuardPushed.current) return;
      editGuardPushed.current = false;
      window.history.back();
    };
  }, []);

  useEffect(() => {
    if (!editing || (!dirty && !tagDraft.trim())) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, editing, tagDraft]);

  const discardEdits = () => {
    setDraft(entry.payload);
    setTagDraft("");
    setEditing(false);
    setConfirmingDiscard(false);
    setError(undefined);
  };

  const addTag = () => {
    const next = tagDraft.trim();
    if (!next) return;
    const existing = draft.tags.map((tag) => tag.toLocaleLowerCase());
    if (!existing.includes(next.toLocaleLowerCase())) {
      setDraft({ ...draft, tags: [...draft.tags, next].slice(0, 12) });
    }
    setTagDraft("");
  };

  return (
    <main className="sj-entry-reader" id="main-content" tabIndex={-1}>
      <div className="sj-entry-reader__shell">
        <header className="sj-entry-reader__header">
          <button
            type="button"
            onClick={() => {
              if (editing && (dirty || tagDraft.trim())) {
                requestCancel();
                return;
              }
              onBack();
            }}
            aria-label="Return home"
            className="sj-entry-reader__icon-btn"
          >
            <ArrowLeft aria-hidden size={20} />
          </button>
          <div className="sj-entry-reader__actions">
            {editing ? (
              <>
                <button
                  ref={cancelRef}
                  type="button"
                  onClick={requestCancel}
                  disabled={Boolean(pending)}
                  className="sj-entry-reader__btn"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={Boolean(pending)}
                  className="sj-entry-reader__btn sj-entry-reader__btn--primary"
                >
                  {pending === "save" ? (
                    <SpinnerGap aria-hidden className="animate-spin" size={17} />
                  ) : (
                    <FloppyDisk aria-hidden size={17} />
                  )}
                  Save
                </button>
              </>
            ) : (
              <>
                {isDraft ? (
                  <button
                    type="button"
                    onClick={() => onContinueDraft?.(entry.id)}
                    className="sj-entry-reader__btn sj-entry-reader__btn--primary"
                  >
                    Continue writing
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setDraft(entry.payload);
                    setEditing(true);
                  }}
                  className="sj-entry-reader__btn"
                >
                  <PencilSimple aria-hidden size={17} />
                  Edit
                </button>
              </>
            )}
          </div>
        </header>

        <time dateTime={new Date(date).toISOString()}>
          {formatJournalLongDate(date)}
        </time>

        {isDraft ? <p className="sj-archive__draft-badge">Draft</p> : null}

        {editing && showPromptKicker ? (
          <p className="sj-entry-reader__prompt">{promptText}</p>
        ) : null}
        {draft.mood ? (
          <p className="sj-entry-reader__mood">
            Weather in you: {journalMoodLabel(draft.mood)}
          </p>
        ) : null}

        {confirmingDiscard ? (
          <div
            className="sj-entry-reader__discard"
            role="group"
            aria-labelledby="entry-discard-warning"
          >
            <p id="entry-discard-warning" ref={discardRef} tabIndex={-1}>
              Discard unsaved changes? Your last saved words will stay.
            </p>
            <div className="sj-entry-reader__danger-actions">
              <button
                type="button"
                onClick={discardEdits}
                className="sj-entry-reader__btn sj-entry-reader__btn--danger"
              >
                Discard edits
              </button>
              <button
                type="button"
                onClick={() => {
                  restoreCancelFocus.current = true;
                  setConfirmingDiscard(false);
                }}
                className="sj-entry-reader__btn"
              >
                Keep editing
              </button>
            </div>
          </div>
        ) : null}

        {editing ? (
          <>
            <h1 className="sj-entry-reader__title">
              {savedTitle || "Edit journal entry"}
            </h1>
            <EntryEditor
              title={draft.title}
              body={draft.body}
              showTitle
              autoFocus
              onTitleChange={(title) => setDraft({ ...draft, title })}
              onBodyChange={(body) => setDraft({ ...draft, body })}
            />
            <div
              className="sj-entry-reader__chips"
              role="group"
              aria-label="Category"
            >
              {CATEGORIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className="sj-archive__chip"
                  aria-pressed={draft.prompt.category === item.value}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      prompt: { ...draft.prompt, category: item.value },
                    })
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="sj-entry-reader__tags">
              {draft.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="sj-archive__tag"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      tags: draft.tags.filter((item) => item !== tag),
                    })
                  }
                >
                  {tag}
                </button>
              ))}
              <label className="sr-only" htmlFor="entry-tag">
                Add a tag
              </label>
              <input
                id="entry-tag"
                value={tagDraft}
                maxLength={32}
                placeholder="Add a tag"
                onChange={(event) => setTagDraft(event.target.value)}
                onBlur={() => {
                  if (tagDraft.trim()) addTag();
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  addTag();
                }}
              />
            </div>
            {draft.followUp ? (
              <label className="sj-entry-reader__edit-layer">
                <span>Reflection</span>
                <textarea
                  value={draft.followUp.response}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      followUp: draft.followUp
                        ? {
                            ...draft.followUp,
                            response: event.target.value,
                            skipped: false,
                          }
                        : undefined,
                    })
                  }
                  rows={4}
                />
              </label>
            ) : null}
            {draft.secondFollowUp ? (
              <label className="sj-entry-reader__edit-layer">
                <span>One layer deeper</span>
                <textarea
                  value={draft.secondFollowUp.response}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      secondFollowUp: draft.secondFollowUp
                        ? {
                            ...draft.secondFollowUp,
                            response: event.target.value,
                            skipped: false,
                          }
                        : undefined,
                    })
                  }
                  rows={4}
                />
              </label>
            ) : null}
            <label className="sj-entry-reader__edit-layer">
              <span>What you carried</span>
              <textarea
                value={draft.seedInsight}
                onChange={(event) =>
                  setDraft({ ...draft, seedInsight: event.target.value })
                }
                rows={3}
                maxLength={1_000}
              />
            </label>
          </>
        ) : (
          <>
            {showPromptKicker ? (
              <p className="sj-entry-reader__prompt">{promptText}</p>
            ) : null}
            <h1 className="sj-entry-reader__title">{heading}</h1>
            <div className="sj-entry-reader__body">{draft.body}</div>
            <p className="sj-entry-reader__meta">
              {CATEGORIES.find((item) => item.value === draft.prompt.category)
                ?.label ?? "Open"}
              {draft.tags.length > 0 ? ` · ${draft.tags.join(" · ")}` : ""}
            </p>
          </>
        )}

        {!editing
          ? [draft.followUp, draft.secondFollowUp].map((reflection, index) =>
              reflection ? (
                <section className="sj-entry-reader__layer" key={reflection.id}>
                  <p className="sj-entry-reader__layer-label">
                    {index === 0 ? "Reflection" : "One layer deeper"}
                  </p>
                  <h2>{reflection.renderedText}</h2>
                  {reflection.skipped ? (
                    <p data-skipped>Left open.</p>
                  ) : (
                    <p>{reflection.response}</p>
                  )}
                </section>
              ) : null,
            )
          : null}

        {!editing && draft.seedInsight ? (
          <section className="sj-entry-reader__seed">
            <p>What you carried</p>
            <p>{draft.seedInsight}</p>
          </section>
        ) : null}

        {error ? (
          <div className="sj-entry-reader__error" role="alert">
            <p>{error}</p>
            {editing ? (
              <button
                type="button"
                className="sj-entry-reader__btn"
                onClick={() => void save()}
                disabled={Boolean(pending)}
              >
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        {!editing ? (
          <footer className="sj-entry-reader__footer">
            {!isDraft ? (
              <button
                type="button"
                onClick={() => onRevisit(entry.id)}
                className="sj-entry-reader__btn sj-entry-reader__btn--primary"
              >
                Revisit this memory
              </button>
            ) : null}

            <div className="sj-entry-reader__danger">
              {confirmingDelete ? (
                <div
                  className="sj-entry-reader__danger-panel"
                  role="group"
                  aria-labelledby="entry-delete-warning"
                >
                  <p id="entry-delete-warning" ref={warningRef} tabIndex={-1}>
                    {isDraft
                      ? "This unfinished page will be removed."
                      : "This page will be removed. The sakura keeps a quiet mark, without the words. Download a copy first if you want to keep them."}
                  </p>
                  <div className="sj-entry-reader__danger-actions">
                    <button
                      type="button"
                      disabled={Boolean(pending)}
                      onClick={() => void remove()}
                      className="sj-entry-reader__btn sj-entry-reader__btn--danger"
                    >
                      {pending === "delete" ? (
                        <SpinnerGap
                          aria-hidden
                          className="animate-spin"
                          size={17}
                        />
                      ) : (
                        <Trash aria-hidden size={17} />
                      )}
                      {isDraft ? "Delete draft" : "Delete entry"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        restoreDeleteFocus.current = true;
                        setConfirmingDelete(false);
                      }}
                      className="sj-entry-reader__btn"
                    >
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  ref={deleteTriggerRef}
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="sj-entry-reader__btn sj-entry-reader__btn--quiet"
                >
                  <Trash aria-hidden size={16} />
                  {isDraft ? "Delete draft" : "Delete entry"}
                </button>
              )}
            </div>
          </footer>
        ) : null}
      </div>
    </main>
  );
}

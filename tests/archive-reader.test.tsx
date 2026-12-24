import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArchiveView, EntryReader } from "../features/archive";
import type { DecryptedJournalEntry } from "../features/journal";

afterEach(() => {
  cleanup();
});

function entry(
  overrides: Partial<DecryptedJournalEntry> & { id: string },
): DecryptedJournalEntry {
  return {
    createdAt: 1_777_000_000_000,
    updatedAt: 1_777_000_000_000,
    payload: {
      version: 1,
      kind: "entry",
      title: "",
      prompt: {
        id: "open-1",
        libraryVersion: "1",
        category: "open",
        renderedText: "What stayed with you?",
      },
      body: "A page that can be found later.",
      threads: [],
      tags: [],
      seedInsight: "Keep the quieter hour.",
      followUp: {
        id: "compose.reading",
        target: "deepen",
        renderedText: "What made that hour quieter?",
        response: "The room finally settled.",
        skipped: false,
      },
      ritual: {
        conciseBodyOverride: false,
        conciseFollowUpOverride: false,
      },
    },
    ...overrides,
  };
}

describe("archive drafts and reader edits", () => {
  it("shows drafts with a badge and a delete action", async () => {
    const onDeleteDraft = vi.fn(async () => undefined);
    render(
      <ArchiveView
        entries={[
          entry({ id: "draft-1" }),
          entry({
            id: "done-1",
            completedAt: 1_777_000_100_000,
            localDay: "2026-12-20",
          }),
        ]}
        onOpenEntry={() => undefined}
        onNewEntry={() => undefined}
        onDeleteDraft={onDeleteDraft}
      />,
    );

    expect(screen.getAllByText("Draft").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    expect(onDeleteDraft).toHaveBeenCalledWith("draft-1");
  });

  it("cancels edits only after confirming unsaved changes", () => {
    const page = entry({
      id: "done-2",
      completedAt: 1_777_000_100_000,
      localDay: "2026-12-20",
    });
    render(
      <EntryReader
        entry={page}
        onBack={() => undefined}
        onSave={async () => undefined}
        onDelete={async () => undefined}
        onRevisit={() => undefined}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const body = screen.getByLabelText("Journal entry");
    fireEvent.change(body, { target: { value: "A revised first paragraph." } });
    fireEvent.change(screen.getByLabelText("Reflection"), {
      target: { value: "The hour stayed quiet." },
    });
    fireEvent.change(screen.getByLabelText("What you carried"), {
      target: { value: "Keep the quieter hour, revised." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText(/Discard unsaved changes/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByDisplayValue("A revised first paragraph.")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Cancel" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getByRole("button", { name: "Discard edits" }));
    expect(screen.getByText("A page that can be found later.")).toBeTruthy();
  });

  it("renders a matching prompt title once as the editorial heading", () => {
    render(
      <EntryReader
        entry={entry({
          id: "done-3",
          completedAt: 1_777_000_100_000,
          localDay: "2026-12-20",
          payload: {
            ...entry({ id: "done-3" }).payload,
            title: "",
            mood: "tender",
            prompt: {
              id: "open-1",
              libraryVersion: "1",
              category: "open",
              renderedText: "Start with the image that will not leave.",
            },
          },
        })}
        onBack={() => undefined}
        onSave={async () => undefined}
        onDelete={async () => undefined}
        onRevisit={() => undefined}
      />,
    );

    expect(
      screen.getAllByText("Start with the image that will not leave."),
    ).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        name: "Start with the image that will not leave.",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Weather in you: Tender")).toBeTruthy();
  });

  it("does not repeat a custom title that matches the prompt", () => {
    render(
      <EntryReader
        entry={entry({
          id: "done-5",
          completedAt: 1_777_000_100_000,
          localDay: "2026-12-20",
          payload: {
            ...entry({ id: "done-5" }).payload,
            title: "What stayed with you?",
          },
        })}
        onBack={() => undefined}
        onSave={async () => undefined}
        onDelete={async () => undefined}
        onRevisit={() => undefined}
      />,
    );

    expect(screen.getAllByText("What stayed with you?")).toHaveLength(1);
  });

  it("keeps a distinct prompt as a quieter line above a custom title", () => {
    render(
      <EntryReader
        entry={entry({
          id: "done-4",
          completedAt: 1_777_000_100_000,
          localDay: "2026-12-20",
          payload: {
            ...entry({ id: "done-4" }).payload,
            title: "The quieter hour",
          },
        })}
        onBack={() => undefined}
        onSave={async () => undefined}
        onDelete={async () => undefined}
        onRevisit={() => undefined}
      />,
    );

    expect(screen.getByText("What stayed with you?")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "The quieter hour" }),
    ).toBeTruthy();
  });

  it("lets a draft be deleted from the reader", async () => {
    const onDelete = vi.fn(async () => undefined);
    render(
      <EntryReader
        entry={entry({ id: "draft-2" })}
        onBack={() => undefined}
        onSave={async () => undefined}
        onDelete={onDelete}
        onRevisit={() => undefined}
        onContinueDraft={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    expect(onDelete).toHaveBeenCalledWith("draft-2");
  });
});

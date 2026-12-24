import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TreeFirstHome } from "../features/shell/TreeFirstHome";
import type { TreeSnapshot } from "../lib/contracts";

const snapshot: TreeSnapshot = {
  treeId: "seed-journal",
  rootSeed: "moonlit-sapling",
  algorithmVersion: 2,
  totalEntries: 0,
  distinctJournalDays: 0,
  events: [],
  memoryLineage: {},
};

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  );
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("first-open home", () => {
  it("keeps the writing CTA clickable during the arrival beat", () => {
    const onBeginJournal = vi.fn();
    render(
      <TreeFirstHome
        snapshot={snapshot}
        memories={[]}
        onBeginJournal={onBeginJournal}
      />,
    );

    const cta = screen.getByRole("button", { name: /Begin a reflection|Care for/i });
    expect(cta).toBeTruthy();
    fireEvent.click(cta);
    expect(onBeginJournal).toHaveBeenCalledTimes(1);
  });

  it("reveals a calm growth stage on inspection", () => {
    render(
      <TreeFirstHome
        snapshot={snapshot}
        memories={[]}
        onBeginJournal={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /cherry stone rests/i }));
    expect(screen.getByText(/waiting to open|beneath the soil/i)).toBeTruthy();
  });
});

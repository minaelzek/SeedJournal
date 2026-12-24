import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { JournalRitual } from "../features/journal";

afterEach(() => {
  cleanup();
});

function renderCard() {
  return render(
    <JournalRitual
      layout="card"
      entryId="entry-composer"
      localDay="2026-12-24"
      onComplete={async () => undefined}
    />,
  );
}

describe("journal composer", () => {
  it("lets Enter insert a newline instead of sending the page", () => {
    renderCard();
    const body = screen.getByLabelText("Journal entry") as HTMLTextAreaElement;
    fireEvent.change(body, { target: { value: "First paragraph." } });
    fireEvent.keyDown(body, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
    expect(screen.queryByText(/You can leave this with the tree/)).toBeNull();
    fireEvent.change(body, { target: { value: "First paragraph.\nSecond paragraph." } });
    expect(body.value).toContain("\n");
  });

  it("does not lock the page when the field blurs", () => {
    renderCard();
    const body = screen.getByLabelText("Journal entry");
    fireEvent.change(body, {
      target: { value: "I felt sad and still grateful for the quiet in the kitchen." },
    });
    fireEvent.blur(body);
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Leave with the tree" })).toBeNull();
  });

  it("sends with the explicit button and keeps the body editable", () => {
    renderCard();
    const body = screen.getByLabelText("Journal entry") as HTMLTextAreaElement;
    fireEvent.change(body, {
      target: { value: "I felt sad and still grateful for the quiet in the kitchen." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByRole("button", { name: "Leave with the tree" })).toBeTruthy();
    const stillThere = screen.getByLabelText("Journal entry") as HTMLTextAreaElement;
    fireEvent.change(stillThere, {
      target: { value: "I felt sad, then quieter, in the kitchen." },
    });
    expect(stillThere.value).toMatch(/quieter/);
  });

  it("sends with Meta or Control Enter", () => {
    renderCard();
    const body = screen.getByLabelText("Journal entry");
    fireEvent.change(body, {
      target: { value: "A quiet page that is ready to send." },
    });
    fireEvent.keyDown(body, { key: "Enter", metaKey: true });
    expect(screen.getByRole("button", { name: "Leave with the tree" })).toBeTruthy();
  });

  it("surfaces crisis resources when distress is present", () => {
    renderCard();
    const body = screen.getByLabelText("Journal entry");
    fireEvent.change(body, { target: { value: "I want to die." } });
    expect(screen.getByLabelText("Crisis support")).toBeTruthy();
    expect(screen.getByRole("link", { name: "call 988" }).getAttribute("href")).toBe(
      "tel:988",
    );
    expect(screen.getByRole("link", { name: "text 988" }).getAttribute("href")).toBe(
      "sms:988",
    );
    expect(
      screen.getByRole("link", { name: "findahelpline.com" }).getAttribute("href"),
    ).toBe("https://findahelpline.com/");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText(/call or text 988/i)).toBeTruthy();
  });
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StatusScreen } from "../features/app/StatusScreen";

afterEach(() => {
  cleanup();
});

describe("fatal error recovery", () => {
  it("offers Try again and Sign out so a failed open is not a dead end", () => {
    const retry = vi.fn();
    const signOut = vi.fn();
    render(
      <StatusScreen
        title="The garden is resting"
        detail="Your private garden could not be opened. Please try again."
        action={retry}
        actionLabel="Try again"
        secondaryAction={signOut}
        secondaryActionLabel="Sign out"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});

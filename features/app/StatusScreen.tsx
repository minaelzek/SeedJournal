"use client";

import { ArrowLeft, ArrowClockwise, SignOut } from "@phosphor-icons/react";

export interface StatusScreenAction {
  label: string;
  onClick: () => void;
  kind?: "primary" | "quiet";
}

export function StatusScreen({
  title,
  detail,
  busy = false,
  skeleton = false,
  action,
  actionLabel,
  secondaryAction,
  secondaryActionLabel,
}: {
  title: string;
  detail: string;
  busy?: boolean;
  skeleton?: boolean;
  action?: () => void;
  actionLabel?: string;
  secondaryAction?: () => void;
  secondaryActionLabel?: string;
}) {
  return (
    <main
      className="sj-status-screen"
      id="main-content"
      tabIndex={-1}
      aria-busy={busy || undefined}
    >
      <div>
        <span className={busy ? "sj-status-orb sj-status-orb--busy" : "sj-status-orb"} />
        <h1>{title}</h1>
        <p
          role={busy ? "status" : "alert"}
          aria-live={busy ? "polite" : "assertive"}
          aria-atomic="true"
        >
          {detail}
        </p>
        {skeleton ? (
          <div className="sj-status-skeleton" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        ) : null}
        {action || secondaryAction ? (
          <div className="sj-status-screen__actions">
            {action ? (
              <button type="button" onClick={action}>
                {actionLabel === "Try again" ? (
                  <ArrowClockwise aria-hidden />
                ) : (
                  <ArrowLeft aria-hidden />
                )}{" "}
                {actionLabel}
              </button>
            ) : null}
            {secondaryAction ? (
              <button
                type="button"
                className="sj-status-screen__quiet"
                onClick={secondaryAction}
              >
                <SignOut aria-hidden /> {secondaryActionLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}

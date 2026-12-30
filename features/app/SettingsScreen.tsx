"use client";

import {
  DownloadSimple,
  SignOut,
  Trash,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SeedJournalHeader } from "@/features/shell";
import type { DecryptedJournalEntry } from "@/features/journal";
import type {
  EncryptedEntryEnvelope,
  TreeGrowthEvent,
} from "@/lib/contracts";
import { wrapRawKey } from "@/lib/crypto";
import {
  buildEncryptedArchive,
  buildReadableMarkdown,
  restoreEncryptedArchive,
} from "@/lib/storage";

export function SettingsScreen({
  displayName,
  dataKey,
  accountId,
  envelopes,
  entries,
  growthEvents,
  rootSeed,
  treeAlgorithmVersion,
  onBack,
  onDeleteAccount,
  onSignOut,
  onRestore,
}: {
  displayName: string;
  dataKey?: string;
  accountId: string;
  envelopes: EncryptedEntryEnvelope[];
  entries: DecryptedJournalEntry[];
  growthEvents: TreeGrowthEvent[];
  rootSeed: string;
  treeAlgorithmVersion: 1 | 2;
  onBack: () => void;
  onDeleteAccount: () => Promise<void>;
  onSignOut: () => void;
  onRestore: (payload: {
    treeSeed: string;
    treeAlgorithmVersion: 1 | 2;
    entries: Array<EncryptedEntryEnvelope & { completionId?: string }>;
    growthEvents: TreeGrowthEvent[];
  }) => Promise<void>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReadable, setConfirmReadable] = useState(false);
  const [confirmEncrypted, setConfirmEncrypted] = useState(false);
  const [exportPassphrase, setExportPassphrase] = useState("");
  const [exportConfirm, setExportConfirm] = useState("");
  const [exportError, setExportError] = useState<string>();
  const [exportNotice, setExportNotice] = useState<string>();
  const [preparingExport, setPreparingExport] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restorePassphrase, setRestorePassphrase] = useState("");
  const [restoreError, setRestoreError] = useState<string>();
  const [restoreMessage, setRestoreMessage] = useState<string>();
  const [restoring, setRestoring] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const [deletePhrase, setDeletePhrase] = useState("");
  const [gentleCareNote, setGentleCareNote] = useState(false);
  const [calendarHour, setCalendarHour] = useState(21);
  const [calendarCadence, setCalendarCadence] = useState<"daily" | "weekdays">(
    "daily",
  );
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [notifyPaused, setNotifyPaused] = useState(false);
  const [notifyHour, setNotifyHour] = useState(21);
  const [notifyStatus, setNotifyStatus] = useState<string>();
  const encryptedTriggerRef = useRef<HTMLButtonElement>(null);
  const readableTriggerRef = useRef<HTMLButtonElement>(null);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const encryptedWarningRef = useRef<HTMLParagraphElement>(null);
  const readableWarningRef = useRef<HTMLParagraphElement>(null);
  const deleteWarningRef = useRef<HTMLParagraphElement>(null);
  const restoreConfirmFocus = useRef<"encrypted" | "readable" | "delete" | null>(
    null,
  );

  useEffect(() => {
    void import("@/features/growth/careReminder").then((module) => {
      setGentleCareNote(module.readGentleCareNoteEnabled());
      const calendar = module.readCareCalendarPreference();
      setCalendarHour(calendar.hour);
      setCalendarCadence(calendar.cadence);
      const notify = module.readCareNotifyPreference();
      setNotifyEnabled(notify.enabled);
      setNotifyPaused(notify.paused);
      setNotifyHour(notify.hour);
      if (notify.enabled && notify.paused) {
        setNotifyStatus("Notices are paused. The garden will not tap you.");
      } else if (notify.enabled) {
        setNotifyStatus(
          "A quiet notice can arrive at your chosen hour. You can pause it anytime.",
        );
      }
    });
  }, []);

  useLayoutEffect(() => {
    if (confirmEncrypted) {
      encryptedWarningRef.current?.focus();
      return;
    }
    if (confirmReadable) {
      readableWarningRef.current?.focus();
      return;
    }
    if (confirmDelete) {
      deleteWarningRef.current?.focus();
      return;
    }
    const restore = restoreConfirmFocus.current;
    if (!restore) return;
    restoreConfirmFocus.current = null;
    if (restore === "encrypted") encryptedTriggerRef.current?.focus();
    if (restore === "readable") readableTriggerRef.current?.focus();
    if (restore === "delete") deleteTriggerRef.current?.focus();
  }, [confirmDelete, confirmEncrypted, confirmReadable]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmEncrypted) {
        event.preventDefault();
        restoreConfirmFocus.current = "encrypted";
        setConfirmEncrypted(false);
        setExportPassphrase("");
        setExportConfirm("");
        setExportError(undefined);
        return;
      }
      if (confirmReadable) {
        event.preventDefault();
        restoreConfirmFocus.current = "readable";
        setConfirmReadable(false);
        return;
      }
      if (confirmDelete) {
        event.preventDefault();
        restoreConfirmFocus.current = "delete";
        setDeleteError(undefined);
        setDeletePhrase("");
        setConfirmDelete(false);
        return;
      }
      onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelete, confirmEncrypted, confirmReadable, onBack]);

  const download = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <SeedJournalHeader onBack={onBack} />
      <main className="sj-settings" id="main-content" tabIndex={-1}>
        <p className="sj-eyebrow">{displayName}</p>
        <h1>Journal settings</h1>
        <section>
          <h2>Privacy</h2>
          <p>
            Your words are encrypted on this device before they are stored.
            A signed-in session can open them, because the wrapped key is kept
            with the account. The server stores that ciphertext and knows that
            an entry exists, and when. This is not a lock that even we cannot
            open.
          </p>
          <div className="sj-settings__links">
            <Link className="sj-settings__button" href="/privacy">
              Read how the garden keeps a journal
            </Link>
            <Link className="sj-settings__button" href="/terms">
              Read the terms of the garden
            </Link>
          </div>
        </section>
        <section>
          <h2>Care note</h2>
          <p>
            A soft line on home when today is still open. Never a streak to
            protect. You can also keep a quiet hour on your calendar, or allow
            a browser notice you can pause at any time.
          </p>
          <label className="sj-settings__toggle">
            <input
              type="checkbox"
              checked={gentleCareNote}
              onChange={(event) => {
                const enabled = event.target.checked;
                setGentleCareNote(enabled);
                void import("@/features/growth/careReminder").then((module) => {
                  module.writeGentleCareNoteEnabled(enabled);
                });
              }}
            />
            <span>Show a gentle care note on home</span>
          </label>
          <div className="sj-settings__fields sj-settings__care-ritual">
            <label>
              Quiet hour
              <input
                type="time"
                value={`${String(calendarHour).padStart(2, "0")}:00`}
                onChange={(event) => {
                  const hour = Number(event.target.value.slice(0, 2));
                  setCalendarHour(hour);
                  void import("@/features/growth/careReminder").then((module) => {
                    module.writeCareCalendarPreference({
                      hour,
                      minute: 0,
                      cadence: calendarCadence,
                    });
                  });
                }}
              />
            </label>
            <label>
              Calendar rhythm
              <select
                value={calendarCadence}
                onChange={(event) => {
                  const cadence =
                    event.target.value === "weekdays" ? "weekdays" : "daily";
                  setCalendarCadence(cadence);
                  void import("@/features/growth/careReminder").then((module) => {
                    module.writeCareCalendarPreference({
                      hour: calendarHour,
                      minute: 0,
                      cadence,
                    });
                  });
                }}
              >
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays</option>
              </select>
            </label>
            <button
              className="sj-settings__button"
              type="button"
              onClick={() => {
                void import("@/features/growth/careReminder").then((module) => {
                  module.writeCareCalendarPreference({
                    hour: calendarHour,
                    minute: 0,
                    cadence: calendarCadence,
                  });
                  module.downloadCareRitualIcs({
                    hour: calendarHour,
                    minute: 0,
                    cadence: calendarCadence,
                    origin: window.location.origin,
                  });
                });
              }}
            >
              Add a calendar ritual
            </button>
            <p>
              Downloads a repeating calendar event at your quiet hour, with a
              link back to Seed Journal. It works in Apple, Google, and Outlook
              calendars. Nothing is sent from a server.
            </p>
          </div>
          <label className="sj-settings__toggle">
            <input
              type="checkbox"
              checked={notifyEnabled}
              onChange={(event) => {
                const enabled = event.target.checked;
                void import("@/features/growth/careReminder").then(async (module) => {
                  if (!enabled) {
                    module.writeCareNotifyPreference({
                      enabled: false,
                      paused: false,
                      hour: notifyHour,
                      minute: 0,
                    });
                    module.clearScheduledCareNotification();
                    setNotifyEnabled(false);
                    setNotifyPaused(false);
                    setNotifyStatus("Browser notices are off.");
                    return;
                  }
                  const permission = await module.requestCareNotificationPermission();
                  if (permission !== "granted") {
                    setNotifyEnabled(false);
                    setNotifyStatus(
                      permission === "unsupported"
                        ? "This browser cannot show notices. The calendar ritual still works."
                        : "Notices stay off until the browser allows them.",
                    );
                    return;
                  }
                  module.writeCareNotifyPreference({
                    enabled: true,
                    paused: false,
                    hour: notifyHour,
                    minute: 0,
                  });
                  await module.registerCarePushHook();
                  module.scheduleCareNotification();
                  setNotifyEnabled(true);
                  setNotifyPaused(false);
                  setNotifyStatus(
                    "Browser notices arrive only while Seed Journal is open in this browser. For a reliable reminder on every device, add the one-tap Calendar Ritual.",
                  );
                });
              }}
            />
            <span>Allow a gentle browser notice</span>
          </label>
          {notifyEnabled ? (
            <div className="sj-settings__fields">
              <label>
                Notice hour
                <input
                  type="time"
                  value={`${String(notifyHour).padStart(2, "0")}:00`}
                  onChange={(event) => {
                    const hour = Number(event.target.value.slice(0, 2));
                    setNotifyHour(hour);
                    void import("@/features/growth/careReminder").then((module) => {
                      module.writeCareNotifyPreference({
                        enabled: true,
                        paused: notifyPaused,
                        hour,
                        minute: 0,
                      });
                      module.scheduleCareNotification();
                    });
                  }}
                />
              </label>
              <button
                className="sj-settings__button"
                type="button"
                onClick={() => {
                  const paused = !notifyPaused;
                  setNotifyPaused(paused);
                  void import("@/features/growth/careReminder").then((module) => {
                    module.writeCareNotifyPreference({
                      enabled: true,
                      paused,
                      hour: notifyHour,
                      minute: 0,
                    });
                    if (paused) module.clearScheduledCareNotification();
                    else module.scheduleCareNotification();
                    setNotifyStatus(
                      paused
                        ? "Notices are paused. The garden will not tap you."
                        : "Notices are on again, still without guilt.",
                    );
                  });
                }}
              >
                {notifyPaused ? "Resume notices" : "Pause notices"}
              </button>
            </div>
          ) : null}
          {notifyStatus ? (
            <p className="sj-settings__status" role="status">
              {notifyStatus}
            </p>
          ) : null}
        </section>
        <section>
          <h2>Keep a copy</h2>
          <div className="sj-settings__actions">
            <button
              ref={encryptedTriggerRef}
              className="sj-settings__choice"
              type="button"
              aria-expanded={confirmEncrypted}
              onClick={() => {
                setExportError(undefined);
                setExportNotice(undefined);
                setConfirmEncrypted(true);
              }}
            >
              <DownloadSimple aria-hidden />
              <span>
                <strong>Encrypted backup</strong>
                <small>
                  Locked with a passphrase you choose. This garden does not
                  keep it.
                </small>
              </span>
            </button>
            <button
              ref={readableTriggerRef}
              className="sj-settings__choice"
              type="button"
              aria-expanded={confirmReadable}
              onClick={() => setConfirmReadable(true)}
            >
              <DownloadSimple aria-hidden />
              <span>
                <strong>Readable pages</strong>
                <small>Anyone who receives this file can read every word.</small>
              </span>
            </button>
          </div>
          {confirmEncrypted ? (
            <form
              className="sj-settings__confirm"
              onSubmit={(event) => {
                event.preventDefault();
                if (preparingExport) return;
                if (!dataKey) {
                  setExportError("This garden cannot prepare an encrypted copy yet.");
                  return;
                }
                if (exportPassphrase !== exportConfirm) {
                  setExportError("Those passphrases do not match.");
                  return;
                }
                setPreparingExport(true);
                setExportError(undefined);
                void (async () => {
                  try {
                    const completionByEntry = new Map(
                      entries.map((entry) => [
                        entry.id,
                        entry.payload.growth?.completionId,
                      ]),
                    );
                    const exportVault = {
                      ...(await wrapRawKey(dataKey, exportPassphrase)),
                      revision: 1,
                      updatedAt: Date.now(),
                    };
                    download(
                      buildEncryptedArchive({
                        accountId,
                        tree: {
                          rootSeed,
                          algorithmVersion: treeAlgorithmVersion,
                        },
                        vault: exportVault,
                        entries: envelopes.map((envelope) => ({
                          ...envelope,
                          ...(completionByEntry.get(envelope.id)
                            ? { completionId: completionByEntry.get(envelope.id) }
                            : {}),
                        })),
                        growthEvents: growthEvents.map((event) => ({
                          ...event,
                          sourceCompletionId:
                            event.sourceCompletionId ??
                            completionByEntry.get(event.entryId ?? "") ??
                            event.id,
                        })),
                      }),
                      "seed-journal-backup.seedjournal",
                    );
                    setExportPassphrase("");
                    setExportConfirm("");
                    restoreConfirmFocus.current = "encrypted";
                    setConfirmEncrypted(false);
                    setExportError(undefined);
                    setExportNotice("Encrypted backup downloaded.");
                  } catch (caught) {
                    setExportError(
                      caught instanceof Error
                        ? caught.message
                        : "The encrypted copy could not be prepared.",
                    );
                  } finally {
                    setPreparingExport(false);
                  }
                })();
              }}
            >
              <p ref={encryptedWarningRef} tabIndex={-1}>
                Choose a passphrase for this file. The writing stays encrypted
                with the same key as the garden. The passphrase wraps that key
                so the file can be opened later. Seed Journal does not store
                the passphrase. You can restore this file from Settings.
              </p>
              {dataKey ? (
                <div className="sj-settings__fields">
                  <label>
                    Passphrase
                    <input
                      type="password"
                      name="export-passphrase"
                      autoComplete="new-password"
                      value={exportPassphrase}
                      onChange={(event) =>
                        setExportPassphrase(event.target.value)
                      }
                      required
                      minLength={12}
                    />
                  </label>
                  <label>
                    Repeat passphrase
                    <input
                      type="password"
                      name="export-passphrase-confirm"
                      autoComplete="new-password"
                      value={exportConfirm}
                      onChange={(event) => setExportConfirm(event.target.value)}
                      required
                      minLength={12}
                    />
                  </label>
                </div>
              ) : null}
              {exportError ? <p role="alert">{exportError}</p> : null}
              <div className="sj-settings__confirm-actions">
                <button
                  className="sj-settings__button"
                  type="submit"
                  disabled={preparingExport}
                >
                  {preparingExport ? "Preparing the copy…" : "Download the encrypted copy"}
                </button>
                <button
                  className="sj-settings__quiet"
                  type="button"
                  disabled={preparingExport}
                  onClick={() => {
                    restoreConfirmFocus.current = "encrypted";
                    setConfirmEncrypted(false);
                    setExportPassphrase("");
                    setExportConfirm("");
                    setExportError(undefined);
                  }}
                >
                  Keep it here
                </button>
              </div>
            </form>
          ) : null}
          {confirmReadable ? (
            <div className="sj-settings__confirm" role="group" aria-label="Download readable pages">
              <p ref={readableWarningRef} tabIndex={-1}>
                This file is plain text. It is not encrypted. Keep it only
                where you would keep a paper journal.
              </p>
              <div className="sj-settings__confirm-actions">
                <button
                  className="sj-settings__button"
                  type="button"
                  onClick={() => {
                    download(
                      buildReadableMarkdown(
                        entries.map((entry) => ({
                          payload: entry.payload,
                          completedAt: entry.completedAt,
                        })),
                      ),
                      "seed-journal.md",
                    );
                    restoreConfirmFocus.current = "readable";
                    setConfirmReadable(false);
                  }}
                >
                  Download the readable copy
                </button>
                <button
                  className="sj-settings__quiet"
                  type="button"
                  onClick={() => {
                    restoreConfirmFocus.current = "readable";
                    setConfirmReadable(false);
                  }}
                >
                  Keep it here
                </button>
              </div>
            </div>
          ) : null}
          {exportNotice ? <p role="status">{exportNotice}</p> : null}
        </section>
        <section>
          <h2>Restore a copy</h2>
          <p>
            Open an encrypted `.seedjournal` backup with the passphrase chosen
            at download time. Restore works when this garden has no entries
            yet. The writing is opened on this device, then stored again for
            the signed-in account.
          </p>
          <form
            className="sj-settings__confirm"
            onSubmit={(event) => {
              event.preventDefault();
              if (restoring || !restoreFile || !dataKey) return;
              setRestoring(true);
              setRestoreError(undefined);
              setRestoreMessage(undefined);
              void (async () => {
                try {
                  const raw = await restoreFile.text();
                  const restored = await restoreEncryptedArchive({
                    raw,
                    passphrase: restorePassphrase,
                    currentAccountId: accountId,
                    currentDataKey: dataKey,
                  });
                  await onRestore({
                    treeSeed: restored.tree.rootSeed,
                    treeAlgorithmVersion: restored.tree.algorithmVersion,
                    entries: restored.entries,
                    growthEvents: restored.growthEvents,
                  });
                  setRestoreMessage(
                    `Restored ${restored.entries.length} ${
                      restored.entries.length === 1 ? "entry" : "entries"
                    }.`,
                  );
                } catch (caught) {
                  setRestoreMessage(undefined);
                  setRestoreError(
                    caught instanceof Error
                      ? caught.message
                      : "The backup could not be restored.",
                  );
                } finally {
                  setRestoring(false);
                }
              })();
            }}
          >
            <div className="sj-settings__fields">
              <label>
                Encrypted backup
                <input
                  type="file"
                  name="restore-archive"
                  accept=".seedjournal,application/json"
                  onChange={(event) =>
                    setRestoreFile(event.target.files?.[0] ?? null)
                  }
                  required
                />
              </label>
              <label>
                Backup passphrase
                <input
                  type="password"
                  name="restore-passphrase"
                  autoComplete="off"
                  value={restorePassphrase}
                  onChange={(event) => setRestorePassphrase(event.target.value)}
                  required
                  minLength={12}
                />
              </label>
            </div>
            {restoreError ? <p role="alert">{restoreError}</p> : null}
            {restoreMessage ? <p role="status">{restoreMessage}</p> : null}
            <div className="sj-settings__confirm-actions">
              <button
                className="sj-settings__button"
                type="submit"
                disabled={restoring || !dataKey}
              >
                {restoring ? "Restoring…" : "Restore this backup"}
              </button>
            </div>
          </form>
        </section>
        <section className="sj-settings__danger">
          <h2>Delete journal</h2>
          <p>
            This removes the entries, the tree, and the account from this
            garden, including the copy kept on this device. Take a backup
            first if you want the words to survive.
          </p>
          {confirmDelete ? (
            <div className="sj-settings__confirm" role="group" aria-label="Confirm deletion">
              <p ref={deleteWarningRef} tabIndex={-1}>
                The garden cannot bring this journal back. Type DELETE to
                confirm.
              </p>
              <div className="sj-settings__fields">
                <label>
                  Confirmation
                  <input
                    type="text"
                    name="delete-confirmation"
                    autoComplete="off"
                    spellCheck={false}
                    value={deletePhrase}
                    onChange={(event) => setDeletePhrase(event.target.value)}
                    disabled={deleting}
                  />
                </label>
              </div>
              <div className="sj-settings__confirm-actions">
                <button
                  className="sj-settings__button sj-settings__button--danger"
                  type="button"
                  disabled={deleting || deletePhrase !== "DELETE"}
                  onClick={() => {
                    if (deletePhrase !== "DELETE") return;
                    setDeleting(true);
                    setDeleteError(undefined);
                    void onDeleteAccount().catch(() => {
                      setDeleting(false);
                      setDeleteError(
                        "The journal is still here. Nothing was removed.",
                      );
                    });
                  }}
                >
                  <Trash aria-hidden /> Remove the journal
                </button>
                <button
                  className="sj-settings__quiet"
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    restoreConfirmFocus.current = "delete";
                    setDeleteError(undefined);
                    setDeletePhrase("");
                    setConfirmDelete(false);
                  }}
                >
                  Keep it
                </button>
              </div>
              {deleteError ? (
                <p role="alert">{deleteError}</p>
              ) : null}
            </div>
          ) : (
            <button
              ref={deleteTriggerRef}
              className="sj-settings__button sj-settings__button--danger"
              type="button"
              onClick={() => {
                setDeleteError(undefined);
                setConfirmDelete(true);
              }}
            >
              <Trash aria-hidden /> Delete my journal
            </button>
          )}
        </section>
        <button
          className="sj-settings__signout"
          type="button"
          onClick={onSignOut}
        >
          <SignOut aria-hidden /> Sign out
        </button>
      </main>
    </>
  );
}


/**
 * Soft care cues — in-app note, calendar ritual, and opt-in browser notices.
 * Never a streak nag. Stored only on this device.
 */

export const CARE_REMINDER_STORAGE_KEY = "seed-journal:care-note-gentle";
export const CARE_CALENDAR_STORAGE_KEY = "seed-journal:care-calendar-ritual";
export const CARE_NOTIFY_STORAGE_KEY = "seed-journal:care-browser-notify";
export const CARE_REMINDER_SW_PATH = "/care-reminder-sw.js";

export type CareCadence = "daily" | "weekdays";

export interface CareCalendarPreference {
  hour: number;
  minute: number;
  cadence: CareCadence;
}

export interface CareNotifyPreference {
  enabled: boolean;
  paused: boolean;
  hour: number;
  minute: number;
}

export interface CareIcsInput {
  hour: number;
  minute?: number;
  cadence?: CareCadence;
  origin: string;
  now?: Date;
  uid?: string;
}

const DEFAULT_HOUR = 21;
const DEFAULT_MINUTE = 0;

const CARE_COPY =
  "The sakura is open to care — only if you feel like writing.";

export function readGentleCareNoteEnabled(
  storage?: Pick<Storage, "getItem"> | null,
): boolean {
  const store = resolveStorage(storage);
  if (!store?.getItem) return false;
  try {
    return store.getItem(CARE_REMINDER_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeGentleCareNoteEnabled(
  enabled: boolean,
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem || !store.removeItem) return;
  try {
    if (enabled) store.setItem(CARE_REMINDER_STORAGE_KEY, "1");
    else store.removeItem(CARE_REMINDER_STORAGE_KEY);
  } catch {
    // Quota / private mode — fail quiet.
  }
}

/**
 * Calm home footnote when the user opted in and today is still open.
 * Never frames absence as failure.
 */
export function gentleCareNoteCopy(input: {
  enabled: boolean;
  hasBegun: boolean;
  tendedToday: boolean;
  hasUnfinishedReflection?: boolean;
}): string | null {
  if (!input.enabled) return null;
  if (!input.hasBegun) return null;
  if (input.hasUnfinishedReflection) return null;
  if (input.tendedToday) return null;
  return "The sakura is open to care today — only if you feel like writing.";
}

export function clampHour(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_HOUR;
  return Math.min(23, Math.max(0, Math.floor(value)));
}

export function clampMinute(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MINUTE;
  return Math.min(59, Math.max(0, Math.floor(value)));
}

export function readCareCalendarPreference(
  storage?: Pick<Storage, "getItem"> | null,
): CareCalendarPreference {
  const store = resolveStorage(storage);
  const fallback: CareCalendarPreference = {
    hour: DEFAULT_HOUR,
    minute: DEFAULT_MINUTE,
    cadence: "daily",
  };
  if (!store?.getItem) return fallback;
  try {
    const raw = store.getItem(CARE_CALENDAR_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CareCalendarPreference>;
    return {
      hour: clampHour(Number(parsed.hour)),
      minute: clampMinute(Number(parsed.minute ?? 0)),
      cadence: parsed.cadence === "weekdays" ? "weekdays" : "daily",
    };
  } catch {
    return fallback;
  }
}

export function writeCareCalendarPreference(
  preference: CareCalendarPreference,
  storage?: Pick<Storage, "setItem"> | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem) return;
  try {
    store.setItem(
      CARE_CALENDAR_STORAGE_KEY,
      JSON.stringify({
        hour: clampHour(preference.hour),
        minute: clampMinute(preference.minute),
        cadence: preference.cadence === "weekdays" ? "weekdays" : "daily",
      } satisfies CareCalendarPreference),
    );
  } catch {
    // Fail quiet.
  }
}

export function readCareNotifyPreference(
  storage?: Pick<Storage, "getItem"> | null,
): CareNotifyPreference {
  const store = resolveStorage(storage);
  const fallback: CareNotifyPreference = {
    enabled: false,
    paused: false,
    hour: DEFAULT_HOUR,
    minute: DEFAULT_MINUTE,
  };
  if (!store?.getItem) return fallback;
  try {
    const raw = store.getItem(CARE_NOTIFY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CareNotifyPreference>;
    return {
      enabled: parsed.enabled === true,
      paused: parsed.paused === true,
      hour: clampHour(Number(parsed.hour)),
      minute: clampMinute(Number(parsed.minute ?? 0)),
    };
  } catch {
    return fallback;
  }
}

export function writeCareNotifyPreference(
  preference: CareNotifyPreference,
  storage?: Pick<Storage, "setItem" | "removeItem"> | null,
): void {
  const store = resolveStorage(storage);
  if (!store?.setItem || !store.removeItem) return;
  try {
    if (!preference.enabled) {
      store.removeItem(CARE_NOTIFY_STORAGE_KEY);
      return;
    }
    store.setItem(
      CARE_NOTIFY_STORAGE_KEY,
      JSON.stringify({
        enabled: true,
        paused: preference.paused === true,
        hour: clampHour(preference.hour),
        minute: clampMinute(preference.minute),
      } satisfies CareNotifyPreference),
    );
  } catch {
    // Fail quiet.
  }
}

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatIcsLocalStamp(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  );
}

export function nextRitualStart(
  hour: number,
  minute: number,
  cadence: CareCadence,
  now = new Date(),
): Date {
  const start = new Date(now);
  start.setSeconds(0, 0);
  start.setHours(clampHour(hour), clampMinute(minute), 0, 0);
  if (start.getTime() <= now.getTime()) {
    start.setDate(start.getDate() + 1);
  }
  if (cadence === "weekdays") {
    while (start.getDay() === 0 || start.getDay() === 6) {
      start.setDate(start.getDate() + 1);
    }
  }
  return start;
}

function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll(/\r?\n/gu, "\\n");
}

function foldIcsLine(line: string): string {
  if (line.length <= 74) return line;
  const parts = [line.slice(0, 74)];
  let rest = line.slice(74);
  while (rest.length > 0) {
    parts.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  return parts.join("\r\n");
}

/**
 * Recurring local-time calendar ritual. Floating DTSTART works in Apple,
 * Google, and Outlook calendars without a server or timezone database.
 */
export function buildCareRitualIcs(input: CareIcsInput): string {
  const hour = clampHour(input.hour);
  const minute = clampMinute(input.minute ?? 0);
  const cadence = input.cadence === "weekdays" ? "weekdays" : "daily";
  const now = input.now ?? new Date();
  const start = nextRitualStart(hour, minute, cadence, now);
  const origin = input.origin.replace(/\/$/u, "") || "https://seedjournal.local";
  const url = `${origin}/`;
  const uid =
    input.uid ??
    `care-ritual-${cadence}-${pad2(hour)}${pad2(minute)}@seedjournal`;
  const rrule =
    cadence === "weekdays"
      ? "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR"
      : "RRULE:FREQ=DAILY";
  const stamp = formatIcsLocalStamp(now);
  const dtStart = formatIcsLocalStamp(start);
  const description = escapeIcsText(`${CARE_COPY}\n${url}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Seed Journal//Care Ritual//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    "DURATION:PT15M",
    rrule,
    `SUMMARY:${escapeIcsText("A quiet hour with Seed Journal")}`,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

export function careRitualIcsFilename(cadence: CareCadence = "daily"): string {
  return cadence === "weekdays"
    ? "seed-journal-weekday-ritual.ics"
    : "seed-journal-daily-ritual.ics";
}

export function downloadCareRitualIcs(
  input: CareIcsInput,
  download: (blob: Blob, filename: string) => void = defaultDownload,
): string {
  const ics = buildCareRitualIcs(input);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  download(blob, careRitualIcsFilename(input.cadence));
  return ics;
}

export function browserNotificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestCareNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (!browserNotificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function millisecondsUntilNextNotice(
  preference: CareNotifyPreference,
  now = new Date(),
): number | null {
  if (!preference.enabled || preference.paused) return null;
  const next = nextRitualStart(
    preference.hour,
    preference.minute,
    "daily",
    now,
  );
  return Math.max(1_000, next.getTime() - now.getTime());
}

export function careNotificationCopy(): { title: string; body: string } {
  return {
    title: "Seed Journal",
    body: CARE_COPY,
  };
}

export async function registerCarePushHook(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register(CARE_REMINDER_SW_PATH, {
      scope: "/",
    });
  } catch {
    return null;
  }
}

export async function showCareNotification(): Promise<boolean> {
  if (!browserNotificationsSupported()) return false;
  if (Notification.permission !== "granted") return false;
  const copy = careNotificationCopy();
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(copy.title, {
        body: copy.body,
        tag: "seed-journal-care",
        silent: false,
        data: { url: "/" },
      });
      return true;
    }
    new Notification(copy.title, { body: copy.body, tag: "seed-journal-care" });
    return true;
  } catch {
    return false;
  }
}

let noticeTimer: number | undefined;

export function clearScheduledCareNotification(): void {
  if (typeof window === "undefined") return;
  if (noticeTimer !== undefined) {
    window.clearTimeout(noticeTimer);
    noticeTimer = undefined;
  }
}

export function scheduleCareNotification(
  preference = readCareNotifyPreference(),
): void {
  if (typeof window === "undefined") return;
  clearScheduledCareNotification();
  const delay = millisecondsUntilNextNotice(preference);
  if (delay === null) return;
  noticeTimer = window.setTimeout(() => {
    void showCareNotification().finally(() => {
      scheduleCareNotification(readCareNotifyPreference());
    });
  }, Math.min(delay, 2_147_000_000));
}

function defaultDownload(blob: Blob, filename: string): void {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function resolveStorage(
  storage?: Partial<Pick<Storage, "getItem" | "setItem" | "removeItem">> | null,
): Partial<Pick<Storage, "getItem" | "setItem" | "removeItem">> | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
